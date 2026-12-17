"""Humidity interpolation check from PUBLIC data (descriptive; the logged H1 is unchanged).

    python scripts/humidity_check_public.py segments_predictions_labels.parquet OUT_DIR

Reads the labelled segments of release v1.0.0 and ERA5 pressure levels from Google's public
ARCO copy, and repeats the B1 count with four ways of reading humidity between levels
(stratum.evaluate.humidity_check). Approximate: the release rounds positions to 0.25 degrees
and times to the hour, and engine efficiency is set to 0.35. About 40 minutes; finished days
are skipped on a second run. The exact version needs the project's own segments:
``stratum humidity-check``.
"""

from __future__ import annotations

import json
import sys
import time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import numpy as np
import pandas as pd
import xarray as xr

from stratum.baselines import physics as ph
from stratum.evaluate import humidity_check as hc
from stratum.io.era5 import ARCO_PATH
from stratum.met.interp import MetGrid, interp_points
from stratum.physics import thermo
from stratum.physics.units import ft_to_pressure

LEVELS = [100, 125, 150, 175, 200, 225, 250, 300, 350, 400, 450]
FIELDS = ["temperature", "specific_humidity"]


def fetch(ds: xr.Dataset, t: np.datetime64) -> xr.Dataset:
    box = {"latitude": slice(40, 4), "longitude": slice(64, 100)}
    for attempt in range(4):
        try:
            out: xr.Dataset = ds[FIELDS].sel(time=[t], level=LEVELS, **box).load()
            return out
        except OSError:
            if attempt == 3:
                raise
            time.sleep(5)
    raise AssertionError("unreachable")


def main(release: Path, out: Path) -> None:
    out.mkdir(parents=True, exist_ok=True)
    table = pd.read_parquet(release)
    table["pressure_pa"] = ft_to_pressure(table["flight_level"].astype(float) * 100)
    table["engine_efficiency"] = 0.35
    ds = xr.open_zarr(ARCO_PATH, chunks=None, storage_options={"token": "anon"})
    for day, s in table.groupby("day"):
        f = out / f"{day}.parquet"
        if f.exists():
            continue
        hours = sorted({int(h) + k for h in s["hour_utc"].unique() for k in (0, 1)})
        times = [np.datetime64(f"{day}T00") + np.timedelta64(h, "h") for h in hours]
        with ThreadPoolExecutor(4) as ex:
            parts = list(ex.map(lambda t: fetch(ds, t), times))
        met = xr.concat(parts, "time").rename(temperature="air_temperature")
        grid = MetGrid.from_dataset(met, ["air_temperature", "specific_humidity"])
        t_s = pd.Timestamp(str(day)).timestamp() + s["hour_utc"].to_numpy(float) * 3600 + 1800
        p = s["pressure_pa"].to_numpy(float)
        temp = interp_points(grid, ["air_temperature"], t_s, s["lat"], s["lon"], p)[0]
        tk = temp["air_temperature"]
        flags = s[["segment", "day", "y"]].rename(columns={"segment": "segment_id"}).copy()
        for m in hc.METHODS:
            rhi = thermo.rhi_from_q(hc.q_at(grid, t_s, s["lat"], s["lon"], p, m), tk, p)
            flags[f"rhi_{m}"] = rhi
            flags[f"B1_{m}"] = ph.b1(s.assign(rhi=rhi, temperature_k=tk))
        flags.to_parquet(f)
        print(day, {m: int(np.nansum(flags[f"B1_{m}"])) for m in hc.METHODS}, flush=True)
    every = pd.concat([pd.read_parquet(x) for x in sorted(out.glob("*.parquet"))])
    (out / "summary.json").write_text(json.dumps(hc.summarise_flags(every, 2000, 0), indent=1))


if __name__ == "__main__":
    main(Path(sys.argv[1]), Path(sys.argv[2]))
