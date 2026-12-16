"""Lightweight heuristic AI-text signals (lmscan-inspired, English-first)."""

from __future__ import annotations

import math
import re
from dataclasses import dataclass

_TRANSITION = {
    "however",
    "moreover",
    "furthermore",
    "additionally",
    "consequently",
    "therefore",
    "thus",
    "overall",
    "notably",
    "importantly",
}
_SLOP = {
    "delve",
    "tapestry",
    "landscape",
    "underscore",
    "pivotal",
    "robust",
    "seamless",
    "cutting-edge",
    "leverage",
    "holistic",
    "paradigm",
    "empower",
    "unlock",
    "game-changer",
    "in today's",
    "it's important to note",
}


@dataclass
class DetectResult:
    score: int
    label: str
    reasons: list[str]


def _sentences(text: str) -> list[str]:
    parts = re.split(r"(?<=[.!?])\s+", text.strip())
    return [p.strip() for p in parts if p.strip()]


def detect_ai_text(text: str) -> DetectResult:
    raw = text.strip()
    if len(raw) < 40:
        return DetectResult(score=0, label="too_short", reasons=["Text too short for a reliable signal."])

    sents = _sentences(raw)
    words = re.findall(r"[A-Za-z']+", raw.lower())
    n_words = max(len(words), 1)
    reasons: list[str] = []
    score = 20.0

    if len(sents) >= 3:
        lengths = [len(s.split()) for s in sents]
        mean = sum(lengths) / len(lengths)
        var = sum((x - mean) ** 2 for x in lengths) / len(lengths)
        if var < 8:
            score += 22
            reasons.append("Sentence lengths are unusually uniform.")
        elif var < 18:
            score += 10
            reasons.append("Sentence rhythm is somewhat even.")

    uniq = len(set(words))
    ttr = uniq / n_words
    if ttr < 0.45 and n_words > 80:
        score += 15
        reasons.append("Vocabulary looks repetitive for this length.")

    trans = sum(1 for w in words if w in _TRANSITION)
    if trans / n_words > 0.02:
        score += 12
        reasons.append("Heavy use of transition words common in AI drafts.")

    lower = raw.lower()
    slop_hits = [p for p in _SLOP if p in lower]
    if slop_hits:
        score += min(20, 6 * len(slop_hits))
        reasons.append("Stock AI phrasing detected: " + ", ".join(slop_hits[:4]) + ".")

    # Burstiness proxy: punctuation entropy-ish
    punct = re.findall(r"[,:;.—–-]", raw)
    if n_words > 60 and len(punct) / n_words < 0.03:
        score += 8
        reasons.append("Punctuation variety is low.")

    score = int(max(0, min(100, round(score))))
    if score >= 70:
        label = "likely_ai"
    elif score >= 45:
        label = "mixed"
    else:
        label = "likely_human"

    if not reasons:
        reasons.append("No strong AI stylistic markers found.")

    # dampen with mild randomness from length for stability display
    _ = math.log1p(n_words)
    return DetectResult(score=score, label=label, reasons=reasons)
