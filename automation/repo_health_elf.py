#!/usr/bin/env python3
"""Repo Health Elf for 12 Days of Guildmas (Stop D).

Checks a repository for essential health files (README, LICENSE, .gitignore,
CI workflows), counts files by extension, finds large files, and writes
REPO_HEALTH_REPORT.md.
"""

from __future__ import annotations

import argparse
import datetime as dt
import os
from collections import Counter
from pathlib import Path

SKIP_DIRS = {".git", "node_modules", "__pycache__", ".venv", "dist", "build"}
LARGE_FILE_BYTES = 500_000
HEALTH_FILES = ["README.md", "LICENSE", ".gitignore"]


def scan(root: Path) -> tuple[Counter, list[tuple[str, int]], int]:
    ext_counts: Counter = Counter()
    large: list[tuple[str, int]] = []
    total = 0
    for dirpath, dirnames, filenames in os.walk(root):
        dirnames[:] = [d for d in dirnames if d not in SKIP_DIRS]
        for fname in filenames:
            fpath = Path(dirpath) / fname
            total += 1
            ext_counts[fpath.suffix.lower() or "(none)"] += 1
            try:
                size = fpath.stat().st_size
            except OSError:
                continue
            if size >= LARGE_FILE_BYTES:
                large.append((str(fpath.relative_to(root)), size))
    return ext_counts, sorted(large, key=lambda x: -x[1]), total


def main() -> None:
    parser = argparse.ArgumentParser(description="Guildmas Repo Health Elf")
    parser.add_argument("--repo", default=".", help="Repository root")
    parser.add_argument("--out", default="REPO_HEALTH_REPORT.md", help="Output markdown path")
    args = parser.parse_args()

    root = Path(args.repo).resolve()
    ext_counts, large, total = scan(root)
    now = dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%d %H:%M UTC")
    has_ci = any((root / ".github" / "workflows").glob("*.yml")) if (root / ".github" / "workflows").exists() else False

    checks = [f"- [{'x' if (root / f).exists() else ' '}] `{f}`" for f in HEALTH_FILES]
    checks.append(f"- [{'x' if has_ci else ' '}] CI workflow in `.github/workflows/`")
    score = sum(1 for c in checks if c.startswith("- [x]"))

    lines = [
        "# Guildmas Repo Health Elf Report",
        "",
        f"- **Repository**: `{root.name}`",
        f"- **Generated**: {now}",
        f"- **Total Files**: {total}",
        f"- **Health Score**: {score}/{len(checks)}",
        "",
        "## Health Checklist",
        *checks,
        "",
        "## Files by Extension",
        *[f"- `{ext}`: {n}" for ext, n in ext_counts.most_common(10)],
        "",
        f"## Large Files (>= {LARGE_FILE_BYTES // 1000} KB)",
        *([f"- `{p}` ({s // 1000} KB)" for p, s in large] or ["- None. Light as a snowflake!"]),
        "",
    ]
    report = "\n".join(lines)
    out = Path(args.out)
    if not out.is_absolute():
        out = root / out
    out.write_text(report, encoding="utf-8")
    print(report)


if __name__ == "__main__":
    main()
