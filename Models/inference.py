import hashlib
import json

import numpy as np
import pandas as pd

# --------------------------------------------------
# FEATURE MAP (USED BY MODELS)
# --------------------------------------------------
FEATURE_MAP = {
    "health": [
        "sleep_hours", "sleep_time_variance", "exercise_days_per_week",
        "diet_ratio", "water_intake_liters", "steps_count",
        "distance_walked_km", "calories_burned",
        "sedentary_hours", "illness_days_monthly"
    ],
    "mind": [
        "depression_score", "anxiety_score", "stress_score",
        "childhood_trauma_score", "mood_stability_score",
        "meditation_days_per_week", "meditation_completion_ratio",
        "breathing_days_per_week", "breathing_completion_ratio",
        "distraction_ratio", "screen_time_non_work_hours",
        "family_support_ratio", "friends_support_ratio"
    ],
    "productivity": [
        "tasks_assigned", "tasks_completed", "task_completion_ratio",
        "planned_task_hours", "actual_task_hours", "time_efficiency_ratio",
        "priority_task_completion_ratio", "focus_level",
        "productivity_gap", "daily_energy_level"
    ],
    "finance": [
        "budget_limit", "total_expense", "budget_adherence_ratio",
        "expense_exceeding_ratio", "expense_tracking_score",
        "savings_ratio", "emergency_fund_score", "debt_pressure_score"
    ]
}


# --------------------------------------------------
# FEATURE CONSTRAINTS (SEMANTIC FIREWALL)
# --------------------------------------------------
FEATURE_CONSTRAINTS = {
    # Integers
    "exercise_days_per_week": ("int", 0, 7),
    "meditation_days_per_week": ("int", 0, 7),
    "breathing_days_per_week": ("int", 0, 7),
    "tasks_assigned": ("int", 0, 200),
    "tasks_completed": ("int", 0, 200),
    "steps_count": ("int", 0, 50000),
    "illness_days_monthly": ("int", 0, 31),

    # Time (hours/day)
    "sleep_hours": ("float", 0, 24),
    "sedentary_hours": ("float", 0, 24),
    "planned_task_hours": ("float", 0, 24),
    "actual_task_hours": ("float", 0, 24),
    "screen_time_non_work_hours": ("float", 0, 24),

    # Physical
    "water_intake_liters": ("float", 0, 10),
    "distance_walked_km": ("float", 0, 100),
    "calories_burned": ("float", 0, 10000),

    # Percent / Scores (0–100)
    "diet_ratio": ("percent", 0, 100),
    "task_completion_ratio": ("percent", 0, 100),
    "time_efficiency_ratio": ("percent", 0, 100),
    "priority_task_completion_ratio": ("percent", 0, 100),
    "budget_adherence_ratio": ("percent", 0, 100),
    "expense_exceeding_ratio": ("percent", 0, 100),
    "family_support_ratio": ("percent", 0, 100),
    "friends_support_ratio": ("percent", 0, 100),

    "stress_score": ("percent", 0, 100),
    "anxiety_score": ("percent", 0, 100),
    "depression_score": ("percent", 0, 100),
    "mood_stability_score": ("percent", 0, 100),
    "childhood_trauma_score": ("percent", 0, 100),
    "focus_level": ("percent", 0, 100),
    "productivity_gap": ("percent", 0, 100),
    "daily_energy_level": ("percent", 0, 100),
}


# --------------------------------------------------
# CONSTRAINT ENFORCEMENT
# --------------------------------------------------
def enforce_constraints(profile: dict) -> dict:
    clean = {}

    for k, v in profile.items():
        if k in FEATURE_CONSTRAINTS:
            kind, lo, hi = FEATURE_CONSTRAINTS[k]
            v = max(lo, min(v, hi))

            if kind == "int":
                v = int(round(v))
            else:
                v = round(float(v), 1)

        clean[k] = v

    return clean


# --------------------------------------------------
# CLUSTER UTILS
# --------------------------------------------------
def normalized_entropy(probs):
    probs = np.clip(probs, 1e-9, 1)
    return -np.sum(probs * np.log(probs)) / np.log(len(probs))


def stable_seed(user_15: dict) -> int:
    """Same answers -> same seed, independent of key order."""
    blob = json.dumps(sorted(user_15.items()), separators=(",", ":"))
    return int.from_bytes(hashlib.sha256(blob.encode()).digest()[:8], "big")


def generate_full_profile(user_15, probs, cluster_profiles, feature_influence, seed=None):
    rng = np.random.default_rng(stable_seed(user_15) if seed is None else seed)
    cid = rng.choice(len(probs), p=probs)
    stats = cluster_profiles[cid]

    entropy = normalized_entropy(probs)
    confidence = 1 - entropy

    profile = {}

    for f in stats["mean"]:
        base = stats["mean"].get(f, 0)
        std = stats["std"].get(f, 1)

        noise = rng.normal(0, std * (0.15 + 0.35 * confidence))

        influence = 0
        for src, targets in feature_influence.items():
            if f in targets:
                influence += confidence * targets[f] * (user_15.get(src, 50) - 50)

        value = base + influence + noise
        value = max(stats["p05"].get(f, value),
                    min(value, stats["p95"].get(f, value)))

        profile[f] = value

    profile = enforce_constraints(profile)

    return profile, {
        "cluster_id": int(cid),
        "entropy": float(entropy),
        "confidence": float(confidence)
    }


# --------------------------------------------------
# INFERENCE ENDPOINT LOGIC
# --------------------------------------------------
def infer_profile(user_json, artifacts, seed=None):
    probs = artifacts["cluster_model"].predict_proba(
        pd.DataFrame([user_json])
    )[0]

    profile, meta = generate_full_profile(
        user_json,
        probs,
        artifacts["cluster_profiles"],
        artifacts["feature_influence"],
        seed=seed,
    )

    return {
        "cluster_probabilities": probs.tolist(),
        "confidence": meta,
        "generated_features": profile
    }


SCORE_KEYS = ["health", "mind", "productivity", "finance", "life"]


def predict_scores_df(df, artifacts):
    """Cascaded prediction for every row of df (raw feature values). Returns a DataFrame of 5 score columns."""
    scaler_features = list(artifacts["scaler"].feature_names_in_)
    df = df.reindex(columns=scaler_features).copy()
    df[scaler_features] = artifacts["scaler"].transform(df[scaler_features])

    # ---- Cascaded predictions ----
    df["health_pred"] = artifacts["health_model"].predict(df[FEATURE_MAP["health"]])
    df["mind_pred"] = artifacts["mind_model"].predict(df[FEATURE_MAP["mind"] + ["health_pred"]])
    df["productivity_pred"] = artifacts["productivity_model"].predict(
        df[FEATURE_MAP["productivity"] + ["health_pred", "mind_pred"]]
    )
    df["finance_pred"] = artifacts["finance_model"].predict(
        df[FEATURE_MAP["finance"] + ["productivity_pred", "stress_score"]]
    )
    df["life_pred"] = artifacts["life_model"].predict(
        df[["health_pred", "mind_pred", "productivity_pred", "finance_pred"]]
    )
    return df[[f"{k}_pred" for k in SCORE_KEYS]].rename(columns=lambda c: c[:-5])


def predict_scores(full_profile, artifacts):
    row = predict_scores_df(pd.DataFrame([full_profile]), artifacts).iloc[0]
    return {f"{k}_score": round(float(row[k]), 2) for k in SCORE_KEYS}


def typical_profile(artifacts):
    """Population reference: mean of the cluster means, per feature."""
    profiles = artifacts["cluster_profiles"].values()
    feats = next(iter(profiles))["mean"].keys()
    return {f: float(np.mean([c["mean"][f] for c in profiles])) for f in feats}


def explain_scores(full_profile, artifacts, top=3):
    """Why each score is what it is.

    Swap one feature at a time to the population-typical value and re-score the whole cascade.
    impact = actual score - score with the typical value, so positive = this feature lifts the score
    versus a typical person. shortcut: one-at-a-time swaps ignore feature interactions; fine for a "top drivers" hint.
    """
    typical = typical_profile(artifacts)
    owner = {f: d for d, fs in FEATURE_MAP.items() for f in fs}
    feats = [f for f in full_profile if f in typical]
    rows = [dict(full_profile)]
    for f in feats:
        r = dict(full_profile)
        r[f] = typical[f]
        rows.append(r)
    res = predict_scores_df(pd.DataFrame(rows), artifacts)
    base = res.iloc[0]
    items = {f: {"feature": f, "domain": owner.get(f), "value": full_profile[f], "typical": round(typical[f], 1),
                 **{k: float(base[k] - res.iloc[i + 1][k]) for k in SCORE_KEYS}}
             for i, f in enumerate(feats)}
    out = {}
    for d in SCORE_KEYS:
        pool = [v for v in items.values() if d == "life" or v["domain"] == d]
        pool = sorted(pool, key=lambda v: abs(v[d]), reverse=True)[:top]
        out[d] = [{"feature": v["feature"], "value": v["value"], "typical": v["typical"], "impact": round(v[d], 2)} for v in pool]
    return out

