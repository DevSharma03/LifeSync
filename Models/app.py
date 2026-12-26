from fastapi import FastAPI
from schemas import (
    UserColdStart,
    FullProfileInput,
    InferProfileResponse,
    PredictionScores
)
from loader import load_artifacts
from inference import infer_profile, predict_scores, explain_scores

app = FastAPI(
    title="LifeSync Inference API",
    version="2.0"
)

artifacts = load_artifacts()


@app.get("/health")
def health():
    return {"status": "ok"}


@app.post("/infer-profile", response_model=InferProfileResponse)
def infer_user_profile(user: UserColdStart):
    data = user.model_dump()
    seed = data.pop("seed")  # not a model feature
    return infer_profile(data, artifacts, seed=seed)


@app.post("/predict-scores", response_model=PredictionScores)
def predict_user_scores(profile: FullProfileInput):
    return predict_scores(profile.model_dump(), artifacts)


@app.post("/explain-scores")
def explain_user_scores(profile: FullProfileInput):
    return explain_scores(profile.model_dump(), artifacts)

# to Run py -m uvicorn app:app --host 0.0.0.0 --port 9000 --reload 