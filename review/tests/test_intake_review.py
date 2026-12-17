"""문진 앱 자동 검토 — 판정 규칙 · 요약 재현 · 전체 흐름 (LLM 은 가짜, 문진 앱 검색기는 실제 저장소)."""

import json
import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "src"))

from aichart.config import load_settings
from aichart.db.database import Database
from aichart.intake_review import review as R
from aichart.intake_review.prompt import app_summary, catalog_text
from aichart.soap.base import LLMResponse
from aichart.stt.base import TranscriptSegment

APP_PATH = Path(load_settings().get("intake_review", "app_path", default="C:/Users/Samsung/interview"))
needs_app = pytest.mark.skipif(not (APP_PATH / "data.js").exists(), reason="문진 앱 저장소 없음")


@pytest.fixture(scope="module")
def app():
    from aichart.intake_review.bridge import IntakeApp

    return IntakeApp(APP_PATH)


# -- 판정 규칙 ---------------------------------------------------------------------

def test_decide_rules():
    sim = {"symptoms": [{"id": "ear_pain"}]}
    ok = {"cc": "match", "missed": [], "wrong": [], "side_dur_ok": True}
    assert R.decide(sim, ok, True) == ("pass", [])
    assert R.decide(sim, {**ok, "cc": "partial"}, True)[0] == "partial"
    assert R.decide(sim, {**ok, "side_dur_ok": False}, True)[0] == "partial"
    assert R.decide(sim, ok, False)[0] == "partial"          # 검색으로 주호소가 안 뜸
    assert R.decide(sim, ok, None) == ("pass", [])           # 직접 쓴 말이 없으면 검색 점검 생략
    assert R.decide(sim, {**ok, "cc": "miss"}, True)[0] == "fail"
    assert R.decide({"symptoms": [], "not_in_app": ["발 저림"]}, ok, None)[0] == "fail"  # 앱 사전에 없음
    assert R.decide({"symptoms": []}, ok, None)[0] == "skip"  # 대본에서 호소를 못 찾음 = 앱 문제 아님
    assert R.decide(sim, {**ok, "cc": "maybe"}, True)[0] == "error"


def test_parse_json_strips_fences():
    assert R.parse_json('설명\n```json\n{"cc": "match"}\n```') == {"cc": "match"}


def test_summarize_counts_and_rates():
    rows = [
        {"session_id": 1, "verdict": "pass", "app_version": "a", "details": {}},
        {"session_id": 2, "verdict": "partial", "app_version": "a",
         "details": {"judge": {"missed": ["Cough"]}, "search_missed": ["cough"], "not_in_app": ["발바닥 저림"]}},
        {"session_id": 3, "verdict": "fail", "app_version": "a", "details": {"reasons": ["x"], "judge": {"missed": ["cough"]}}},
        {"session_id": 4, "verdict": "skip", "app_version": "a", "details": {}},
    ]
    s = R.summarize(rows)
    assert s["counts"]["pass"] == 1 and s["counts"]["skip"] == 1
    assert s["pass_rate"] == round(1 / 3, 3)                   # skip 은 분모에서 제외
    assert s["pass_or_partial_rate"] == round(2 / 3, 3)
    assert s["top_missed_in_summary"][0] == ("cough", 2)      # 대소문자 합침
    assert [f["session_id"] for f in s["recent_fails"]] == [3]
    assert "통과율" in R.report_markdown(s)


# -- 문진 앱 연결 ------------------------------------------------------------------

@needs_app
def test_bridge_catalog_and_match(app):
    cat = app.catalog
    assert "ear_pain" in cat["by_id"] and cat["DUR"] and cat["SIDE"]
    assert "ear_pain |" in catalog_text(cat)
    hits = app.match(["기가 아파서 멘봉으로 팠어요"])[0]
    assert {"ear_pain", "ear_picking"} <= {h["id"] for h in hits}


@needs_app
def test_app_summary_mirrors_app_format(app):
    sim = {"symptoms": [
        {"id": "ear_pain", "side": "R", "dur": "d3", "sev": "2", "course": "inter",
         "answers": {"earTrigger": [0], "painChar": [99]}},
        {"id": "tinnitus", "side": None, "dur": None, "answers": {}},
        {"id": "no_such_symptom"},
    ]}
    s = app_summary(app.catalog, sim)
    assert s.splitlines()[0] == "CC: Otalgia, Rt., for 2–3 days"
    assert "recent cotton-swab use/ear picking" in s
    assert "Otalgia: Rt., 2–3 days, moderate, intermittent" in s
    assert "no_such" not in s and "Tinnitus" in s


# -- 전체 흐름 (가짜 LLM) ----------------------------------------------------------

class FakeLLM:
    def __init__(self, sim: dict, judge: dict):
        self.replies = [json.dumps(sim, ensure_ascii=False), json.dumps(judge)]
        self.calls = []

    def generate(self, *, system, user, json_output=True, on_delta=None):
        self.calls.append(user)
        return LLMResponse(text=self.replies[len(self.calls) - 1], model="fake")


class _NoDeid:
    def run_segments(self, segments):
        return [dict(s) for s in segments], {}


@pytest.fixture
def db(tmp_path, monkeypatch):
    monkeypatch.setattr("aichart.soap.generate.get_deidentifier", lambda: _NoDeid())
    return Database(tmp_path / "t.db")


def _confirmed_session(db, chart_s: str):
    s = db.create_session()
    db.replace_segments(s["id"], [
        TranscriptSegment(0, 2, "DR", "오늘 어떤 게 불편하신가요?"),
        TranscriptSegment(2, 5, "PT", "오른쪽 기가 아프고 삼일 됐어요."),
    ])
    db.confirm_chart(s["id"], json.dumps({"S": chart_s, "O": "", "A": "", "P": ""}))
    return s["id"]


@needs_app
def test_review_session_pass_and_saved(db, app):
    sid = _confirmed_session(db, "Rt. otalgia\nfor 3 days")
    llm = FakeLLM(
        {"typed": "오른쪽 기가 아파요", "symptoms": [{"id": "ear_pain", "side": "R", "dur": "d3", "answers": {}},
                                                 {"id": "bogus_id"}],
         "not_in_app": [], "doctor_questions_missing": ["최근 면봉 사용 여부"], "visit_only": False},
        {"cc": "match", "missed": [], "wrong": [], "side_dur_ok": True, "note": "일치"},
    )
    r = R.review_session(db, load_settings(), sid, app=app, llm=llm)
    assert r["verdict"] == "pass"
    assert r["invalid_ids"] == ["bogus_id"] and r["chosen"] == ["ear_pain"]
    assert "ear_pain" in r["search_found"]                 # 사투리(기→귀)로 써도 검색됨
    assert "[PT] 오른쪽 기가 아프고" in llm.calls[0]         # 대본이 시뮬레이션 입력에 들어감
    assert "CC: Otalgia, Rt., for 2–3 days" in llm.calls[1]
    saved = db.get_intake_review(sid)
    assert saved["verdict"] == "pass" and saved["app_version"] == app.version
    assert db.sessions_pending_intake_review(10) == []


@needs_app
def test_review_session_skip_without_chart_s(db, app):
    sid = _confirmed_session(db, "")
    r = R.review_session(db, load_settings(), sid, app=app, llm=FakeLLM({}, {}))
    assert r["verdict"] == "skip"


@needs_app
def test_review_session_bad_llm_output_is_error_and_retried(db, app):
    sid = _confirmed_session(db, "otalgia")

    class Broken:
        def generate(self, **kw):
            return LLMResponse(text="죄송합니다", model="fake")

    assert R.review_session(db, load_settings(), sid, app=app, llm=Broken())["verdict"] == "error"
    assert db.sessions_pending_intake_review(10) == [sid]   # 오류 건은 다음 실행 때 다시 검토
