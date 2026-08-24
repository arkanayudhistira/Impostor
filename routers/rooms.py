from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from services.game_service import create_room, join_room

router = APIRouter(prefix="/api", tags=["rooms"])


class CreateRoomRequest(BaseModel):
    host_name: str


class JoinRoomRequest(BaseModel):
    player_name: str


@router.post("/rooms")
async def create_room_endpoint(body: CreateRoomRequest):
    name = body.host_name.strip()[:20]
    if not name:
        raise HTTPException(status_code=400, detail="host_name is required")
    code, host_id = create_room(name)
    return {"room_code": code, "player_id": host_id}


@router.post("/rooms/{code}/join")
async def join_room_endpoint(code: str, body: JoinRoomRequest):
    name = body.player_name.strip()[:20]
    if not name:
        raise HTTPException(status_code=400, detail="player_name is required")
    player_id, error = join_room(code.upper(), name)
    if error:
        status = 404 if "not found" in error.lower() else 400
        raise HTTPException(status_code=status, detail=error)
    return {"player_id": player_id, "room_code": code.upper()}
