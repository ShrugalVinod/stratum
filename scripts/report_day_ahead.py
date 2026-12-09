"""Day-ahead re-score of the report card (descriptive, added 9 Dec 2026 after an outside review).

What: the daily report card scores day D against the outlook built from that day's own 00 UTC
ECMWF run. That build is usually published between about 09 and 22 UTC on day D, after many of
the day's satellite images were taken. This script scores the same detected contrail lines
against the *day-ahead* forecast instead: the build from the previous day's run (D-1), kept only
if it was issued before day D began (00:00 UTC), so the forecast provably existed before any of
the day's images. Same matching rule as the report card (a line counts if it lies in forecast air
within one 0.25° cell in its hour; `stratum.export.report_card.dilate`).

Chance level: the report card's chance uses the satellite's checkable-sky mask, which the report
branch does not store. Here, for BOTH forecasts, we use the share of the whole study grid that is
(tolerance-grown) forecast air in each line's hour. This is an approximation, labelled as such,
and it is the same for both columns, so the two can be compared fairly.

Inputs: two local clones of the repository's data branches,
    git clone --single-branch --branch outlook-data <repo> <outlook_dir>
    git clone --depth 1 --branch report-data <repo> <report_dir>
Run:  uv run python scripts/report_day_ahead.py <outlook_dir> <report_dir> <out.json>
(the daily `report` Action runs it and publishes report-data/day_ahead.json; incremental)
"""

from __future__ import annotations

import json
import subprocess
import sys
import tempfile
import time
from datetime import date, timedelta
from pathlib import Path

import numpy as np

from stratum.export.grids import decode_sprite
from stratum.export.report_card import FLS, Grid, dilate, forecast_mask


def git(repo: Path, *args: str) -> bytes:
    """Run git; a partial clone fetches blobs on demand, so retry a failed fetch a few times."""
    for attempt in range(4):
        r = subprocess.run(["git", "-C", str(repo), *args], capture_output=True)
        if r.returncode == 0:
            return r.stdout
        time.sleep(2 + 3 * attempt)
    raise RuntimeError(f"git {' '.join(args)} failed: {r.stderr.decode()[:300]}")


def builds(repo: Path, ref: str = "outlook-data") -> list[tuple[str, dict]]:
    """Every outlook build kept on the branch: (commit, outlook.json), oldest first."""
    out = []
    for c in git(repo, "log", "--format=%H", ref).decode().split()[::-1]:
        try:
            out.append((c, json.loads(git(repo, "show", f"{c}:outlook.json"))))
        except subprocess.CalledProcessError:
            continue
    return out


def mask_for(repo: Path, commit: str, day: str) -> tuple[np.ndarray, Grid]:
    man = json.loads(git(repo, "show", f"{commit}:manifest.json"))
    pattern = next(layer["file"] for layer in man["layers"] if layer["id"] == "B1")
    b1 = {}
    with tempfile.TemporaryDirectory() as tmp:
        for fl in FLS:
            rel = f"days/{day}/" + pattern.replace("{fl}", f"{fl:03d}")
            p = Path(tmp) / f"{fl}.png"
            p.write_bytes(git(repo, "show", f"{commit}:{rel}"))
            b1[fl] = decode_sprite(p)
    return dilate(forecast_mask(b1)), Grid.from_manifest(man)


def score(near: np.ndarray, grid: Grid, lines: list[dict]) -> tuple[int, float | None]:
    hits, shares = 0, []
    for x in lines:
        r, c, ok = grid.cell(x["lat"], x["lon"])
        if ok.any() and near[x["h"], r[ok], c[ok]].any():
            hits += 1
        shares.append(float(near[x["h"]].mean()))
    return hits, (float(np.mean(shares)) if shares else None)


def main(outlook_dir: str, report_dir: str, out_path: str) -> None:
    repo, rep = Path(outlook_dir), Path(report_dir)
    kept = builds(repo)
    index = json.loads((rep / "index.json").read_text())
    # incremental: a day already scored (same number of lines) is kept as it is
    done = {}
    if Path(out_path).exists():
        done = {r["date"]: r for r in json.loads(Path(out_path).read_text()).get("rows", [])}
    rows = []
    for d in sorted(x["date"] for x in index["days"]):
        card = json.loads((rep / "days" / f"{d}.json").read_text())
        lines = card.get("lines", [])
        if d in done and done[d].get("lines") == len(lines) and "ahead_hits" in done[d]:
            rows.append(done[d])
            continue
        prev = (date.fromisoformat(d) - timedelta(days=1)).isoformat()
        start = f"{d}T00:00Z"
        ahead = [
            (c, i)
            for c, i in kept
            if i["run"][:10] == prev and d in i["days"] and i.get("issued", "9") < start
        ]
        same = [(c, i) for c, i in kept if i["run"][:10] == d and d in i["days"]]
        row: dict = {
            "date": d,
            "lines": len(lines),
            "same_day_run": card.get("forecast_run"),
            "same_day_hits_logged": card.get("contrails_in_forecast_air"),
        }
        if same:
            near, grid = mask_for(repo, same[0][0], d)
            h, ch = score(near, grid, lines)
            row.update(
                same_day_issued=same[0][1].get("issued"), same_day_hits=h, same_day_chance_grid=ch
            )
        if ahead:
            near, grid = mask_for(repo, ahead[0][0], d)
            h, ch = score(near, grid, lines)
            info = ahead[0][1]
            row.update(
                ahead_run=info["run"],
                ahead_issued=info.get("issued"),
                ahead_hits=h,
                ahead_chance_grid=ch,
            )
        rows.append(row)
        print(d, {k: row.get(k) for k in ("lines", "same_day_hits", "ahead_hits", "ahead_issued")})

    def pooled(prefix: str) -> dict:
        use = [r for r in rows if f"{prefix}_hits" in r and r["lines"]]
        n = sum(r["lines"] for r in use)
        hits = sum(r[f"{prefix}_hits"] for r in use)
        chance = sum(r[f"{prefix}_chance_grid"] * r["lines"] for r in use) / n if n else None
        rate = hits / n if n else None
        lift = (rate / chance) if rate and chance else None
        return {
            "days": len(use),
            "lines": n,
            "hits": hits,
            "hit_rate": rate,
            "chance_grid": chance,
            "lift_grid": lift,
        }

    both = [r for r in rows if "ahead_hits" in r and "same_day_hits" in r]
    out = {
        "made": "scripts/report_day_ahead.py (descriptive)",
        "note": "chance_grid = share of the whole study grid in tolerance-grown forecast air at "
        "each line's hour (an approximation; the report card's own chance uses the checkable sky)",
        "same_day": pooled("same_day"),
        "day_ahead": pooled("ahead"),
        "days_with_both": len(both),
        "rows": rows,
    }
    # the exact day-ahead score (same checkable sky as the report card), written daily since
    # 9 Dec 2026 by the report Action to <report_dir>/ahead/; one file keeps the page to one request
    exact = rep / "ahead" / "index.json"
    if exact.exists():
        ix = json.loads(exact.read_text())
        out["exact"] = {**ix["totals"], "since": min(d["date"] for d in ix["days"])}
    Path(out_path).parent.mkdir(parents=True, exist_ok=True)
    Path(out_path).write_text(json.dumps(out, indent=1) + "\n")
    print(json.dumps({k: out[k] for k in ("same_day", "day_ahead", "days_with_both")}, indent=1))


if __name__ == "__main__":
    main(*sys.argv[1:4])
