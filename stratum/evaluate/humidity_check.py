"""Does H1 depend on how ERA5 humidity is read between pressure levels? (descriptive check)

A contrail researcher advised us that the vertical interpolation of specific humidity matters for
contrail predictions. The logged H1 result used the pre-registered rule (q linear in ln p) and is
**not changed** here. This module recomputes only the humidity of every labelled segment, with four
ways of reading q between ERA5's pressure levels, and repeats the B1 count and the H1 ratio:

========================  =====================================================================
``linear-lnp``            q linear in ln p: the pre-registered rule; must reproduce the logged count
``linear-p``              q linear in p: pycontrails' default
``log-q-log-p``           ln q linear in ln p: pycontrails ``interpolation_q_method="log-q-log-p"``
``cubic-spline``          pycontrails ``interpolation_q_method="cubic-spline"``: q linear in a level
                          coordinate stretched to follow the mean humidity profile
========================  =====================================================================

Temperature keeps the pre-registered interpolation in all four, so any difference is humidity only.
``model_level_sample`` repeats the comparison for a few hours with ERA5 **model-level** data (finer
in height) and reports how long the download took, to plan a full run.
"""

from __future__ import annotations

import time
from collections.abc import Callable
from typing import Any

import numpy as np
import numpy.typing as npt
import pandas as pd

from stratum.baselines import physics as ph
from stratum.evaluate.hypotheses import h1
from stratum.met.interp import MetGrid, _bracket, _time_space, interp_points
from stratum.physics import thermo

Array = npt.NDArray[np.float64]
REFERENCE = "linear-lnp"
METHODS = (REFERENCE, "linear-p", "log-q-log-p", "cubic-spline")


def _level_coordinate(method: str) -> Callable[[Array], Array]:
    """Pressure (Pa) → the coordinate in which the (possibly logged) humidity is read linearly."""
    if method in (REFERENCE, "log-q-log-p"):
        return lambda p: np.asarray(np.log(p), dtype=float)
    if method == "linear-p":
        return lambda p: np.asarray(p, dtype=float)
    if method == "cubic-spline":
        from pycontrails.core.models import _load_spline

        spline = _load_spline()
        return lambda p: np.asarray(spline(p / 100.0), dtype=float)
    raise ValueError(f"unknown method {method!r}; one of {METHODS}")


def q_at(
    grid: MetGrid,
    t_s: npt.ArrayLike,
    lat: npt.ArrayLike,
    lon: npt.ArrayLike,
    p_pa: npt.ArrayLike,
    method: str,
) -> Array:
    """Specific humidity at points: bilinear and linear in time, ``method`` in the vertical."""
    t_s, lat, lon, p = (np.asarray(x, dtype=float) for x in (t_s, lat, lon, p_pa))
    coord = _level_coordinate(method)
    axis = coord(grid.levels_pa)
    x = coord(np.where(p > 0, p, np.nan))
    flip = axis[0] > axis[-1]
    i, w, ok_level = _bracket(-axis if flip else axis, -x if flip else x)
    corners, ok = _time_space(grid, t_s, lat, lon)
    q = grid.fields["specific_humidity"]
    logs = method == "log-q-log-p"
    out = np.zeros_like(t_s)
    for i_t, i_a, i_o, c in corners:
        hi, lo = q[i_t, i, i_a, i_o], q[i_t, i + 1, i_a, i_o]
        if logs:  # ERA5 can hold tiny negative q; those become NaN, as in pycontrails
            with np.errstate(invalid="ignore", divide="ignore"):
                hi, lo = np.log(hi), np.log(lo)
        out += c * ((1 - w) * hi + w * lo)
    if logs:
        out = np.exp(out)
    return np.asarray(np.where(ok & ok_level, out, np.nan), dtype=float)


def epoch_s(t: pd.Series) -> Array:
    return np.asarray(t.dt.as_unit("s").astype("int64"), dtype=float)


def day_flags(seg: pd.DataFrame, grid: MetGrid) -> pd.DataFrame:
    """RHi and the B1 flag of each segment under every method (``seg``: one day's table rows)."""
    t_s = epoch_s(seg["time_mid"])
    lat, lon, p, temp = (
        seg[c].to_numpy(float) for c in ("lat_mid", "lon_mid", "pressure_pa", "temperature_k")
    )
    out = seg[["segment_id", "day", "y"]].copy()
    for m in METHODS:
        rhi = thermo.rhi_from_q(q_at(grid, t_s, lat, lon, p, m), temp, p)
        out[f"rhi_{m}"] = rhi
        out[f"B1_{m}"] = ph.b1(seg.assign(rhi=rhi))
    return out


def summarise_flags(flags: pd.DataFrame, n_resamples: int, seed: int) -> dict[str, Any]:
    """Per method: B1 count, H1 ratio with its day-bootstrap interval, change from the reference."""
    lab = flags[np.isfinite(flags["y"])]
    ref = lab[f"B1_{REFERENCE}"].to_numpy(float)
    methods: dict[str, Any] = {}
    for m in METHODS:
        r = h1(lab[["day", "y"]].assign(B1=lab[f"B1_{m}"]), n_resamples, seed)
        b = lab[f"B1_{m}"].to_numpy(float)
        both = np.isfinite(b) & np.isfinite(ref)
        d = lab[f"rhi_{m}"].to_numpy(float) - lab[f"rhi_{REFERENCE}"].to_numpy(float)
        methods[m] = {
            "predicted_B1": r["predicted_B1"],
            "observed_y1": r["observed_y1"],
            "ratio": r["ratio"],
            "flagged_only_here": int(((b == 1) & (ref == 0) & both).sum()),
            "flagged_only_by_reference": int(((b == 0) & (ref == 1) & both).sum()),
            "rhi_minus_reference": {
                "median": float(np.nanmedian(d)),
                "p05": float(np.nanpercentile(d, 5)),
                "p95": float(np.nanpercentile(d, 95)),
            },
            "hits": int(((b == 1) & (lab["y"].to_numpy(float) == 1)).sum()),
        }
    return {
        "kind": "descriptive; the logged H1 result is unchanged",
        "labelled_segments": len(lab),
        "reference": REFERENCE,
        "methods": methods,
    }


def model_level_sample(
    seg: pd.DataFrame, start: pd.Timestamp, hours: int, pad_deg: float = 1.0
) -> dict[str, Any]:
    """B1 and RHi from ERA5 model levels for ``hours`` hours from ``start`` against ``seg``'s stored
    pressure-level values, and the time one hour of data took to fetch."""
    import fsspec  # type: ignore[import-untyped]
    from pycontrails.datalib.ecmwf import ERA5ARCO

    # the bucket is public: without this, gcsfs first searches for a Google sign-in and can hang
    for protocol in ("gs", "gcs"):
        fsspec.config.conf.setdefault(protocol, {})["token"] = "anon"

    end = start + pd.Timedelta(hours=hours)
    s = seg[(seg["time_mid"] >= start) & (seg["time_mid"] <= end)].reset_index(drop=True)
    if s.empty:
        raise ValueError(f"no segments between {start} and {end}")
    names = ["air_temperature", "specific_humidity"]
    t0 = time.perf_counter()
    era = ERA5ARCO(
        (start.tz_localize(None), end.tz_localize(None)), variables=names, cachestore=None
    )
    ds = era.open_metdataset().data[names]
    box = ds.sel(
        latitude=slice(s["lat_mid"].min() - pad_deg, s["lat_mid"].max() + pad_deg),
        longitude=slice(s["lon_mid"].min() - pad_deg, s["lon_mid"].max() + pad_deg),
    ).load()
    fetch_s = time.perf_counter() - t0
    grid = MetGrid.from_dataset(box, names)
    p = s["pressure_pa"].to_numpy(float)
    v, _ = interp_points(grid, names, epoch_s(s["time_mid"]), s["lat_mid"], s["lon_mid"], p)
    temp = v["air_temperature"]
    rhi = thermo.rhi_from_q(v["specific_humidity"], temp, p)
    ml = ph.b1(s.assign(rhi=rhi, temperature_k=temp))
    pl = ph.b1(s)
    ok = np.isfinite(rhi) & np.isfinite(pl)
    d = (rhi - s["rhi"].to_numpy(float))[ok]
    return {
        "start": str(start),
        "hours": hours,
        "time_steps": len(grid.times_s),
        "levels_hpa": [round(float(x) / 100, 1) for x in grid.levels_pa],
        "fetch_s": round(fetch_s, 1),
        "fetch_s_per_time_step": round(fetch_s / len(grid.times_s), 1),
        "hours_for_12_days": round(fetch_s / len(grid.times_s) * 25 * 12 / 3600, 1),
        "segments": int(ok.sum()),
        "B1_pressure_levels": int(pl[ok].sum()),
        "B1_model_levels": int(ml[ok].sum()),
        "rhi_minus_pressure_levels": {
            "median": float(np.median(d)),
            "p05": float(np.percentile(d, 5)),
            "p95": float(np.percentile(d, 95)),
        },
    }
