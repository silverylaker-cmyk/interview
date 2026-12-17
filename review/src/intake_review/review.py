"""진료 1건 검토 + 누적 리포트.

판정 기준
- pass    : 앱 요약이 확정 차트 S 의 주호소와 같은 뜻(cc=match), 좌우 · 기간 모순 없음,
            환자가 쓴 말로 앱 검색이 주호소를 찾아냄
- partial : 주호소는 잡았지만 다른 증상이 빠졌거나(cc=partial), 좌우 · 기간이 어긋나거나,
            검색으로는 주호소가 안 떠서 목록에서 직접 골라야 하는 경우
- fail    : 환자 증상이 앱 사전에 없어 고를 수 없거나, 앱 요약이 주호소를 놓침(cc=miss)
- skip    : 비교할 것이 없음 (차트 S · 대본 없음, 또는 대본에서 환자 호소를 확인할 수 없음 — 앱 문제가 아님)
- error   : 비식별화 게이트 차단, LLM · 앱 실행 실패 (다음 실행 때 다시 검토)
"""

from __future__ import annotations

import json
import re
from collections import Counter

from aichart.config import Settings
from aichart.intake_review.bridge import IntakeApp
from aichart.intake_review.prompt import JUDGE_SYSTEM, SIM_SYSTEM, app_summary, judge_user, sim_user

VERDICTS = ("pass", "partial", "fail", "skip", "error")


def parse_json(text: str) -> dict:
    cleaned = re.sub(r"^```(?:json)?\s*|\s*```$", "", text.strip(), flags=re.MULTILINE).strip()
    start, end = cleaned.find("{"), cleaned.rfind("}")
    if start == -1 or end <= start:
        raise ValueError(f"JSON 객체를 찾을 수 없음: {text[:200]}")
    return json.loads(cleaned[start : end + 1])


def _chart_s(chart: dict | None) -> str:
    raw = chart and (chart.get("soap_edited") or chart.get("soap_json_raw"))
    if not raw:
        return ""
    try:
        return str(json.loads(raw).get("S") or "").strip()
    except (ValueError, AttributeError):
        return ""


def decide(sim: dict, judge: dict, main_found: bool | None) -> tuple[str, list[str]]:
    """시뮬레이션 · 판정 결과 → (verdict, 사유 목록)."""
    reasons = []
    if not sim.get("symptoms"):
        if sim.get("not_in_app"):
            return "fail", ["환자 증상이 앱 사전에 없음: " + ", ".join(map(str, sim["not_in_app"]))[:200]]
        return "skip", ["대본에서 환자 호소를 확인할 수 없음 (전사 품질)"]
    cc = judge.get("cc")
    if cc == "miss":
        return "fail", ["앱 요약에 차트 주호소가 없음"]
    if cc == "partial":
        reasons.append("차트 S 의 일부 증상이 앱 요약에 없음")
    if judge.get("side_dur_ok") is False or judge.get("wrong"):
        reasons.append("좌우 · 기간 등 차트와 어긋남")
    if main_found is False:
        reasons.append("환자가 쓴 말로 검색하면 주호소가 안 뜸 (목록에서 골라야 함)")
    if cc not in ("match", "partial"):
        return "error", [f"판정 결과 형식 오류: cc={cc!r}"]
    return ("partial" if reasons else "pass"), reasons


def review_session(db, settings: Settings, session_id: int, *, app: IntakeApp, llm) -> dict:
    """진료 1건 검토 후 DB 저장. llm: soap.base.LLMProvider (generate(system=, user=, json_output=))."""
    from aichart.deid.patterns import residual_risk_scan
    from aichart.soap.generate import get_deidentifier

    def save(verdict: str, details: dict) -> dict:
        db.save_intake_review(session_id, verdict, app.version, details)
        return {"session_id": session_id, "verdict": verdict, **details}

    chart_s = _chart_s(db.get_chart(session_id))
    if not chart_s:
        return save("skip", {"reasons": ["확정 차트 S 없음"]})
    segments = db.get_segments(session_id)
    if not segments:
        return save("skip", {"reasons": ["대본 없음"]})

    # 비식별화 — SOAP 생성과 같은 로컬 NER + 전송 직전 정규식 게이트
    deid_segments, _ = get_deidentifier().run_segments(segments)
    hits = residual_risk_scan("\n".join(s["text"] for s in deid_segments))
    if hits:
        return save("error", {"reasons": [f"비식별화 게이트 차단: {hits}"]})

    cat = app.catalog
    try:
        sim = parse_json(llm.generate(system=SIM_SYSTEM, user=sim_user(cat, deid_segments), json_output=True).text)
    except Exception as e:  # noqa: BLE001 — LLM · 파싱 실패는 error 로 남기고 다음 실행 때 재시도
        return save("error", {"reasons": [f"가상 환자 시뮬레이션 실패: {e}"[:300]]})

    raw_syms = sim.get("symptoms") or []
    sim["symptoms"] = [s for s in raw_syms if isinstance(s, dict) and s.get("id") in cat["by_id"]]
    invalid_ids = [s.get("id") for s in raw_syms if isinstance(s, dict) and s.get("id") not in cat["by_id"]]

    # 앱 검색기 점검 — 환자가 쓴 말로 고른 증상이 화면 후보에 뜨는지 (LLM 없이 앱 코드 실행)
    typed = str(sim.get("typed") or "").strip()
    chosen = [s["id"] for s in sim["symptoms"]]
    found = {r["id"] for r in app.match([typed])[0]} if typed else set()
    main_found = (chosen[0] in found) if (typed and chosen) else None
    search_missed = [i for i in chosen if typed and i not in found]

    summary = app_summary(cat, sim)
    if not chosen:
        judge = {"cc": "miss", "missed": [], "wrong": [], "side_dur_ok": True, "note": "고른 증상 없음"}
    else:
        try:
            judge = parse_json(llm.generate(system=JUDGE_SYSTEM, user=judge_user(chart_s, summary), json_output=True).text)
        except Exception as e:  # noqa: BLE001
            return save("error", {"reasons": [f"차트 대조 판정 실패: {e}"[:300]], "sim": sim, "app_summary": summary})

    verdict, reasons = decide(sim, judge, main_found)
    return save(verdict, {
        "reasons": reasons,
        "typed": typed,
        "chosen": chosen,
        "invalid_ids": invalid_ids,
        "search_found": sorted(found),
        "search_missed": search_missed,
        "not_in_app": sim.get("not_in_app") or [],
        "doctor_questions_missing": sim.get("doctor_questions_missing") or [],
        "visit_only": bool(sim.get("visit_only")),
        "app_summary": summary,
        "chart_s": chart_s,
        "judge": judge,
        "sim": sim,
    })


# -- 누적 리포트 -----------------------------------------------------------------

def summarize(rows: list[dict], top: int = 15) -> dict:
    """intake_reviews 행 목록 → 통과율 · 자주 나오는 문제."""
    counts = Counter(r["verdict"] for r in rows)
    judged = counts["pass"] + counts["partial"] + counts["fail"]
    missed, not_in_app, dq, search_missed, fails = Counter(), Counter(), Counter(), Counter(), []
    for r in rows:
        d = r["details"]
        missed.update(m.strip().lower() for m in (d.get("judge") or {}).get("missed", []) if m)
        not_in_app.update(x.strip() for x in d.get("not_in_app", []) if x)
        dq.update(x.strip() for x in d.get("doctor_questions_missing", []) if x)
        search_missed.update(d.get("search_missed", []))
        if r["verdict"] == "fail":
            fails.append({"session_id": r["session_id"], "reasons": d.get("reasons", []),
                          "note": (d.get("judge") or {}).get("note", ""), "chart_s": d.get("chart_s", "")[:120],
                          "app_summary": d.get("app_summary", "")[:160]})
    return {
        "total": len(rows),
        "counts": {v: counts[v] for v in VERDICTS},
        "pass_rate": round(counts["pass"] / judged, 3) if judged else None,
        "pass_or_partial_rate": round((counts["pass"] + counts["partial"]) / judged, 3) if judged else None,
        "app_versions": dict(Counter(r.get("app_version") or "?" for r in rows)),
        "top_missed_in_summary": missed.most_common(top),
        "top_not_in_app": not_in_app.most_common(top),
        "top_doctor_questions_missing": dq.most_common(top),
        "top_search_missed": search_missed.most_common(top),
        "recent_fails": fails[-10:],
    }


def report_markdown(s: dict) -> str:
    pct = lambda x: "-" if x is None else f"{x * 100:.0f}%"  # noqa: E731
    c = s["counts"]
    out = [
        "# 문진 앱 자동 검토 리포트",
        "",
        f"검토 {s['total']}건 · 통과 {c['pass']} · 부분 {c['partial']} · 실패 {c['fail']} · 제외 {c['skip']} · 오류 {c['error']}",
        "",
        f"- **통과율**: {pct(s['pass_rate'])} (통과 ÷ 판정된 진료)",
        f"- **통과 + 부분 통과**: {pct(s['pass_or_partial_rate'])}",
        f"- 앱 버전: {', '.join(f'{k} ({v}건)' for k, v in s['app_versions'].items())}",
    ]

    def section(title: str, items: list, hint: str):
        out.extend(["", f"## {title}", f"_{hint}_", ""])
        out.extend([f"- {k} — {n}건" for k, n in items] or ["- 없음"])

    section("앱 요약에서 자주 빠진 증상", s["top_missed_in_summary"], "차트 S 에는 있는데 앱 요약에 없던 것")
    section("앱 사전에 없는 환자 표현", s["top_not_in_app"], "가상 환자가 고를 항목을 찾지 못한 것 → 새 증상 후보")
    section("검색으로 안 찾아진 증상", s["top_search_missed"], "환자가 쓴 말로는 후보에 안 떠서 목록에서 골라야 하는 것 → 검색어 보강 후보")
    section("의사가 물었는데 앱에 없는 질문", s["top_doctor_questions_missing"], "추가 질문 후보")
    out.extend(["", "## 최근 실패 사례", ""])
    for f in s["recent_fails"] or []:
        out.append(f"- 세션 {f['session_id']}: {' / '.join(f['reasons'])} — {f['note']}")
        out.append(f"  - 차트 S: {f['chart_s']!r}")
        out.append(f"  - 앱 요약: {f['app_summary']!r}")
    if not s["recent_fails"]:
        out.append("- 없음")
    return "\n".join(out) + "\n"
