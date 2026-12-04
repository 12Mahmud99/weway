import { useState, type FormEvent } from "react";
import { MapPin, Mail, User } from "lucide-react";
import { api, ApiError, type ApiUser } from "../../services/api";
import { config } from "../../config";

interface AuthScreenProps {
  onAuthed: (accessToken: string, user: ApiUser) => void;
}

type Mode = "signin" | "signup" | "forgot";

const inputClass =
  "w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-indigo-400";

export default function AuthScreen({ onAuthed }: AuthScreenProps) {
  const [mode, setMode] = useState<Mode>("signin");
  const [name, setName] = useState("");
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [needsVerification, setNeedsVerification] = useState(false);
  const [resending, setResending] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const isSignup = mode === "signup";
  const isForgot = mode === "forgot";

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setInfo(null);
    setNeedsVerification(false);
    setSubmitting(true);
    try {
      if (isForgot) {
        const result = await api.requestPasswordReset({ email: identifier });
        setInfo(result.message);
      } else if (isSignup) {
        const result = await api.signup({ name, email: identifier, password });
        setInfo(result.message);
        setMode("signin");
        setPassword("");
      } else {
        const result = await api.signin({ identifier, password });
        onAuthed(result.accessToken, result.user);
      }
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
        if (err.status === 403 && !isSignup) {
          setNeedsVerification(true);
        }
      } else if (err instanceof TypeError) {
        setError(
          "Network error — could not reach the server. Check the API URL and that the server is running.",
        );
      } else {
        setError("Something went wrong. Please try again.");
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function handleResend() {
    setInfo(null);
    setError(null);
    setResending(true);
    try {
      const result = await api.resendVerificationEmail({ email: identifier });
      setInfo(result.message);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Could not resend the verification email.",
      );
    } finally {
      setResending(false);
    }
  }

  function go(next: Mode) {
    setMode(next);
    setError(null);
    setInfo(null);
    setNeedsVerification(false);
  }

  return (
    <div className="flex h-full items-center justify-center overflow-y-auto p-4 sm:p-6">
      <div className="glass-panel w-full max-w-sm rounded-2xl p-6 shadow-2xl">
        <div className="mb-6 flex items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-fuchsia-500">
            <MapPin className="h-4 w-4 text-white" />
          </span>
          <div className="leading-tight">
            <div className="text-sm font-semibold text-white">
              {config.appName}
            </div>
            <div className="text-[11px] text-slate-400">
              {isSignup
                ? "Create your account"
                : isForgot
                ? "Reset your password"
                : "Welcome back"}
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          {isSignup && (
            <input
              className={inputClass}
              type="text"
              placeholder="Name"
              aria-label="Name"
              autoComplete="name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              required
            />
          )}
          <div className="relative">
            {isSignup ? (
              <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            ) : (
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            )}
            <input
              className={`${inputClass} pl-10`}
              type={isSignup ? "email" : "text"}
              placeholder={isSignup ? "Email" : "Email or @username"}
              aria-label={isSignup ? "Email" : "Email or @username"}
              autoComplete={isSignup ? "email" : "username"}
              value={identifier}
              onChange={(event) => setIdentifier(event.target.value)}
              required
            />
          </div>
          {!isForgot && (
            <input
              className={inputClass}
              type="password"
              placeholder="Password (min 8 characters)"
              aria-label="Password"
              autoComplete={isSignup ? "new-password" : "current-password"}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
          )}

          {error && (
            <div className="rounded-lg bg-red-500/10 px-3 py-2 text-xs text-red-300">
              {error}
            </div>
          )}
          {info && (
            <div className="rounded-lg bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300">
              {info}
            </div>
          )}

          {needsVerification && (
            <button
              type="button"
              onClick={handleResend}
              disabled={resending}
              className="rounded-lg border border-indigo-400/40 px-3 py-2 text-xs font-medium text-indigo-200 transition hover:bg-indigo-400/10 disabled:opacity-50"
            >
              {resending ? "Sending…" : "Resend verification email"}
            </button>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="mt-1 rounded-lg bg-gradient-to-r from-indigo-500 to-fuchsia-500 px-4 py-2 text-sm font-semibold text-white transition hover:opacity-90 disabled:opacity-50"
          >
            {submitting
              ? "Please wait…"
              : isForgot
              ? "Send reset link"
              : isSignup
              ? "Sign up"
              : "Sign in"}
          </button>
        </form>

        <div className="mt-4 flex flex-col items-center gap-2">
          {mode === "signin" && (
            <button
              type="button"
              onClick={() => go("forgot")}
              className="text-xs text-slate-400 transition hover:text-white"
            >
              Forgot password?
            </button>
          )}
          <button
            type="button"
            onClick={() => go(isSignup ? "signin" : "signup")}
            className="text-xs text-slate-400 transition hover:text-white"
          >
            {isSignup
              ? "Have an account? Sign in"
              : isForgot
              ? "Back to sign in"
              : "Need an account? Sign up"}
          </button>
        </div>
      </div>
    </div>
  );
}