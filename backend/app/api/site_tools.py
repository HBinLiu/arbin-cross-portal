from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.db import get_db
from app.models import Site, SiteUser
from app.security.deps import get_current_site_user
from app.services.ai_tools import TOOL_IDS, TONES, quote_credits, run_tool
from app.services.credits import apply_credit_delta
from app.services.ids import new_id

router = APIRouter(prefix="/sites/{site_id}/tools", tags=["site-tools"])


class ToolRunIn(BaseModel):
    text: str = Field(min_length=1, max_length=20000)
    options: dict = Field(default_factory=dict)
    idempotency_key: str | None = Field(default=None, max_length=128)


class ToolQuoteIn(BaseModel):
    text: str = Field(min_length=0, max_length=20000)


def _assert_site(db: Session, site_id: str, user: SiteUser) -> None:
    if user.site_id != site_id:
        raise HTTPException(status_code=403, detail="site mismatch")
    site = db.get(Site, site_id)
    if not site or site.status != "active":
        raise HTTPException(status_code=404, detail="site not found")


@router.get("")
def list_tools(site_id: str) -> dict:
    return {
        "tools": [
            {"id": "humanizer", "billing": "per_500_chars"},
            {"id": "detector", "billing": "flat_1"},
            {"id": "tone_shift", "billing": "per_500_chars", "tones": list(TONES)},
            {"id": "summarizer", "billing": "per_500_chars", "lengths": ["short", "medium"]},
            {"id": "seo_meta", "billing": "flat_2"},
        ]
    }


@router.post("/{tool}/quote")
def quote_tool(
    site_id: str,
    tool: str,
    body: ToolQuoteIn,
    db: Session = Depends(get_db),
    user: SiteUser = Depends(get_current_site_user),
) -> dict:
    _assert_site(db, site_id, user)
    if tool not in TOOL_IDS:
        raise HTTPException(status_code=404, detail="unknown tool")
    q = quote_credits(tool, body.text or "x")
    if not (body.text or "").strip():
        # empty text quote defaults to min charge preview
        q = quote_credits(tool, "x")
    return {"tool": tool, "credits": q.credits, "reason": q.reason}


@router.post("/{tool}/run")
def run_site_tool(
    site_id: str,
    tool: str,
    body: ToolRunIn,
    db: Session = Depends(get_db),
    user: SiteUser = Depends(get_current_site_user),
) -> dict:
    _assert_site(db, site_id, user)
    if tool not in TOOL_IDS:
        raise HTTPException(status_code=404, detail="unknown tool")

    try:
        preview = quote_credits(tool, body.text)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    idem = body.idempotency_key or f"tool:{tool}:{user.id}:{new_id()}"
    try:
        wallet = apply_credit_delta(
            db,
            site_id=site_id,
            user_id=user.id,
            delta=-preview.credits,
            reason=f"tool:{tool}",
            idempotency_key=idem,
        )
        db.flush()
    except ValueError as exc:
        db.rollback()
        raise HTTPException(status_code=402, detail=str(exc)) from exc

    try:
        out = run_tool(tool, body.text, body.options)
    except ValueError as exc:
        # refund on validation/provider failure after debit
        apply_credit_delta(
            db,
            site_id=site_id,
            user_id=user.id,
            delta=preview.credits,
            reason=f"tool:{tool}:refund",
            idempotency_key=f"{idem}:refund",
        )
        db.commit()
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except RuntimeError as exc:
        apply_credit_delta(
            db,
            site_id=site_id,
            user_id=user.id,
            delta=preview.credits,
            reason=f"tool:{tool}:refund",
            idempotency_key=f"{idem}:refund",
        )
        db.commit()
        raise HTTPException(status_code=502, detail=str(exc)) from exc

    db.commit()
    return {
        **out,
        "credits_charged": preview.credits,
        "quoted_credits": preview.credits,
        "balance": wallet.balance,
        "idempotency_key": idem,
    }
