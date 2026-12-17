"""검토 실행부 — CLI(scripts/intake_review.py)와 서버 자동 실행이 함께 쓴다."""

from __future__ import annotations

import logging

from aichart.config import Settings
from aichart.intake_review.bridge import IntakeApp
from aichart.intake_review.review import review_session

log = logging.getLogger(__name__)

DEFAULT_APP_PATH = "C:/Users/Samsung/interview"


def is_enabled(settings: Settings) -> bool:
    return bool(settings.get("intake_review", "enabled", default=False))


def resolve_provider(db, settings: Settings) -> str:
    """intake_review.provider → 관리 화면에서 고른 SOAP 공급자 → settings.yaml soap.provider 순."""
    from aichart.soap.base import PROVIDER_LABELS

    explicit = settings.get("intake_review", "provider", default=None)
    if explicit:
        return explicit
    chosen = db.get_setting("soap_provider", "")
    return chosen if chosen in PROVIDER_LABELS else settings.get("soap", "provider", default="openai")


def load_app(settings: Settings) -> IntakeApp:
    return IntakeApp(settings.get("intake_review", "app_path", default=DEFAULT_APP_PATH))


def run_reviews(db, settings: Settings, session_ids: list[int], *, provider: str | None = None,
                on_result=None) -> list[dict]:
    from aichart.soap.base import make_provider

    app = load_app(settings)
    llm = make_provider(settings, provider or resolve_provider(db, settings))
    model = settings.get("intake_review", "model", default=None)
    if model and hasattr(llm, "model"):
        llm.model = model  # 검토 전용 모델 (SOAP 차트 모델은 그대로)
    results = []
    for sid in session_ids:
        try:
            r = review_session(db, settings, sid, app=app, llm=llm)
        except Exception as e:  # noqa: BLE001 — 한 건 실패가 나머지를 막지 않게
            log.exception("intake review failed: session %s", sid)
            db.save_intake_review(sid, "error", app.version, {"reasons": [f"검토 실패: {e}"[:300]]})
            r = {"session_id": sid, "verdict": "error", "reasons": [str(e)[:300]]}
        results.append(r)
        if on_result:
            on_result(r)
    return results
