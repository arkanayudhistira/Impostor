import random
import string
import uuid
import math
from typing import Optional

from models.game import GameRoom, Player, GamePhase, GameMode
from services.ai_service import generate_word, generate_word_pair, generate_question

# ---------------------------------------------------------------------------
# In-memory store — shared across the entire process
# ---------------------------------------------------------------------------
rooms: dict[str, GameRoom] = {}


# ---------------------------------------------------------------------------
# Room lifecycle
# ---------------------------------------------------------------------------

def _generate_code() -> str:
    chars = string.ascii_uppercase + string.digits
    while True:
        code = "".join(random.choices(chars, k=6))
        if code not in rooms:
            return code


def create_room(host_name: str) -> tuple[str, str]:
    """Create a new room. Returns (room_code, host_player_id)."""
    code = _generate_code()
    host_id = str(uuid.uuid4())
    room = GameRoom(code=code, host_id=host_id)
    room.players[host_id] = Player(player_id=host_id, name=host_name)
    rooms[code] = room
    return code, host_id


def join_room(code: str, player_name: str) -> tuple[Optional[str], Optional[str]]:
    """Join a room. Returns (player_id, error_message)."""
    room = rooms.get(code)
    if not room:
        return None, "Room not found"
    if room.phase != GamePhase.lobby:
        return None, "Game already in progress"
    if len(room.players) >= 12:
        return None, "Room is full"

    player_id = str(uuid.uuid4())
    room.players[player_id] = Player(player_id=player_id, name=player_name)
    return player_id, None


# ---------------------------------------------------------------------------
# Public state (safe to broadcast to all clients)
# ---------------------------------------------------------------------------

def get_public_state(room: GameRoom) -> dict:
    player_ids = list(room.players.keys())
    category_giver_id = (
        player_ids[room.category_giver_idx % len(player_ids)] if player_ids else None
    )

    return {
        "code": room.code,
        "host_id": room.host_id,
        "phase": room.phase.value,
        "mode": room.mode.value,
        "impostor_count": room.impostor_count,
        "category": room.category,
        # revealed to all once discussion starts so players can debate whose answer was off
        "question": room.secret_word if room.mode == GameMode.guess and room.phase not in (GamePhase.lobby, GamePhase.category_input, GamePhase.card_viewing) else None,
        "category_giver_id": category_giver_id,
        "players": [
            {
                "player_id": p.player_id,
                "name": p.name,
                "connected": p.connected,
                "card_viewed": p.card_viewed,
                "ready_to_vote": p.ready_to_vote,
                "vote_target": p.vote_target,
            }
            for p in room.players.values()
        ],
    }


# ---------------------------------------------------------------------------
# Phase transitions
# ---------------------------------------------------------------------------

def start_game(room: GameRoom) -> None:
    """Lobby → category_input. Resets per-round state."""
    for p in room.players.values():
        p.role = "regular"
        p.word = ""
        p.card_viewed = False
        p.ready_to_vote = False
        p.vote_target = None
    room.impostors = []
    room.category = ""
    room.secret_word = ""
    room.last_results = None
    room.phase = GamePhase.category_input


async def process_category(room: GameRoom, category: str) -> None:
    """Generate AI content, assign roles. category_input → card_viewing."""
    room.category = category
    player_ids = list(room.players.keys())

    # Clamp impostor count: at least 1, at most (players - 1)
    n_impostors = max(1, min(room.impostor_count, math.ceil(len(player_ids) / 2) - 1))
    impostor_ids = random.sample(player_ids, n_impostors)
    room.impostors = impostor_ids

    if room.mode in (GameMode.normal, GameMode.misled):
        if room.mode == GameMode.misled:
            secret, decoy = await generate_word_pair(category)
        else:
            secret = await generate_word(category)
            decoy = None
        room.secret_word = secret

        for pid in player_ids:
            p = room.players[pid]
            if pid in impostor_ids:
                p.role = "impostor"
                p.word = decoy if decoy else "You are the Impostor"
            else:
                p.role = "regular"
                p.word = secret

    else:  # GameMode.guess
        question = await generate_question(category)
        room.secret_word = question

        for pid in player_ids:
            p = room.players[pid]
            if pid in impostor_ids:
                p.role = "impostor"
                p.word = f"Category: {category}"
            else:
                p.role = "regular"
                p.word = question

    room.phase = GamePhase.card_viewing


def mark_card_viewed(room: GameRoom, player_id: str) -> None:
    """Mark a player's card as viewed. Auto-advance when all connected players have viewed."""
    if player_id in room.players:
        room.players[player_id].card_viewed = True

    connected = [p for p in room.players.values() if p.connected]
    if connected and all(p.card_viewed for p in connected):
        room.phase = GamePhase.playing


def mark_ready(room: GameRoom, player_id: str) -> None:
    """Mark player as ready to vote. Auto-advance when majority is ready."""
    if player_id in room.players:
        room.players[player_id].ready_to_vote = True

    connected = [p for p in room.players.values() if p.connected]
    total = len(connected)
    ready = sum(1 for p in connected if p.ready_to_vote)
    threshold = total // 2 + 1  # majority = 50% + 1

    if ready >= threshold:
        room.phase = GamePhase.voting
        for p in room.players.values():
            p.ready_to_vote = False


def cast_vote(room: GameRoom, voter_id: str, target_id: str) -> tuple[Optional[str], bool]:
    """Record a vote. Returns (eliminated_player_id, is_draw) when all connected players
    have voted. Returns (None, False) while still waiting for votes."""
    if voter_id not in room.players or target_id not in room.players:
        return None, False

    room.players[voter_id].vote_target = target_id

    # Wait only for currently-connected players
    connected = [p for p in room.players.values() if p.connected]
    if not all(p.vote_target is not None for p in connected):
        return None, False  # still waiting for more votes

    # Tally from everyone (including any who disconnected after voting)
    tally: dict[str, int] = {}
    for p in room.players.values():
        if p.vote_target:
            tally[p.vote_target] = tally.get(p.vote_target, 0) + 1

    if not tally:
        return None, False

    max_votes = max(tally.values())
    leaders = [pid for pid, votes in tally.items() if votes == max_votes]

    room.phase = GamePhase.results
    if len(leaders) > 1:
        return None, True  # draw — impostor wins
    return leaders[0], False


def build_results(room: GameRoom, eliminated_id: Optional[str], is_draw: bool = False) -> dict:
    """Build the game-over results payload."""
    impostor_names = [room.players[pid].name for pid in room.impostors if pid in room.players]
    eliminated_name = (
        room.players[eliminated_id].name
        if eliminated_id and eliminated_id in room.players
        else None
    )
    impostors_caught = bool(not is_draw and eliminated_id and eliminated_id in room.impostors)

    return {
        "eliminated_id": eliminated_id,
        "eliminated_name": eliminated_name,
        "impostor_ids": room.impostors,
        "impostor_names": impostor_names,
        "impostors_caught": impostors_caught,
        "is_draw": is_draw,
        "winner": "players" if impostors_caught else "impostor",
        "secret_word": room.secret_word,
        "mode": room.mode.value,
    }


def reset_for_next_round(room: GameRoom) -> None:
    """Reset to lobby for a new round, rotating the category giver."""
    # Remove players who are still disconnected
    disconnected_ids = [pid for pid, p in room.players.items() if not p.connected]
    for pid in disconnected_ids:
        del room.players[pid]

    for p in room.players.values():
        p.role = "regular"
        p.word = ""
        p.card_viewed = False
        p.ready_to_vote = False
        p.vote_target = None

    room.impostors = []
    room.category = ""
    room.secret_word = ""
    room.last_results = None
    room.phase = GamePhase.lobby
    room.category_giver_idx = (room.category_giver_idx + 1) % max(len(room.players), 1)
