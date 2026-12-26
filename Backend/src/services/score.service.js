import axios from "axios";

/** True when the ML service could not be reached (not running, timed out) rather than rejecting the input. */
export const isMlDown = (err) => !!err?.isAxiosError && !err.response;

export const ML_DOWN_MESSAGE = "The scoring service is not reachable. Start the ML service (README step 2) and try again.";

export const mlUrl = () => process.env.ML_URL || "http://localhost:9000";

export async function computeScoresFromFeatures(features) {
  const res = await axios.post(`${mlUrl()}/predict-scores`, features, { timeout: 10000 });
  return res.data;
}

/** Top drivers per score: { health: [{feature, value, typical, impact}], ... } */
export async function explainScoresFromFeatures(features) {
  const res = await axios.post(`${mlUrl()}/explain-scores`, features, { timeout: 15000 });
  return res.data;
}
