import api, { attachToken, handleAuthError } from "./client";

beforeEach(() => localStorage.clear());

test("request interceptor adds bearer token", () => {
  localStorage.setItem("token", "abc");
  expect(attachToken({ headers: {} }).headers.Authorization).toBe("Bearer abc");
});

test("401 clears session and redirects to /login", async () => {
  localStorage.setItem("token", "abc");
  localStorage.setItem("user", "{}");
  window.history.pushState({}, "", "/home");
  const assign = jest.fn();
  const orig = window.location;
  delete window.location;
  window.location = { pathname: "/home", assign };
  await expect(
    handleAuthError({ config: { url: "/api/tracker/sleep" }, response: { status: 401 } })
  ).rejects.toBeDefined();
  window.location = orig;
  expect(localStorage.getItem("token")).toBeNull();
  expect(assign).toHaveBeenCalledWith("/login");
});

test("401 from /auth/ endpoints does not redirect", async () => {
  localStorage.setItem("token", "abc");
  await expect(
    handleAuthError({ config: { url: "/api/auth/login" }, response: { status: 401 } })
  ).rejects.toBeDefined();
  expect(localStorage.getItem("token")).toBe("abc");
  expect(api.defaults.baseURL).toMatch(/^http/);
});

test("chat helpers: history pairs and multi-worker reply", async () => {
  const { toHistory, extractReply } = await import("./client");
  expect(
    toHistory([{ sender: "user", text: "hi" }, { sender: "bot", text: "hello" }, { sender: "user", text: "more" }])
  ).toEqual([{ user: "hi", response: "hello" }, { user: "more", response: "" }]);
  expect(extractReply({ response: { workers_output: { a: { nl_response: "one" }, b: { nl_response: "two" } } } })).toBe("one\n\ntwo");
  expect(extractReply({})).toBe("No response received.");
});

test("error messages say what to check", async () => {
  const { errorMessage, chatErrorMessage } = await import("./client");
  expect(errorMessage({})).toMatch(/Cannot reach the server/);
  expect(errorMessage({ response: { status: 400, data: { errors: [{ field: "password", message: "too short" }] } } })).toBe("password: too short");
  expect(errorMessage({ response: { status: 429, data: { message: "Too many attempts, try again later" } } })).toBe("Too many attempts, try again later");
  expect(errorMessage({ response: { status: 503, data: {} } })).toMatch(/ML service/);
  expect(chatErrorMessage({})).toMatch(/Cannot reach the AI service/);
  expect(chatErrorMessage({ response: { status: 401 } })).toMatch(/JWT_SECRET/);
});

test("a 401 from the chat service does not log the user out", async () => {
  const { llm } = await import("./client");
  localStorage.setItem("token", "abc");
  const handlers = llm.interceptors.response.handlers.filter(Boolean);
  expect(handlers).toHaveLength(0); // only the API client clears the session
});
