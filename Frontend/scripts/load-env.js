// CRA only reads Frontend/.env. Load the repo-root .env instead (real env vars, e.g. Docker build args, still win).
require("dotenv").config({ path: require("path").resolve(__dirname, "../../.env") });
