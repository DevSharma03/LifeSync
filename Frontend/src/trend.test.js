import { toPolyline } from "./components/TrendCard";

test("toPolyline needs 2+ numeric points", () => {
  expect(toPolyline([], "life_score")).toBe("");
  expect(toPolyline([{ life_score: 50 }], "life_score")).toBe("");
});

test("toPolyline scales 0-100 into the box and clamps", () => {
  const out = toPolyline([{ life_score: 0 }, { life_score: 100 }, { life_score: 150 }], "life_score");
  expect(out).toBe("0.0,80.0 160.0,0.0 320.0,0.0");
});
