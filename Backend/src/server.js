import "./env.js"; // must be first: later imports read process.env at load time
const missing = ["MONGO_URI", "JWT_SECRET"].filter((k) => !process.env[k]);
if (missing.length) {
  console.error(`❌ Missing ${missing.join(", ")}. Copy .env.example to .env (repo root) and fill it in.`);
  process.exit(1);
}

import connectDB from "./config/db.js";
import app from "./app.js";

await connectDB();

const PORT = process.env.API_PORT || process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
