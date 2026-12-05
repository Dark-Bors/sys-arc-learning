import statistics

import pytest

import dronesim as ds


def one_hospital(**kw):
    base = dict(distances_km={"H": 10.0}, demand_per_h={"H": 1.0}, n_drones=1,
                cruise_kmh=60.0, load_min=3, drop_min=2, swap_min=4,
                duration_h=200, warmup_h=10)
    base.update(kw)
    return ds.Config(**base)


# ---- hand-checkable formulas -------------------------------------------------

def test_flight_time_by_hand():
    assert ds.flight_min(10, 60) == 10.0


def test_mission_and_lead_time_by_hand():
    cfg = one_hospital()
    assert ds.mission_min(cfg, "H") == 3 + 10 + 2 + 10 + 4      # 29 min
    assert ds.delivery_lead_min(cfg, "H") == 3 + 10 + 2           # 15 min


def test_offered_utilisation_by_hand():
    # 1 request/h * 29 min / (60 min * 1 drone)
    assert ds.offered_utilisation(one_hospital()) == pytest.approx(29 / 60)


def test_example_config_is_stable():
    # 3 drones must keep up with the example demand, otherwise the example is meaningless
    assert ds.offered_utilisation(ds.example_config()) < 1


# ---- config validation --------------------------------------------------------

@pytest.mark.parametrize("bad", [
    dict(demand_per_h={"X": 1.0}),
    dict(n_drones=0),
    dict(distances_km={"H": 0.0}),
    dict(warmup_h=500),
])
def test_config_rejects_bad_input(bad):
    with pytest.raises(ValueError):
        one_hospital(**bad)


# ---- simulation behaviour -----------------------------------------------------

def test_same_seed_same_result_different_seed_different_result():
    cfg = ds.example_config(duration_h=48, warmup_h=4)
    a, b, c = ds.run(cfg, seed=1).summary(), ds.run(cfg, seed=1).summary(), ds.run(cfg, seed=2).summary()
    assert a == b
    assert a != c


def test_no_queue_means_lead_time_equals_formula():
    # very low demand, many drones -> nobody waits
    cfg = one_hospital(demand_per_h={"H": 0.05}, n_drones=5, duration_h=2000)
    res = ds.run(cfg)
    assert res.records, "expected some deliveries"
    for r in res.records:
        assert r.wait == 0
        assert r.lead == pytest.approx(ds.delivery_lead_min(cfg, "H"))


def test_simulated_utilisation_matches_offered_load():
    cfg = ds.example_config(duration_h=24 * 60, warmup_h=24)
    sim = ds.run(cfg).utilisation
    assert sim == pytest.approx(ds.offered_utilisation(cfg), rel=0.05)


def test_mm1_wait_time_matches_theory():
    """With exponential service this would be M/M/1; ours is M/D/1 (deterministic service).
    Pollaczek-Khinchine for M/D/1: Wq = rho * S / (2 * (1 - rho))."""
    cfg = one_hospital(duration_h=24 * 400, warmup_h=24)
    rho, S = ds.offered_utilisation(cfg), ds.mission_min(cfg, "H")
    wq_theory = rho * S / (2 * (1 - rho))
    waits = [r.wait for r in ds.run(cfg).records]
    assert statistics.fmean(waits) == pytest.approx(wq_theory, rel=0.10)


def test_littles_law_on_the_queue():
    """L = lambda * W for the waiting line: mean queue length = arrival rate * mean wait."""
    cfg = one_hospital(duration_h=24 * 400, warmup_h=0)
    res = ds.run(cfg)
    lam_per_min = len(res.records) / res.horizon_min
    L = statistics.fmean(res.queue_samples)
    W = statistics.fmean(r.wait for r in res.records)
    assert L == pytest.approx(lam_per_min * W, rel=0.10)


def test_more_drones_never_worse_on_average():
    base = ds.replicate(ds.example_config(duration_h=24 * 14, n_drones=2), n=5)
    more = ds.replicate(ds.example_config(duration_h=24 * 14, n_drones=4), n=5)
    assert more["mean_lead_min"][0] < base["mean_lead_min"][0]


def test_replicate_returns_mean_and_halfwidth():
    out = ds.replicate(ds.example_config(duration_h=48, warmup_h=4), n=5)
    m, hw = out["utilisation"]
    assert 0 < m < 1 and hw >= 0
    with pytest.raises(ValueError):
        ds.replicate(ds.example_config(), n=1)
