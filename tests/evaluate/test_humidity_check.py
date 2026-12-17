"""Humidity interpolation check: the reference equals the pre-registered rule; the others are exact
on the profiles they are built for; the summary counts what changed."""

from __future__ import annotations

import numpy as np
import pandas as pd
import pytest
import xarray as xr

from stratum.evaluate import humidity_check as hc
from stratum.met.interp import MetGrid, interp_points

LEVELS = np.array([150.0, 175.0, 200.0, 225.0, 250.0, 300.0])
T0 = 1767225600.0


def _grid(profile: np.ndarray) -> MetGrid:
    times = pd.date_range("2026-01-01", periods=3, freq="h")
    lat, lon = np.arange(10.0, 11.01, 0.25), np.arange(70.0, 71.01, 0.25)
    q = np.broadcast_to(profile[None, :, None, None], (3, len(LEVELS), len(lat), len(lon)))
    ds = xr.Dataset(
        {"specific_humidity": (("time", "level", "latitude", "longitude"), q.copy())},
        coords={"time": times, "level": LEVELS, "latitude": lat, "longitude": lon},
    )
    return MetGrid.from_dataset(ds)


PTS = (
    T0 + np.array([1800.0, 4000.0, 900.0]),
    np.array([10.1, 10.6, 10.9]),
    np.array([70.2, 70.5, 70.9]),
)
P = np.array([187e2, 238e2, 262e2])


def test_reference_is_the_preregistered_interpolation() -> None:
    g = _grid(np.array([3.0, 8.0, 20.0, 60.0, 120.0, 400.0]) * 1e-6)
    ref, _ = interp_points(g, ["specific_humidity"], *PTS, P)
    np.testing.assert_allclose(
        hc.q_at(g, *PTS, P, "linear-lnp"), ref["specific_humidity"], rtol=1e-12
    )


def test_methods_are_exact_on_their_own_profiles() -> None:
    p = LEVELS * 100
    np.testing.assert_allclose(hc.q_at(_grid(1e-9 * p), *PTS, P, "linear-p"), 1e-9 * P, rtol=1e-12)
    power = 1e-4 * (p / 3e4) ** 7
    got = hc.q_at(_grid(power), *PTS, P, "log-q-log-p")
    np.testing.assert_allclose(got, 1e-4 * (P / 3e4) ** 7, rtol=1e-10)
    # humidity rises steeply with pressure: straight lines between levels read too moist
    assert (hc.q_at(_grid(power), *PTS, P, "linear-p") > got).all()
    for m in hc.METHODS:
        at_levels = hc.q_at(_grid(power), *PTS, p[[1, 3, 4]], m)
        np.testing.assert_allclose(at_levels, power[[1, 3, 4]], rtol=1e-9)


def test_cubic_spline_matches_pycontrails() -> None:
    from pycontrails import GeoVectorDataset, MetDataArray
    from pycontrails.core.models import interpolate_gridded_specific_humidity

    levels = np.array([50.0, 100, 125, 150, 175, 200, 225, 250, 300, 400, 500, 700, 1000])
    q = 1e-5 * (levels / 250.0) ** 5
    times = pd.date_range("2026-01-01", periods=2, freq="h")
    lat, lon = np.arange(10.0, 11.01, 0.25), np.arange(70.0, 71.01, 0.25)
    vals = np.broadcast_to(q[None, None, :, None], (len(lon), len(lat), len(levels), 2)).copy()
    da = xr.DataArray(
        vals, dims=("longitude", "latitude", "level", "time"), name="specific_humidity",
        coords={"longitude": lon, "latitude": lat, "level": levels, "time": times},
    )  # fmt: skip
    g = MetGrid.from_dataset(da.to_dataset())
    t = np.array(["2026-01-01T00:30"] * 3, dtype="datetime64[ns]")
    vec = GeoVectorDataset(longitude=PTS[2], latitude=PTS[1], level=P / 100, time=t)
    for m in ("cubic-spline", "log-q-log-p"):
        theirs = interpolate_gridded_specific_humidity(MetDataArray(da), vec, m, False)
        ours = hc.q_at(g, np.full(3, T0 + 1800), PTS[1], PTS[2], P, m)
        np.testing.assert_allclose(ours, theirs, rtol=1e-5)


def test_outside_is_nan_and_unknown_method_fails() -> None:
    g = _grid(np.linspace(1, 6, 6) * 1e-5)
    out = hc.q_at(
        g,
        [T0, T0, T0 + 99999],
        [10.5, 10.5, 10.5],
        [70.5, 70.5, 70.5],
        [400e2, 200e2, 200e2],
        "linear-p",
    )
    assert np.isnan(out[[0, 2]]).all() and np.isfinite(out[1])
    with pytest.raises(ValueError, match="unknown method"):
        hc.q_at(g, [T0], [10.5], [70.5], [200e2], "nearest")


def test_summary_counts_changes() -> None:
    n = 40
    f = pd.DataFrame(
        {"segment_id": range(n), "day": np.repeat(["2026-01-01", "2026-02-01"], n // 2)}
    )
    f["y"] = np.where(np.arange(n) % 10 == 0, 1.0, 0.0)
    f.loc[3, "y"] = np.nan  # unlabelled: never counted
    for k, m in enumerate(hc.METHODS):
        f[f"rhi_{m}"] = 1.0 - 0.01 * k
        f[f"B1_{m}"] = (np.arange(n) % 4 == 0).astype(float)
    f.loc[4, "B1_cubic-spline"] = 0.0
    f.loc[5, "B1_cubic-spline"] = 1.0
    r = hc.summarise_flags(f, 200, 0)
    ref, cub = r["methods"]["linear-lnp"], r["methods"]["cubic-spline"]
    assert r["labelled_segments"] == n - 1 and ref["predicted_B1"] == 10 and ref["observed_y1"] == 4
    assert ref["flagged_only_here"] == ref["flagged_only_by_reference"] == 0
    assert cub["flagged_only_here"] == cub["flagged_only_by_reference"] == 1
    assert cub["rhi_minus_reference"]["median"] == pytest.approx(-0.03)
