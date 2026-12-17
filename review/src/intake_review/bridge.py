"""문진 앱 저장소를 Node로 읽는 다리 (scripts/intake_bridge.js 래퍼)."""

from __future__ import annotations

import json
import shutil
import subprocess
from functools import cached_property
from pathlib import Path

from aichart.config import PROJECT_ROOT

BRIDGE_JS = PROJECT_ROOT / "scripts" / "intake_bridge.js"


class IntakeAppError(RuntimeError):
    pass


class IntakeApp:
    def __init__(self, app_path: str | Path):
        self.path = Path(app_path)
        if not (self.path / "data.js").exists() or not (self.path / "matcher.js").exists():
            raise IntakeAppError(f"문진 앱을 찾을 수 없음: {self.path} (data.js · matcher.js 필요)")
        node = shutil.which("node")
        if not node:
            raise IntakeAppError("node 가 설치돼 있지 않음 — 문진 앱 검색기 실행에 필요")
        self._node = node

    def _run(self, cmd: str, stdin: str | None = None) -> object:
        r = subprocess.run(
            [self._node, str(BRIDGE_JS), str(self.path), cmd],
            input=stdin, capture_output=True, text=True, encoding="utf-8", timeout=60,
        )
        if r.returncode != 0:
            raise IntakeAppError(f"intake_bridge {cmd} 실패: {r.stderr.strip()[:300]}")
        return json.loads(r.stdout)

    @cached_property
    def catalog(self) -> dict:
        cat = self._run("catalog")
        cat["by_id"] = {s["id"]: s for s in cat["S"]}
        return cat

    def match(self, texts: list[str]) -> list[list[dict]]:
        """각 문장을 앱 첫 화면 '직접 쓰기'에 넣었을 때 화면에 뜨는 후보 (최대 6개)."""
        if not texts:
            return []
        return self._run("match", json.dumps(texts, ensure_ascii=False))

    @cached_property
    def version(self) -> str:
        """검토 당시 앱 버전 (git 커밋). git 이 없으면 빈 문자열."""
        try:
            r = subprocess.run(
                ["git", "-C", str(self.path), "rev-parse", "--short", "HEAD"],
                capture_output=True, text=True, timeout=10,
            )
            return r.stdout.strip() if r.returncode == 0 else ""
        except (OSError, subprocess.SubprocessError):
            return ""
