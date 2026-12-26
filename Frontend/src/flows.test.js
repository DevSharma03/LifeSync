import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import Navbar from "./components/Navbar";
import Home from "./pages/Home";
import api from "./api/client";

beforeEach(() => localStorage.clear());

test("logout clears the session and goes to /login", () => {
  localStorage.setItem("token", "t");
  localStorage.setItem("user", JSON.stringify({ name: "Ada" }));
  render(
    <MemoryRouter initialEntries={["/home"]}>
      <Routes>
        <Route path="/home" element={<Navbar active="dashboard" />} />
        <Route path="/login" element={<div>login page</div>} />
      </Routes>
    </MemoryRouter>
  );
  expect(screen.getByText("Ada")).toBeInTheDocument(); // real name, not a placeholder
  fireEvent.click(screen.getByText("Logout"));
  expect(screen.getByText("login page")).toBeInTheDocument();
  expect(localStorage.getItem("token")).toBeNull();
  expect(localStorage.getItem("user")).toBeNull();
});

test("home sends a user without a profile to the questionnaire", async () => {
  const get = jest.spyOn(api, "get").mockResolvedValue({ data: { scores: null } });
  render(
    <MemoryRouter initialEntries={["/home"]}>
      <Routes>
        <Route path="/home" element={<Home />} />
        <Route path="/questions" element={<div>questionnaire page</div>} />
      </Routes>
    </MemoryRouter>
  );
  await waitFor(() => expect(screen.getByText("questionnaire page")).toBeInTheDocument());
  get.mockRestore();
});
