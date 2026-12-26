import http from "node:http";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";

export async function startMl() {
  const calls = [];
  const server = http.createServer((req, res) => {
    calls.push(req.url);
    res.setHeader("Content-Type", "application/json");
    if (req.url === "/infer-profile") return res.end(JSON.stringify({ generated_features: { sleep_hours: 7 } }));
    res.end(JSON.stringify({ health_score: 70, mind_score: 60, productivity_score: 65, finance_score: 80, life_score: 69 }));
  });
  await new Promise((r) => server.listen(0, r));
  return { server, calls, url: `http://127.0.0.1:${server.address().port}` };
}

export async function setup() {
  process.env.NODE_ENV = "test";
  process.env.JWT_SECRET = "test-secret";
  const ml = await startMl();
  process.env.ML_URL = ml.url;
  const mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
  const { default: app } = await import("../src/app.js");
  return {
    app,
    ml,
    async stop() {
      await mongoose.disconnect();
      await mongo.stop();
      ml.server.close();
    },
  };
}
