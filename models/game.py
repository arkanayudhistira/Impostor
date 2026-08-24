from dataclasses import dataclass, field
from typing import Optional, Any
from enum import Enum


class GameMode(str, Enum):
    normal = "normal"
    misled = "misled"
    guess = "guess"


class GamePhase(str, Enum):
    lobby = "lobby"
    category_input = "category_input"
    card_viewing = "card_viewing"
    playing = "playing"
    voting = "voting"
    results = "results"


@dataclass
class Player:
    player_id: str
    name: str
    ws: Optional[Any] = None          # WebSocket — excluded from serialization
    connected: bool = False
    role: str = "regular"             # "regular" | "impostor"
    word: str = ""                    # what this player sees on their card
    card_viewed: bool = False
    ready_to_vote: bool = False
    vote_target: Optional[str] = None  # player_id they voted for


@dataclass
class GameRoom:
    code: str
    host_id: str
    players: dict = field(default_factory=dict)   # player_id → Player
    mode: GameMode = GameMode.normal
    impostor_count: int = 1
    category: str = ""
    secret_word: str = ""
    impostors: list = field(default_factory=list)
    phase: GamePhase = GamePhase.lobby
    category_giver_idx: int = 0
    last_results: Optional[dict] = None           # cached for reconnecting clients
