import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import api from "../api/axios";

export default function Login() {
  const [tab, setTab] = useState("login");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [forgotOpen, setForgotOpen] = useState(false);
  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotLoading, setForgotLoading] = useState(false);
  const [forgotMessage, setForgotMessage] = useState("");
  const [resetPassword, setResetPassword] = useState("");
  const [confirmResetPassword, setConfirmResetPassword] = useState("");
  const [resetLoading, setResetLoading] = useState(false);
  const [resetMessage, setResetMessage] = useState("");

  const { login } = useAuth();
  const navigate = useNavigate();
  const { token } = useParams();

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      let res;
      if (tab === "register") {
        res = await api.post("/api/auth/register", { fullName, email, password });
      } else {
        res = await api.post("/api/auth/login", { email, password });
      }
      login(res.data.token, res.data.user);
      setTimeout(() => {
        navigate("/chat");
      }, 50);
    } catch (err) {
      setError(err.response?.data?.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  function switchTab(t) {
    setTab(t);
    setError("");
    setFullName("");
    setEmail("");
    setPassword("");
    setForgotOpen(false);
    setForgotMessage("");
  }

  async function handleForgotPassword() {
    setForgotMessage("");
    setForgotLoading(true);
    try {
      const res = await api.post("/api/auth/forgot-password", { email: forgotEmail });
      setForgotMessage(res.data.message || "Reset link sent if account exists");
    } catch (err) {
      setForgotMessage(err.response?.data?.message || "Could not send reset email");
    } finally {
      setForgotLoading(false);
    }
  }

  async function handleResetPassword(e) {
    e.preventDefault();
    setResetMessage("");

    if (!resetPassword || !confirmResetPassword) {
      setResetMessage("Please fill both password fields");
      return;
    }

    if (resetPassword !== confirmResetPassword) {
      setResetMessage("Passwords do not match");
      return;
    }

    setResetLoading(true);
    try {
      const res = await api.put(`/api/auth/reset-password/${token}`, {
        newPassword: resetPassword,
        confirmPassword: confirmResetPassword,
      });
      setResetMessage(res.data.message || "Password reset successful");
      setTimeout(() => navigate("/login"), 1200);
    } catch (err) {
      setResetMessage(err.response?.data?.message || "Reset failed");
    } finally {
      setResetLoading(false);
    }
  }

  if (token) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-sm bg-surface border border-border rounded-2xl p-6 shadow-sm">
          <h2 className="text-textPrimary text-2xl font-bold mb-1">Set new password</h2>
          <p className="text-textSecondary text-sm mb-6">
            Enter a new password for your account.
          </p>

          <form onSubmit={handleResetPassword} className="flex flex-col gap-4">
            <input
              type="password"
              value={resetPassword}
              onChange={(e) => setResetPassword(e.target.value)}
              placeholder="New password"
              className="bg-background border border-border text-textPrimary rounded-xl px-4 py-3 w-full outline-none focus:border-accent transition-colors"
            />
            <input
              type="password"
              value={confirmResetPassword}
              onChange={(e) => setConfirmResetPassword(e.target.value)}
              placeholder="Confirm new password"
              className="bg-background border border-border text-textPrimary rounded-xl px-4 py-3 w-full outline-none focus:border-accent transition-colors"
            />

            {resetMessage && (
              <div className="bg-surfaceElevated border border-border text-textPrimary text-sm rounded-xl px-4 py-3">
                {resetMessage}
              </div>
            )}

            <button
              type="submit"
              disabled={resetLoading}
              className="py-3 rounded-xl text-white font-semibold text-sm transition-all duration-200 disabled:opacity-50"
              style={{ background: resetLoading ? "#4B4F6B" : "linear-gradient(135deg, #6C63FF, #8B84FF)" }}
            >
              {resetLoading ? "Updating..." : "Reset Password"}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex">
      {/* Left panel — branding */}
      <div className="hidden lg:flex flex-col justify-center items-start w-1/2 px-16 gap-6"
           style={{ background: "linear-gradient(135deg, #F0F2F5 0%, #ECE5DD 100%)" }}>
        {/* Logo mark */}
        <div className="flex items-center gap-3 mb-2">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center"
               style={{ background: "linear-gradient(135deg, #6C63FF, #8B84FF)" }}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
              <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"
                    fill="white" />
            </svg>
          </div>
          <span className="text-textPrimary text-xl font-bold tracking-tight">ChatApp</span>
        </div>

        <h1 className="text-4xl font-bold text-textPrimary leading-snug">
          Real-time 1-on-1<br />
          <span style={{ color: "#6C63FF" }}>messaging</span>, simplified.
        </h1>
        <p className="text-textSecondary text-base leading-relaxed max-w-sm">
          Connect instantly. Messages delivered in real time — no refresh needed.
        </p>

        {/* Feature pills */}
        <div className="flex flex-col gap-3 mt-2">
          {["End-to-end instant delivery", "Online presence indicators", "Message read receipts"].map((f) => (
            <div key={f} className="flex items-center gap-3">
              <div className="w-2 h-2 rounded-full bg-accent flex-shrink-0" />
              <span className="text-textSecondary text-sm">{f}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Right panel — form */}
      <div className="flex flex-1 items-center justify-center px-6 py-12">
        <div className="w-full max-w-sm">
          {/* Mobile logo */}
          <div className="flex items-center gap-2 mb-8 lg:hidden">
            <div className="w-8 h-8 rounded-lg flex items-center justify-center"
                 style={{ background: "linear-gradient(135deg, #6C63FF, #8B84FF)" }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"
                      fill="white" />
              </svg>
            </div>
            <span className="text-textPrimary font-bold text-lg">ChatApp</span>
          </div>

          <h2 className="text-textPrimary text-2xl font-bold mb-1">
            {tab === "login" ? "Welcome back" : "Create account"}
          </h2>
          <p className="text-textSecondary text-sm mb-7">
            {tab === "login"
              ? "Enter your credentials to continue"
              : "Fill in the details below to get started"}
          </p>

          {/* Tabs */}
          <div className="flex bg-surfaceElevated rounded-xl p-1 mb-6">
            {["login", "register"].map((t) => (
              <button
                key={t}
                onClick={() => switchTab(t)}
                className={`flex-1 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${
                  tab === t
                    ? "bg-accent text-white shadow"
                    : "text-textSecondary hover:text-textPrimary"
                }`}
              >
                {t === "login" ? "Login" : "Register"}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            {tab === "register" && (
              <div className="flex flex-col gap-1.5">
                <label className="text-textSecondary text-xs font-medium uppercase tracking-wider">
                  Full Name
                </label>
                <input
                  type="text"
                  value={fullName}
                  placeholder="Rahul Sharma"
                  onChange={(e) => setFullName(e.target.value)}
                  className="bg-surface border border-border text-textPrimary placeholder-textMuted rounded-xl px-4 py-3 w-full outline-none focus:border-accent transition-colors"
                />
              </div>
            )}

            <div className="flex flex-col gap-1.5">
              <label className="text-textSecondary text-xs font-medium uppercase tracking-wider">
                Email
              </label>
              <input
                type="email"
                value={email}
                placeholder="you@example.com"
                onChange={(e) => setEmail(e.target.value)}
                className="bg-surface border border-border text-textPrimary placeholder-textMuted rounded-xl px-4 py-3 w-full outline-none focus:border-accent transition-colors"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-textSecondary text-xs font-medium uppercase tracking-wider">
                Password
              </label>
              <input
                type="password"
                value={password}
                placeholder="Min. 6 characters"
                onChange={(e) => setPassword(e.target.value)}
                className="bg-surface border border-border text-textPrimary placeholder-textMuted rounded-xl px-4 py-3 w-full outline-none focus:border-accent transition-colors"
              />
              {tab === "login" && (
                <button
                  type="button"
                  onClick={() => {
                    setForgotOpen((prev) => !prev);
                    setForgotMessage("");
                    if (!forgotEmail) setForgotEmail(email);
                  }}
                  className="text-left text-xs text-accent mt-1"
                >
                  Forgot password?
                </button>
              )}
            </div>

            {tab === "login" && forgotOpen && (
              <div className="bg-surfaceElevated border border-border rounded-xl p-3">
                <div className="flex flex-col gap-2">
                  <input
                    type="email"
                    value={forgotEmail}
                    onChange={(e) => setForgotEmail(e.target.value)}
                    placeholder="Enter your account email"
                    className="bg-surface border border-border text-textPrimary rounded-lg px-3 py-2.5 w-full outline-none focus:border-accent transition-colors text-sm"
                  />
                  <button
                    type="button"
                    onClick={handleForgotPassword}
                    disabled={forgotLoading}
                    className="px-3 py-2 rounded-lg text-white text-sm font-medium bg-accent disabled:opacity-50"
                  >
                    {forgotLoading ? "Sending..." : "Send reset link"}
                  </button>
                  {forgotMessage && (
                    <p className="text-xs text-textSecondary">{forgotMessage}</p>
                  )}
                </div>
              </div>
            )}

            {error && (
              <div className="bg-danger/10 border border-danger/30 text-danger text-sm rounded-xl px-4 py-3">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="mt-1 py-3 rounded-xl text-white font-semibold text-sm transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
              style={{ background: loading ? "#4B4F6B" : "linear-gradient(135deg, #6C63FF, #8B84FF)" }}
            >
              {loading ? "Please wait..." : tab === "login" ? "Login to ChatApp" : "Create Account"}
            </button>
          </form>

          <p className="text-center text-textMuted text-xs mt-6">
            {tab === "login" ? "Don't have an account? " : "Already have an account? "}
            <button
              onClick={() => switchTab(tab === "login" ? "register" : "login")}
              className="text-accent hover:text-accentHover font-medium"
            >
              {tab === "login" ? "Register" : "Login"}
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}
