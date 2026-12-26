import { Navigate, useNavigate } from "react-router-dom";
import HeroPanel from "../components/HeroPanel";
import LoginForm from "../components/LoginForm";
import {
  hasAccessToken,
  loginRequest,
  saveAuthSession,
} from "../services/auth";

function LoginPage() {
  const navigate = useNavigate();

  if (hasAccessToken()) {
    return <Navigate to="/dashboard" replace />;
  }

  const handleLogin = async (email, password) => {
    const data = await loginRequest(email, password);
    saveAuthSession(data);
    navigate("/dashboard", { replace: true });
  };

  return (
    <main className="grid min-h-svh md:grid-cols-[1.05fr_0.95fr]">
      <HeroPanel />
      <section className="flex items-center justify-center p-4 md:p-10">
        <LoginForm onLogin={handleLogin} />
      </section>
    </main>
  );
}

export default LoginPage;
