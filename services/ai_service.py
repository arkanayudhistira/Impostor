import json
import logging
import os
import random

from google import genai
from pydantic import BaseModel

logger = logging.getLogger(__name__)

_client: genai.Client | None = None
MODEL = os.getenv("GEMINI_MODEL", "gemini-2.0-flash")


def _get_client() -> genai.Client:
    global _client
    if _client is None:
        api_key = os.getenv("GEMINI_API_KEY")
        if not api_key:
            raise RuntimeError("GEMINI_API_KEY environment variable is not set")
        _client = genai.Client(api_key=api_key)
    return _client


class _StringList(BaseModel):
    items: list[str]


async def _generate_list(prompt: str) -> list[str]:
    client = _get_client()
    response = await client.aio.models.generate_content(
        model=MODEL,
        contents=prompt,
        config=genai.types.GenerateContentConfig(
            response_mime_type="application/json",
            response_schema=_StringList,
        ),
    )
    items = json.loads(response.text)["items"]
    logger.info("Generated list (%d items): %s", len(items), items)
    return items


async def generate_word(category: str) -> str:
    items = await _generate_list(
        f'Generate between 4 and 20 distinct, common, recognizable words that belong to the category "{category}". '
        "Aim for variety — no duplicates, no near-synonyms. Minimum 4, maximum 20."
    )
    return random.choice(items)


async def generate_word_pair(category: str) -> tuple[str, str]:
    """Returns (secret_word, impostor_word) — two distinct picks from the same generated list."""
    items = await _generate_list(
        f'Generate between 4 and 20 distinct, common, recognizable words that belong to the category "{category}". '
        "Aim for variety — no duplicates, no near-synonyms. Minimum 4, maximum 20."
    )
    if len(items) < 2:
        items += ["mystery"]  # ensure at least two candidates
    secret = random.choice(items)
    decoy = random.choice([w for w in items if w != secret])
    return secret, decoy


async def generate_question(category: str) -> str:
    items = await _generate_list(
        f'Generate between 4 and 20 personal or subjective questions for the category "{category}". '
        "Each question must be fun for a party game: interesting, open-ended, and not factual are a must, "
        "playful, devious, embarrassing, and funny are great, sexual or explicit questions are fine. "
        "There is no single obvious correct answer. Minimum 4, maximum 20."
    )
    return random.choice(items)
