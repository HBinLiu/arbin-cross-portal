from __future__ import annotations

import json
import math
from dataclasses import dataclass
from typing import Any

from app.services.ai_detect import detect_ai_text
from app.services.llm_provider import get_llm_provider

TOOL_IDS = ("humanizer", "detector", "tone_shift", "summarizer", "seo_meta")

TONES = ("professional", "casual", "friendly", "confident", "concise", "empathetic")


@dataclass
class ToolQuote:
    credits: int
    reason: str


def quote_credits(tool: str, text: str) -> ToolQuote:
    chars = len(text.strip())
    if tool in ("detector",):
        return ToolQuote(credits=1, reason="flat_per_run")
    if tool == "seo_meta":
        return ToolQuote(credits=2, reason="flat_per_run")
    # humanizer / tone_shift / summarizer: 1 credit per 500 chars, min 1
    units = max(1, math.ceil(chars / 500))
    return ToolQuote(credits=units, reason="per_500_chars")


def _system_prompt(tool: str, options: dict[str, Any]) -> str:
    if tool == "humanizer":
        return (
            "You are a careful editor. Rewrite the user's text so it sounds natural and human, "
            "keeping meaning. Avoid clichés and filler. Output only the rewritten text. "
            "Do not claim the result will bypass AI detectors."
        )
    if tool == "tone_shift":
        tone = options.get("tone") or "professional"
        if tone not in TONES:
            tone = "professional"
        return (
            f"Rewrite the user's text in a {tone} tone. Keep meaning. Output only the rewritten text."
        )
    if tool == "summarizer":
        length = options.get("length") or "short"
        if length not in ("short", "medium"):
            length = "short"
        guidance = "3-5 sentences" if length == "short" else "1-2 short paragraphs plus 3-5 bullet points"
        return (
            f"Summarize the user's text ({guidance}). Start with a prose summary, then optional bullets. "
            "Output only the summary."
        )
    if tool == "seo_meta":
        return (
            "Given a page or product description, return JSON only with keys: "
            "title (50-60 chars ideal), meta_description (140-160 chars), "
            "og_title, og_description. No markdown."
        )
    raise ValueError(f"unknown tool {tool}")


def run_tool(tool: str, text: str, options: dict[str, Any] | None = None) -> dict[str, Any]:
    options = options or {}
    cleaned = text.strip()
    if not cleaned:
        raise ValueError("text is required")
    if len(cleaned) > 20000:
        raise ValueError("text too long (max 20000 chars)")
    if tool not in TOOL_IDS:
        raise ValueError("unknown tool")

    quote = quote_credits(tool, cleaned)

    if tool == "detector":
        result = detect_ai_text(cleaned)
        return {
            "tool": tool,
            "credits_charged": quote.credits,
            "pricing_reason": quote.reason,
            "result": {
                "score": result.score,
                "label": result.label,
                "reasons": result.reasons,
            },
            "provider": "heuristic",
        }

    llm = get_llm_provider()
    system = _system_prompt(tool, options)
    output = llm.complete(system=system, user=cleaned)

    payload: Any
    if tool == "seo_meta":
        try:
            payload = json.loads(output)
        except json.JSONDecodeError:
            payload = {
                "title": output[:60],
                "meta_description": output[:160],
                "og_title": output[:60],
                "og_description": output[:160],
                "raw": output,
            }
    else:
        payload = {"text": output}

    return {
        "tool": tool,
        "credits_charged": quote.credits,
        "pricing_reason": quote.reason,
        "result": payload,
        "provider": getattr(llm, "name", "llm"),
    }
