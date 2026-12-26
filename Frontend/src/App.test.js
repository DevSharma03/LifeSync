import { render, screen } from "@testing-library/react";
import App from "./App";

beforeEach(() => localStorage.clear());

test("renders Landing at /", () => {
  window.history.pushState({}, "", "/");
  render(<App />);
  expect(screen.getAllByText(/lifesync/i).length).toBeGreaterThan(0);
});

test("protected route redirects to login without token", () => {
  window.history.pushState({}, "", "/home");
  render(<App />);
  expect(window.location.pathname).toBe("/login");
  expect(screen.getByText(/welcome back/i)).toBeInTheDocument();
});
