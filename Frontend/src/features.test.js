import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import api from "./api/client";
import BillsManager from "./components/BillsManager";
import ScoreDetailsModal from "./components/ScoreDetailsModal";
import TrendCard from "./components/TrendCard";
import Landing from "./pages/Landing";
import Privacy from "./pages/Privacy";

beforeEach(() => localStorage.clear());
afterEach(() => jest.restoreAllMocks());

test("bills: every bill is listed, overdue unpaid is flagged, paid can be toggled back", () => {
  jest.useFakeTimers().setSystemTime(new Date(2026, 11, 21)); // 21 Dec
  const setBills = jest.fn();
  render(
    <BillsManager
      bills={[
        { id: 1, name: "Rent", amount: 100, dueDay: 5, paid: false },
        { id: 2, name: "Phone", amount: 50, dueDay: 25, paid: false },
        { id: 3, name: "Net", amount: 20, dueDay: 2, paid: true },
      ]}
      setBills={setBills}
    />
  );
  expect(screen.getByText("Rent")).toBeInTheDocument();
  expect(screen.getByText(/Overdue \(was due on day 5\)/)).toBeInTheDocument();
  expect(screen.getByText("Due in 4 day(s)")).toBeInTheDocument();
  expect(screen.getByText("Paid")).toBeInTheDocument();
  fireEvent.click(screen.getByText("Mark unpaid"));
  expect(setBills).toHaveBeenCalled();
  jest.useRealTimers();
});

test("score modal shows the model's drivers and a status that matches the score", async () => {
  jest.spyOn(api, "get").mockResolvedValue({
    data: { drivers: { health: [{ feature: "sleep_hours", value: 5, typical: 7.1, impact: -2.34 }] } },
  });
  render(<ScoreDetailsModal type="Health" score={30} onClose={() => {}} />);
  await waitFor(() => expect(screen.getByText(/Sleep hours/)).toBeInTheDocument());
  expect(screen.getByText(/costs about 2.3 points/)).toBeInTheDocument();
  expect(screen.getByText("Needs Improvement")).toBeInTheDocument();
});

test("score modal degrades gracefully when the explanation fails", async () => {
  jest.spyOn(api, "get").mockRejectedValue(new Error("down"));
  render(<ScoreDetailsModal type="Finance" score={60} onClose={() => {}} />);
  await waitFor(() => expect(screen.getByText(/Could not load the explanation/)).toBeInTheDocument());
});

test("trend card shows the streak", async () => {
  jest.spyOn(api, "get").mockResolvedValue({ data: { points: [], delta: null, streak: 4 } });
  render(<TrendCard refreshKey={1} />);
  await waitFor(() => expect(screen.getByText(/4-day streak/)).toBeInTheDocument());
});

test("landing demo button creates a demo session and goes to /home", async () => {
  jest.spyOn(api, "post").mockResolvedValue({ data: { token: "demo-token", user: { name: "Demo User" } } });
  render(
    <MemoryRouter>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/home" element={<div>home page</div>} />
      </Routes>
    </MemoryRouter>
  );
  fireEvent.click(screen.getByText("Try the demo"));
  await waitFor(() => expect(screen.getByText("home page")).toBeInTheDocument());
  expect(api.post).toHaveBeenCalledWith("/api/auth/demo");
  expect(localStorage.getItem("token")).toBe("demo-token");
});

test("privacy page explains data use and the user's controls", () => {
  render(
    <MemoryRouter>
      <Privacy />
    </MemoryRouter>
  );
  expect(screen.getByText(/synthetic/i)).toBeInTheDocument();
  expect(screen.getByText(/Delete my account/)).toBeInTheDocument();
});
