import { useState, type FormEvent } from "react";
import { KeyRound } from "lucide-react";
import { api, ApiError } from "../../services/api";
import { config } from "../../config";

const inputClass =
  "w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-indigo-400";

export default function ResetPasswordScreen() {
  const token = new URLSearchParams(window.location.search).get("token") ?? "";
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await api.resetPassword({ token, password });
      setDone(true);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex h-full items-center justify-center overflow-y-auto p-4 sm:p-6">
      <div className="glass-panel w-full max-w-sm rounded-2xl p-6 shadow-2xl">
        <div className="mb-6 flex items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-fuchsia-500">
            <KeyRound className="h-4 w-4 text-white" />
          </span>
          <div className="leading-tight">
            <div className="text-sm font-semibold text-white">
              Choose a new password
            </div>
            <div className="text-[11px] text-slate-400">{config.appName}</div>
          </div>
        </div>

        {done ? (
          <div className="flex flex-col items-center gap-3 text-center">
            <p className="text-sm text-emerald-300">Password updated.</p>
            <a
              href="/"
              className="rounded-lg bg-gradient-to-r from-indigo-500 to-fuchsia-500 px-4 py-2 text-sm font-semibold text-white"
            >
              Go to sign in
            </a>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex flex-col gap-3">
            {!token && (
              <div className="rounded-lg bg-red-500/10 px-3 py-2 text-xs text-red-300">
                Missing or invalid reset token.
              </div>
            )}
            <input
              className={inputClass}
              type="password"
              placeholder="New password (min 8 characters)"
              aria-label="New password"
              autoComplete="new-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
            {error && (
              <div className="rounded-lg bg-red-500/10 px-3 py-2 text-xs text-red-300">
                {error}
              </div>
            )}
            <button
              type="submit"
              disabled={submitting || !token}
              className="mt-1 rounded-lg bg-gradient-to-r from-indigo-500 to-fuchsia-500 px-4 py-2 text-sm font-semibold text-white transition hover:opacity-90 disabled:opacity-50"
            >
              {submitting ? "Please wait…" : "Update password"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}