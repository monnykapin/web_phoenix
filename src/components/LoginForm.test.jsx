import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import LoginForm from "./LoginForm";
import LoginPage from "../pages/LoginPage";

describe("LoginForm", () => {
  it("submits entered credentials", async () => {
    const onLogin = vi.fn().mockResolvedValue();
    render(<LoginForm onLogin={onLogin} />);
    await userEvent.type(screen.getByLabelText("Email"), "a@b.com");
    await userEvent.type(screen.getByLabelText("Password"), "secret");
    await userEvent.click(screen.getByRole("button", { name: "Sign in" }));
    expect(onLogin).toHaveBeenCalledWith("a@b.com", "secret");
  });

  it("shows the error when login fails", async () => {
    const onLogin = vi.fn().mockRejectedValue(new Error("Invalid email or password."));
    render(<LoginForm onLogin={onLogin} />);
    await userEvent.type(screen.getByLabelText("Email"), "a@b.com");
    await userEvent.type(screen.getByLabelText("Password"), "bad");
    await userEvent.click(screen.getByRole("button", { name: "Sign in" }));
    expect(await screen.findByText("Invalid email or password.")).toBeInTheDocument();
  });
});

describe("LoginPage flow", () => {
  const renderApp = () =>
    render(
      <MemoryRouter initialEntries={["/login"]}>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/dashboard" element={<p>dashboard here</p>} />
        </Routes>
      </MemoryRouter>,
    );

  it("stores the session and redirects on success", async () => {
    renderApp();
    await userEvent.type(screen.getByLabelText("Email"), "test@gmail.com");
    await userEvent.type(screen.getByLabelText("Password"), "123456");
    await userEvent.click(screen.getByRole("button", { name: "Sign in" }));
    expect(await screen.findByText("dashboard here")).toBeInTheDocument();
    expect(localStorage.getItem("accessToken")).toBeTruthy();
  });

  it("stays on login with wrong credentials", async () => {
    renderApp();
    await userEvent.type(screen.getByLabelText("Email"), "x@y.com");
    await userEvent.type(screen.getByLabelText("Password"), "nope");
    await userEvent.click(screen.getByRole("button", { name: "Sign in" }));
    expect(await screen.findByText("Invalid email or password.")).toBeInTheDocument();
    expect(localStorage.getItem("accessToken")).toBeNull();
  });

  it("redirects to dashboard when already signed in", () => {
    localStorage.setItem("accessToken", "t");
    renderApp();
    expect(screen.getByText("dashboard here")).toBeInTheDocument();
  });
});
