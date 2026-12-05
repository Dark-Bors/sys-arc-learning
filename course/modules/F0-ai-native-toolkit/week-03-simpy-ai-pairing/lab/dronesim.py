"""Discrete-event simulation of a small medical drone network (F0 week 3).

One hub, N drones, M hospitals. Hospitals request deliveries at random
(Poisson arrivals). A free drone flies hub -> hospital, drops the payload,
flies back, and gets a battery swap before it can fly again.

This is the BASELINE for the week-3 project. In S3 you pair with Claude Code
to extend it (priorities, battery limits, more hubs) and write a test for every
function the AI writes.

All demand numbers in the example config are SIMULATED, not real data.
"""
from __future__ import annotations

import math
import random
import statistics
from dataclasses import dataclass, field

import simpy


@dataclass(frozen=True)
class Config:
    distances_km: dict[str, float]          # one-way hub -> hospital, straight line (week 1)
    demand_per_h: dict[str, float]          # mean requests per hour, per hospital
    n_drones: int = 3
    cruise_kmh: float = 80.0                # assumption: small multicopter / VTOL cruise
    load_min: float = 3.0                   # load payload at hub
    drop_min: float = 2.0                   # descend, drop/winch, climb at hospital
    swap_min: float = 4.0                   # battery swap + checks back at hub
    duration_h: float = 24.0 * 7            # simulated time
    warmup_h: float = 24.0                  # discard requests that arrive before this
    seed: int = 42

    def __post_init__(self) -> None:
        if set(self.distances_km) != set(self.demand_per_h):
            raise ValueError("distances and demand must name the same hospitals")
        if self.n_drones < 1 or self.cruise_kmh <= 0:
            raise ValueError("need at least one drone and a positive speed")
        if any(d <= 0 for d in self.distances_km.values()) or any(r < 0 for r in self.demand_per_h.values()):
            raise ValueError("distances must be > 0 and demand >= 0")
        if not 0 <= self.warmup_h < self.duration_h:
            raise ValueError("warm-up must be shorter than the run")


def flight_min(distance_km: float, cruise_kmh: float) -> float:
    """One-way flight time in minutes (no wind, no climb: a lower bound)."""
    return 60.0 * distance_km / cruise_kmh


def mission_min(cfg: Config, hospital: str) -> float:
    """Time a drone is unavailable for one delivery: load, out, drop, back, swap."""
    f = flight_min(cfg.distances_km[hospital], cfg.cruise_kmh)
    return cfg.load_min + f + cfg.drop_min + f + cfg.swap_min


def delivery_lead_min(cfg: Config, hospital: str) -> float:
    """Request-to-drop time if a drone is free at once (no queueing)."""
    return cfg.load_min + flight_min(cfg.distances_km[hospital], cfg.cruise_kmh) + cfg.drop_min


def offered_utilisation(cfg: Config) -> float:
    """rho = sum(lambda_i * E[S_i]) / c. If >= 1 the queue grows without bound."""
    work_min_per_h = sum(cfg.demand_per_h[h] * mission_min(cfg, h) for h in cfg.distances_km)
    return work_min_per_h / (60.0 * cfg.n_drones)


@dataclass
class Record:
    hospital: str
    t_request: float      # minutes since start
    t_assigned: float
    t_delivered: float

    @property
    def wait(self) -> float:
        return self.t_assigned - self.t_request

    @property
    def lead(self) -> float:
        return self.t_delivered - self.t_request


@dataclass
class Result:
    records: list[Record]
    busy_min: float
    horizon_min: float
    n_drones: int
    queue_samples: list[int] = field(default_factory=list)

    @property
    def utilisation(self) -> float:
        return self.busy_min / (self.horizon_min * self.n_drones)

    def summary(self) -> dict:
        leads = sorted(r.lead for r in self.records)
        waits = [r.wait for r in self.records]
        if not leads:
            return {"served": 0}
        p95 = leads[min(len(leads) - 1, math.ceil(0.95 * len(leads)) - 1)]
        return {
            "served": len(leads),
            "mean_wait_min": statistics.fmean(waits),
            "mean_lead_min": statistics.fmean(leads),
            "p95_lead_min": p95,
            "utilisation": self.utilisation,
        }


def _requests(env, cfg, hospital, rng, drones, out, busy):
    rate_per_min = cfg.demand_per_h[hospital] / 60.0
    if rate_per_min == 0:
        return
    while True:
        yield env.timeout(rng.expovariate(rate_per_min))
        env.process(_deliver(env, cfg, hospital, drones, out, busy))


def _deliver(env, cfg, hospital, drones, out, busy):
    t_req = env.now
    with drones.request() as req:
        yield req
        t_asg = env.now
        f = flight_min(cfg.distances_km[hospital], cfg.cruise_kmh)
        yield env.timeout(cfg.load_min + f + cfg.drop_min)
        t_del = env.now
        yield env.timeout(f + cfg.swap_min)
        busy[0] += env.now - t_asg
    if t_req >= cfg.warmup_h * 60:
        out.append(Record(hospital, t_req, t_asg, t_del))


def _sample_queue(env, drones, samples, every_min=5.0):
    while True:
        samples.append(len(drones.queue))
        yield env.timeout(every_min)


def run(cfg: Config, seed: int | None = None) -> Result:
    """One replication. Same seed -> same result."""
    rng = random.Random(cfg.seed if seed is None else seed)
    env = simpy.Environment()
    drones = simpy.Resource(env, capacity=cfg.n_drones)
    out: list[Record] = []
    busy = [0.0]
    samples: list[int] = []
    for h in sorted(cfg.distances_km):  # sorted -> deterministic process order
        env.process(_requests(env, cfg, h, rng, drones, out, busy))
    env.process(_sample_queue(env, drones, samples))
    env.run(until=cfg.duration_h * 60)
    # Busy time counts completed missions only; a mission still running at the end is
    # left out (small bias, shrinks with longer runs).
    return Result(out, busy[0], cfg.duration_h * 60, cfg.n_drones, samples)


def replicate(cfg: Config, n: int = 20) -> dict:
    """n independent replications; mean and 95 % t-interval half-width per metric."""
    if n < 2:
        raise ValueError("need at least 2 replications for an interval")
    runs = [run(cfg, seed=cfg.seed + i).summary() for i in range(n)]
    t = {2: 12.706, 5: 2.776, 10: 2.262, 20: 2.093, 30: 2.045}.get(n, 1.96)  # t(0.975, n-1), approx
    out = {}
    for k in ("mean_wait_min", "mean_lead_min", "p95_lead_min", "utilisation"):
        xs = [r[k] for r in runs]
        out[k] = (statistics.fmean(xs), t * statistics.stdev(xs) / math.sqrt(n))
    return out


def example_config(**overrides) -> Config:
    """3 drones, 5 hospitals. SIMULATED distances and demand - replace with your
    week-1 distance matrix and a demand assumption you can defend."""
    base = dict(
        distances_km={"H1": 4.0, "H2": 7.5, "H3": 11.0, "H4": 15.0, "H5": 18.0},
        demand_per_h={"H1": 0.8, "H2": 0.6, "H3": 0.5, "H4": 0.3, "H5": 0.3},
    )
    base.update(overrides)
    return Config(**base)
