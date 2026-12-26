# LifeSync Models service

FastAPI inference service: cold-start profile inference (GMM clusters) and cascaded health/mind/productivity/finance/life score prediction (LightGBM/sklearn).

## Run
```
pip install -r requirements.txt
python -m uvicorn app:app --host 0.0.0.0 --port 9000
```
Docker: `docker build -t lifesync-models .` (honours `$PORT`, default 9000).

## Endpoints
- `GET /health` -> `{"status":"ok"}`
- `POST /infer-profile` - 15 latent answers (0-100 floats) + optional `seed` -> cluster probabilities, confidence, generated features.
- `POST /predict-scores` - full observable profile -> health/mind/productivity/finance/life scores.

## Determinism
Profile generation is sampled, but the RNG is local: identical answers (any key order) give identical output. Pass `seed` to pick a different, reproducible sample.

## Versions and data
`requirements.txt` is pinned; the pickles were saved with scikit-learn 1.6.1 and load without warnings on these versions. Models are trained on **synthetic** data (`Training_Pipeline/`), so scores are illustrative, not clinically or financially validated.

## Tests
`pip install -r requirements-dev.txt && python -m pytest tests`
