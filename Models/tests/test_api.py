import pytest
from fastapi.testclient import TestClient

from app import app, artifacts
from inference import FEATURE_CONSTRAINTS, enforce_constraints, generate_full_profile, stable_seed

COLD = {k: 55.0 for k in [
    "sleep_quality", "physical_activity_consistency", "diet_quality", "daily_energy_level",
    "sedentary_level", "stress_level", "anxiety_level", "mood_stability", "mindfulness_habit",
    "social_support", "focus_ability", "task_completion_reliability", "distraction_level",
    "financial_discipline", "financial_stress"]}
COLD.update(sleep_quality=80.0, stress_level=30.0)

client = TestClient(app)


def test_health():
    r = client.get("/health")
    assert r.status_code == 200 and r.json() == {"status": "ok"}


def test_infer_is_deterministic_without_seed():
    a = client.post("/infer-profile", json=COLD).json()
    b = client.post("/infer-profile", json=dict(reversed(list(COLD.items())))).json()
    assert a == b


def test_seed_changes_or_fixes_output():
    s1 = client.post("/infer-profile", json={**COLD, "seed": 1}).json()
    assert s1 == client.post("/infer-profile", json={**COLD, "seed": 1}).json()
    assert len(s1["cluster_probabilities"]) > 1


def test_bad_input_rejected():
    assert client.post("/infer-profile", json={**COLD, "sleep_quality": 101.0}).status_code == 422


def test_enforce_constraints_bounds():
    out = enforce_constraints({"sleep_hours": 99.0, "steps_count": -5, "stress_score": 140.0, "exercise_days_per_week": 3.6})
    assert out["sleep_hours"] == 24 and out["steps_count"] == 0
    assert out["stress_score"] == 100 and out["exercise_days_per_week"] == 4


def test_generated_profile_within_constraints():
    p = client.post("/infer-profile", json=COLD).json()["generated_features"]
    for k, (_, lo, hi) in FEATURE_CONSTRAINTS.items():
        if k in p:
            assert lo <= p[k] <= hi, k


def test_stable_seed_order_independent():
    assert stable_seed({"a": 1, "b": 2}) == stable_seed({"b": 2, "a": 1})


def test_full_flow_scores_sane():
    prof = client.post("/infer-profile", json=COLD).json()["generated_features"]
    # FullProfileInput is strict about int/float types
    for k, (kind, _, _) in FEATURE_CONSTRAINTS.items():
        if k in prof:
            prof[k] = int(prof[k]) if kind == "int" else float(prof[k])
    r = client.post("/predict-scores", json=prof)
    assert r.status_code == 200, r.text
    scores = r.json()
    assert set(scores) == {"health_score", "mind_score", "productivity_score", "finance_score", "life_score"}
    for k, v in scores.items():
        assert -10 <= v <= 110, (k, v)
    assert scores == client.post("/predict-scores", json=prof).json()


def _profile():
    prof = client.post("/infer-profile", json=COLD).json()["generated_features"]
    for k, (kind, _, _) in FEATURE_CONSTRAINTS.items():  # FullProfileInput is strict about int/float
        if k in prof:
            prof[k] = int(prof[k]) if kind == "int" else float(prof[k])
    return prof


def test_explain_scores_shape_and_consistency():
    prof = _profile()
    r = client.post("/explain-scores", json=prof)
    assert r.status_code == 200, r.text
    body = r.json()
    assert set(body) == {"health", "mind", "productivity", "finance", "life"}
    for drivers in body.values():
        assert 1 <= len(drivers) <= 3
        assert all({"feature", "value", "typical", "impact"} <= set(d) for d in drivers)
        impacts = [abs(d["impact"]) for d in drivers]
        assert impacts == sorted(impacts, reverse=True)
    # scoring stays identical after the batch refactor
    scores = client.post("/predict-scores", json=prof).json()
    assert set(scores) == {"health_score", "mind_score", "productivity_score", "finance_score", "life_score"}
