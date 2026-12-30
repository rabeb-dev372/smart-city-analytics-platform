from typing import Any, Optional
from uuid import UUID

from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    Query,
    WebSocket,
    WebSocketDisconnect,
    status,
)
import psycopg
from psycopg.rows import dict_row
from pydantic import BaseModel, Field, field_validator

from app.config import settings
from app.db import get_conn

router = APIRouter(prefix="/capteurs", tags=["mesures"])
ws_router = APIRouter(tags=["mesures-live"])


class ConnectionManager:
    """Gestionnaire des connexions WebSocket pour le flux temps réel des mesures."""

    def __init__(self) -> None:
        self.active_connections: list[WebSocket] = []

    async def connect(self, websocket: WebSocket) -> None:
        await websocket.accept()
        if websocket not in self.active_connections:
            self.active_connections.append(websocket)

    def disconnect(self, websocket: WebSocket) -> None:
        if websocket in self.active_connections:
            self.active_connections.remove(websocket)

    async def broadcast(self, message: dict[str, Any]) -> None:
        disconnected: list[WebSocket] = []
        for connection in list(self.active_connections):
            try:
                await connection.send_json(message)
            except Exception:
                disconnected.append(connection)
        for conn in disconnected:
            self.disconnect(conn)


manager = ConnectionManager()


class MesureCreate(BaseModel):
    uuid_capteur: UUID
    valeur: float
    unite: str = Field(..., min_length=1, max_length=30)

    @field_validator("unite")
    @classmethod
    def _strip_unite(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("L'unité ne peut pas être vide")
        return cleaned


@ws_router.websocket("/ws/mesures")
async def websocket_mesures(websocket: WebSocket) -> None:
    """Flux WebSocket temps réel diffusant chaque nouvelle mesure insérée."""
    await manager.connect(websocket)
    try:
        while True:
            await websocket.receive_text()
    except WebSocketDisconnect:
        manager.disconnect(websocket)
    except Exception:
        manager.disconnect(websocket)


@router.post("/mesures", status_code=status.HTTP_201_CREATED)
async def create_capteur_mesure(
    payload: MesureCreate,
    conn: psycopg.Connection = Depends(get_conn),
):
    """Insère une nouvelle mesure dans public.mesure et la diffuse via WebSocket."""
    sql = """
        WITH ts AS (
            SELECT (NOW() AT TIME ZONE %(tz)s)::timestamp AS local_ts
        ),
        inserted AS (
            INSERT INTO public.mesure (date_mesure, heure_mesure, valeur, unite, uuid_capteur)
            SELECT
                ts.local_ts::date,
                ts.local_ts::time(0),
                %(valeur)s,
                %(unite)s,
                %(uuid_capteur)s
            FROM ts
            RETURNING id_mesure, date_mesure, heure_mesure, valeur, unite, uuid_capteur
        )
        SELECT
            i.id_mesure,
            i.date_mesure,
            i.heure_mesure,
            (i.date_mesure + i.heure_mesure)::timestamp AS horodatage,
            ((i.date_mesure + i.heure_mesure)::timestamp AT TIME ZONE %(tz)s) AS horodatage_tz,
            i.valeur,
            i.unite,
            i.uuid_capteur,
            c.type_cap,
            c.id_zone,
            z.nom_zone
        FROM inserted i
        JOIN public.capteur c ON c.uuid_capteur = i.uuid_capteur
        JOIN public.zone z ON z.id_zone = c.id_zone;
    """
    try:
        with conn.cursor(row_factory=dict_row) as cur:
            cur.execute(
                sql,
                {
                    "uuid_capteur": payload.uuid_capteur,
                    "valeur": payload.valeur,
                    "unite": payload.unite,
                    "tz": settings.app_timezone,
                },
            )
            row = cur.fetchone()
        conn.commit()
    except psycopg.errors.ForeignKeyViolation as exc:
        conn.rollback()
        raise HTTPException(
            status_code=404,
            detail="Capteur introuvable",
        ) from exc
    except psycopg.Error as exc:
        conn.rollback()
        raise HTTPException(
            status_code=500,
            detail="Erreur SQL lors de l'insertion de la mesure",
        ) from exc

    mesure_event = {
        "id_mesure": str(row["id_mesure"]),
        "uuid_capteur": str(row["uuid_capteur"]),
        "type_cap": row["type_cap"],
        "id_zone": str(row["id_zone"]),
        "nom_zone": row["nom_zone"],
        "date_mesure": row["date_mesure"].isoformat(),
        "heure_mesure": row["heure_mesure"].isoformat(),
        "horodatage": row["horodatage"].isoformat(),
        "horodatage_tz": row["horodatage_tz"].isoformat(),
        "valeur": float(row["valeur"]),
        "unite": row["unite"],
    }

    await manager.broadcast(mesure_event)
    return mesure_event


@router.get("/mesures")
def get_capteurs_mesures(
    type_cap: str = Query(default="qualite_air"),
    heures: int = Query(default=24, ge=1, le=720),
    id_zone: Optional[UUID] = Query(default=None),
    conn: psycopg.Connection = Depends(get_conn),
):
    """Séries temporelles horaires agrégées depuis public.mesure et public.capteur."""
    sql = """
        SELECT
            DATE_TRUNC('hour', (m.date_mesure + m.heure_mesure)::timestamp) AS horodatage,
            m.unite,
            ROUND(AVG(m.valeur)::NUMERIC, 2) AS moyenne,
            ROUND(MIN(m.valeur)::NUMERIC, 2) AS minimum,
            ROUND(MAX(m.valeur)::NUMERIC, 2) AS maximum,
            COUNT(m.id_mesure) AS nb_mesures
        FROM public.mesure m
        JOIN public.capteur c ON c.uuid_capteur = m.uuid_capteur
        WHERE LOWER(c.type_cap) = LOWER(%(type_cap)s)
          AND (%(id_zone)s::uuid IS NULL OR c.id_zone = %(id_zone)s::uuid)
          AND ((m.date_mesure + m.heure_mesure)::timestamp AT TIME ZONE %(tz)s)
              >= (NOW() - make_interval(hours => %(heures)s))
        GROUP BY horodatage, m.unite
        ORDER BY horodatage ASC;
    """
    try:
        with conn.cursor(row_factory=dict_row) as cur:
            cur.execute(
                sql,
                {
                    "type_cap": type_cap,
                    "heures": heures,
                    "id_zone": id_zone,
                    "tz": settings.app_timezone,
                },
            )
            rows = cur.fetchall()
    except psycopg.Error as exc:
        raise HTTPException(
            status_code=500,
            detail="Erreur SQL lors de la lecture des séries temporelles",
        ) from exc

    unite = rows[0]["unite"] if rows else ""
    return {
        "type_cap": type_cap,
        "heures": heures,
        "unite": unite,
        "count": len(rows),
        "items": rows,
    }
