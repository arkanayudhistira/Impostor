from fastapi import APIRouter, WebSocket, WebSocketDisconnect

from models.game import GamePhase, GameMode
from services.game_service import (
    rooms,
    get_public_state,
    start_game,
    process_category,
    mark_card_viewed,
    mark_ready,
    cast_vote,
    build_results,
    reset_for_next_round,
)

router = APIRouter(tags=["websocket"])


# ---------------------------------------------------------------------------
# Broadcast helpers
# ---------------------------------------------------------------------------

async def _send(player, message: dict) -> None:
    """Send a JSON message to a single player, silently ignoring send errors."""
    if player.ws and player.connected:
        try:
            await player.ws.send_json(message)
        except Exception:
            player.connected = False
            player.ws = None


async def broadcast(room, message: dict) -> None:
    """Send a message to every connected player in the room."""
    for p in list(room.players.values()):
        await _send(p, message)


async def broadcast_state(room) -> None:
    """Broadcast the public room state to all connected players."""
    await broadcast(room, {"type": "room_updated", "data": get_public_state(room)})


async def send_role_cards(room) -> None:
    """Send each player their personal role card (private — not broadcast)."""
    for p in room.players.values():
        if p.ws and p.connected:
            await _send(p, {
                "type": "role_card",
                "data": {
                    "role": p.role,
                    "word": p.word,
                    "mode": room.mode.value,
                    "category": room.category,
                },
            })


# ---------------------------------------------------------------------------
# WebSocket endpoint
# ---------------------------------------------------------------------------

@router.websocket("/ws/{room_code}/{player_id}")
async def websocket_endpoint(websocket: WebSocket, room_code: str, player_id: str):
    room = rooms.get(room_code.upper())
    if not room or player_id not in room.players:
        await websocket.close(code=4004, reason="Room or player not found")
        return

    player = room.players[player_id]
    await websocket.accept()
    player.ws = websocket
    player.connected = True

    # Bring connecting player up to speed
    await broadcast_state(room)

    # Re-send personal role card if mid-game
    if room.phase not in (GamePhase.lobby, GamePhase.category_input) and player.word:
        await _send(player, {
            "type": "role_card",
            "data": {
                "role": player.role,
                "word": player.word,
                "mode": room.mode.value,
                "category": room.category,
            },
        })

    # Re-send results if reconnecting during results phase
    if room.phase == GamePhase.results and room.last_results:
        await _send(player, {"type": "game_over", "data": room.last_results})

    try:
        while True:
            try:
                data = await websocket.receive_json()
            except ValueError:
                continue  # ignore malformed JSON frames

            await _handle(room, player_id, data.get("type", ""), data.get("data", {}))

    except WebSocketDisconnect:
        player.connected = False
        player.ws = None
        await broadcast_state(room)


# ---------------------------------------------------------------------------
# Message dispatcher
# ---------------------------------------------------------------------------

async def _handle(room, player_id: str, msg_type: str, data: dict) -> None:
    is_host = player_id == room.host_id

    # --- Lobby settings (host only) ----------------------------------------
    if msg_type == "set_mode" and is_host and room.phase == GamePhase.lobby:
        try:
            room.mode = GameMode(data.get("mode"))
        except (ValueError, TypeError):
            return
        await broadcast_state(room)

    elif msg_type == "set_impostor_count" and is_host and room.phase == GamePhase.lobby:
        count = int(data.get("count", 1))
        room.impostor_count = max(1, min(count, (len(room.players) - 1) // 2))
        await broadcast_state(room)

    # --- Start game (host only, ≥3 players) ---------------------------------
    elif msg_type == "start_game" and is_host and room.phase == GamePhase.lobby:
        if len(room.players) < 3:
            await room.players[player_id].ws.send_json({
                "type": "error",
                "data": {"message": "Need at least 3 players to start"},
            })
            return
        start_game(room)
        await broadcast_state(room)

    # --- Category input (designated player only) ----------------------------
    elif msg_type == "set_category" and room.phase == GamePhase.category_input:
        player_ids = list(room.players.keys())
        giver_id = player_ids[room.category_giver_idx % len(player_ids)]
        if player_id != giver_id:
            return
        category = str(data.get("category", "")).strip()
        if not category:
            return
        try:
            await process_category(room, category)
        except Exception as exc:
            giver = room.players.get(player_id)
            if giver:
                await _send(giver, {
                    "type": "error",
                    "data": {"message": f"AI generation failed — try a different category. ({exc})"},
                })
            return
        await broadcast_state(room)
        await send_role_cards(room)

    # --- Card viewing --------------------------------------------------------
    elif msg_type == "card_viewed" and room.phase == GamePhase.card_viewing:
        mark_card_viewed(room, player_id)
        await broadcast_state(room)

    # --- Ready to vote -------------------------------------------------------
    elif msg_type == "ready_to_vote" and room.phase == GamePhase.playing:
        mark_ready(room, player_id)
        await broadcast_state(room)

    # --- Voting --------------------------------------------------------------
    elif msg_type == "cast_vote" and room.phase == GamePhase.voting:
        target_id = data.get("target_id")
        if not target_id:
            return
        eliminated_id, is_draw = cast_vote(room, player_id, target_id)
        await broadcast_state(room)
        if room.phase == GamePhase.results:
            results = build_results(room, eliminated_id, is_draw)
            room.last_results = results
            await broadcast(room, {"type": "game_over", "data": results})

    # --- Play again (host only) ----------------------------------------------
    elif msg_type == "play_again" and is_host and room.phase == GamePhase.results:
        reset_for_next_round(room)
        await broadcast_state(room)
