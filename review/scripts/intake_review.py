"""문진 웹앱 자동 검토 — 수동 실행 · 지난 진료 일괄 검토 · 리포트.

  uv run python scripts/intake_review.py --session 1717        # 한 건
  uv run python scripts/intake_review.py --last 20             # 아직 검토 안 한 확정 진료 최근 20건
  uv run python scripts/intake_review.py --report [--since 2026-12-01]

리포트는 data/intake_review_report.md 에도 저장한다 (환자 식별 정보 없음, 집계 · 차트 S 요약만).
서버는 settings.yaml intake_review.enabled: true 면 진료를 확정할 때마다 자동으로 검토한다.
"""

from __future__ import annotations

import argparse
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "src"))

from aichart.config import load_settings  # noqa: E402
from aichart.db.database import Database  # noqa: E402
from aichart.intake_review.review import report_markdown, summarize  # noqa: E402
from aichart.intake_review.runner import resolve_provider, run_reviews  # noqa: E402


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--session", type=int, action="append", help="검토할 세션 id (여러 번 가능)")
    ap.add_argument("--last", type=int, help="아직 검토 안 한 확정 진료 최근 N건")
    ap.add_argument("--report", action="store_true", help="누적 리포트 출력")
    ap.add_argument("--since", help="리포트 대상 진료일 하한 (YYYY-MM-DD)")
    ap.add_argument("--provider", help="LLM 공급자 (기본: 관리 화면 SOAP 공급자)")
    args = ap.parse_args()
    if not (args.session or args.last or args.report):
        ap.print_help()
        return 2

    sys.stdout.reconfigure(encoding="utf-8")
    settings = load_settings()
    db = Database(settings.data_dir / "aichart.db")

    ids = list(args.session or [])
    if args.last:
        ids += db.sessions_pending_intake_review(args.last)
    if ids:
        provider = args.provider or resolve_provider(db, settings)
        print(f"검토 {len(ids)}건 · LLM: {provider}")

        def show(r: dict) -> None:
            why = " / ".join(r.get("reasons") or [])
            print(f"  세션 {r['session_id']}: {r['verdict']}" + (f" — {why}" if why else ""), flush=True)

        run_reviews(db, settings, ids, provider=provider, on_result=show)

    if args.report:
        md = report_markdown(summarize(db.list_intake_reviews(args.since)))
        out = settings.data_dir / "intake_review_report.md"
        out.write_text(md, encoding="utf-8")
        print(md)
        print(f"(저장: {out})")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
