"""LLM provider for light site tools. Default: fake (no external calls)."""

from __future__ import annotations

import json
import urllib.error
import urllib.request

from app.config import get_settings


class FakeLLMProvider:
    name = "fake"

    def complete(self, *, system: str, user: str) -> str:
        # Deterministic demo output so sites work without API keys.
        tool_hint = ""
        if "humanizer" in system.lower() or "natural" in system.lower():
            tool_hint = "humanized"
        elif "tone" in system.lower():
            tool_hint = "tone-adjusted"
        elif "summar" in system.lower():
            tool_hint = "summary"
        elif "seo" in system.lower() or "meta" in system.lower():
            return json.dumps(
                {
                    "title": "Demo SEO Title for Your Page | Brand",
                    "meta_description": "A clear meta description generated in fake mode for local demos. Replace with a real LLM provider in production.",
                    "og_title": "Demo SEO Title for Your Page",
                    "og_description": "Open Graph description placeholder from FakeLLMProvider.",
                }
            )
        body = user.strip()
        if len(body) > 1200:
            body = body[:1200] + "…"
        if tool_hint == "summary":
            first = body.split(".")[0].strip() or body[:160]
            return f"{first}.\n\n- Key point one from the source\n- Key point two from the source\n- Key point three from the source"
        prefix = {
            "humanized": "Here's a more natural rewrite:\n\n",
            "tone-adjusted": "Tone-adjusted version:\n\n",
        }.get(tool_hint, "Result:\n\n")
        return f"{prefix}{body}"


class OpenAICompatibleProvider:
    name = "openai"

    def __init__(self, *, api_key: str, base_url: str, model: str) -> None:
        self.api_key = api_key
        self.base_url = base_url.rstrip("/")
        self.model = model

    def complete(self, *, system: str, user: str) -> str:
        payload = {
            "model": self.model,
            "messages": [
                {"role": "system", "content": system},
                {"role": "user", "content": user},
            ],
            "temperature": 0.7,
        }
        req = urllib.request.Request(
            f"{self.base_url}/chat/completions",
            data=json.dumps(payload).encode("utf-8"),
            headers={
                "Content-Type": "application/json",
                "Authorization": f"Bearer {self.api_key}",
            },
            method="POST",
        )
        try:
            with urllib.request.urlopen(req, timeout=60) as resp:
                data = json.loads(resp.read().decode("utf-8"))
        except urllib.error.HTTPError as exc:
            detail = exc.read().decode("utf-8", errors="ignore")
            raise RuntimeError(f"llm http {exc.code}: {detail}") from exc
        return data["choices"][0]["message"]["content"]


def get_llm_provider():
    settings = get_settings()
    if settings.llm_provider == "openai":
        if not settings.llm_api_key:
            raise RuntimeError("LLM_API_KEY required when LLM_PROVIDER=openai")
        return OpenAICompatibleProvider(
            api_key=settings.llm_api_key,
            base_url=settings.llm_base_url,
            model=settings.llm_model,
        )
    return FakeLLMProvider()
