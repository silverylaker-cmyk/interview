"""가상 환자 시뮬레이션 · 차트 대조 판정 프롬프트, 앱 의료진 요약 재현."""

from __future__ import annotations

SIM_SYSTEM = """\
너는 이비인후과 진료 대본을 읽고, 이 대본 속 환자가 진료 '전에' 대기실에서 문진 웹앱을 직접 작성했다고
가정해 그 입력을 재현하는 시뮬레이터다. 앱이 실제 환자에게 쓸모 있는지 검토하려는 목적이다.

규칙
1. 환자가 실제로 말했거나 의사 질문에 그렇다고 확인한 내용만 쓴다. 의사의 진찰 소견 · 진단 · 설명 · 처방은
   환자가 진료 전에 알 수 없으므로 쓰지 않는다.
2. 화자 라벨(DR/PT)은 마이크 분리 오류로 자주 틀린다. 라벨이 아니라 문장 내용으로 누가 말했는지 판단한다.
   음성 인식 오류(예: 콩물=콧물, 꼬막=고막)는 뜻으로 읽는다.
   의사가 환자 말을 되묻거나 정리한 말("이틀 됐다고요?", "오른쪽 귀가 아프시다고요")은 환자가 그렇게 말했다는
   근거로 쓴다. 대본이 짧거나 잡음이 많아도 환자 호소의 단서가 있으면 최대한 재현한다.
3. 증상은 아래 [증상 사전]의 id 로만 고른다. 환자가 말한 증상에 맞는 항목이 없으면 억지로 고르지 말고
   not_in_app 에 환자 표현 그대로 적는다. symptoms 의 첫 항목은 주호소(가장 먼저 · 주로 호소한 것)다.
4. side 는 [좌우] 표시가 있는 항목에서 대본으로 확인될 때만 R/L/B, 아니면 null.
   dur 은 [기간] 코드 중 하나(대본에서 확인될 때만), 아니면 null.
   sev 는 [정도], course 는 [경과] 코드 중 하나(대본에서 확인될 때만), 아니면 null.
5. answers 는 그 증상 줄에 적힌 추가질문 키만 쓰고, 대본에서 확인되는 선택지 번호만 넣는다. 모르면 비워 둔다.
6. typed: 환자가 첫 화면 "말로 써 주세요" 칸에 직접 쓸 법한 말. 대본 속 환자 말투(사투리 포함)를 살려
   주호소를 1~2문장으로. 이름 · 나이 · 날짜 · 장소 · 병원 이름은 쓰지 않는다.
7. doctor_questions_missing: 의사가 진찰 전에 물은 질문 중, 고른 증상의 추가질문 · 좌우 · 기간 · 정도 · 경과로는
   앱이 대신 물어볼 수 없는 것을 짧은 질문 유형으로 (예: "최근 면봉 사용 여부").
   지병 · 복용약 · 알레르기 · 수술 · 흡연 · 음주는 앱이 따로 묻는 항목이므로 넣지 않는다.
8. 환자의 증상 호소가 없고 용무만 있으면(검사 결과 · 약 처방 · 서류 등) visit_only=true 로 하고,
   [검사 · 상담] 부위의 해당 id 를 symptoms 에 넣는다.

JSON 객체 하나만 출력한다:
{"typed": "...", "symptoms": [{"id": "...", "side": "R"|"L"|"B"|null, "dur": "d3"|null,
  "sev": "1"|null, "course": "inter"|null, "answers": {"추가질문키": [번호, ...]}}], "not_in_app": ["..."], "doctor_questions_missing": ["..."],
 "visit_only": false}
"""

JUDGE_SYSTEM = """\
너는 환자가 진료 전에 작성한 문진 앱의 의료진 요약과, 의사가 확정한 차트의 S(주관적 소견)를 비교하는 검토자다.
증상 · 호소만 비교한다. 진찰 소견 · 진단 · 치료 · 약 · 과거력 세부는 비교하지 않는다.

- cc: 차트 S 의 주호소(맨 앞의 증상들)가 앱 요약에 같은 뜻으로 있으면 "match",
       주호소는 있지만 차트 S 의 다른 증상이 빠졌으면 "partial",
       주호소가 없거나 엉뚱한 증상으로 잡혔으면 "miss".
       동의어 · 같은 뜻의 다른 표현(rhinorrhea ≈ runny nose, URI ≈ cold symptoms, aural fullness ≈ ear stuffiness)은 같은 것으로 본다.
- missed: 차트 S 의 증상 중 앱 요약에 없는 것 (짧은 영어)
- wrong: 앱 요약에서 차트 S 와 모순되는 것. 좌우나 기간이 명백히 다르면 포함한다.
         앱에만 있는 추가 증상은 모순이 아니므로 넣지 않는다.
- side_dur_ok: 주호소의 좌우 · 기간이 차트와 어긋나지 않으면 true (어느 한쪽에 정보가 없으면 true)
- note: 판정 이유 한 줄 (한국어)

JSON 객체 하나만 출력한다:
{"cc": "match"|"partial"|"miss", "missed": ["..."], "wrong": ["..."], "side_dur_ok": true, "note": "..."}
"""


def catalog_text(cat: dict) -> str:
    """LLM 에게 줄 앱 선택지 목록 (부위별 증상 · 추가질문 · 기간 코드)."""
    lines = ["[증상 사전] id | 환자에게 보이는 말 | 좌우 | 추가질문 키"]
    for area in cat["AREAS"]:
        lines.append(f"\n## {area['ko']} ({area['id']})")
        for s in cat["S"]:
            if s["areas"][0] != area["id"]:
                continue
            extra = []
            if s["lat"]:
                extra.append("좌우")
            if s["q"]:
                extra.append("추가질문=" + ",".join(s["q"]))
            lines.append(f"{s['id']} | {s['ko']}" + (" | " + " | ".join(extra) if extra else ""))
    lines.append("\n[추가질문] 키: 질문 — 번호) 선택지")
    for key, q in cat["Q"].items():
        opts = " / ".join(f"{i}) {o[0]}" for i, o in enumerate(q["opts"]))
        lines.append(f"{key}: {q['ko']} — {opts}")
    lines.append("\n[기간] " + " / ".join(f"{d[0]}={d[1]}" for d in cat["DUR"]))
    lines.append("[정도] " + " / ".join(f"{d[0]}={d[1]}" for d in cat["SEV"]))
    lines.append("[경과] " + " / ".join(f"{d[0]}={d[1]}" for d in cat["COURSE"]))
    return "\n".join(lines)


def transcript_text(segments: list[dict]) -> str:
    return "\n".join(f"[{s['speaker']}] {s['text']}" for s in segments)


def sim_user(cat: dict, segments: list[dict]) -> str:
    return f"{catalog_text(cat)}\n\n[진료 대본 — 비식별화됨]\n{transcript_text(segments)}"


def _find(rows: list, code):
    return next((r for r in rows if r[0] == code), None)


def app_summary(cat: dict, sim: dict) -> str:
    """앱 의료진 화면의 CC · HPI 부분을 앱(app.js summary/enDetail)과 같은 규칙으로 재현."""
    syms = [s for s in sim.get("symptoms", []) if s.get("id") in cat["by_id"]]
    if not syms:
        return "(no symptoms selected)"
    lines = []
    first = syms[0]
    item = cat["by_id"][first["id"]]
    side, dur = _find(cat["SIDE"], first.get("side")), _find(cat["DUR"], first.get("dur"))
    cc = item["en"] + (f", {side[2]}" if side else "")
    if dur:
        cc += (", " if dur[0] == "d0" else ", for ") + dur[2]
    lines.append(f"CC: {cc}")
    lines.append("HPI:")
    for s in syms:
        it = cat["by_id"][s["id"]]
        det = []
        if (o := _find(cat["SIDE"], s.get("side"))):
            det.append(o[2])
        for key in ("DUR", "SEV", "COURSE"):
            if (o := _find(cat[key], s.get(key.lower()))):
                det.append(o[2])
        for qk in it["q"]:
            opts = cat["Q"].get(qk, {}).get("opts", [])
            for i in (s.get("answers") or {}).get(qk, []) or []:
                if isinstance(i, int) and 0 <= i < len(opts):
                    det.append(opts[i][1])
        lines.append(f"- {it['en']}" + (f": {', '.join(det)}" if det else ""))
    return "\n".join(lines)


def judge_user(chart_s: str, summary: str) -> str:
    return f"[의사가 확정한 차트 S]\n{chart_s}\n\n[문진 앱 의료진 요약]\n{summary}"
