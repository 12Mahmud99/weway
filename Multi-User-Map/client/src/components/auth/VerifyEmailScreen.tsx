import { useEffect, useState } from "react";
import { MailCheck } from "lucide-react";
import { api, ApiError } from "../../services/api";

type Status = "pending" | "ok" | "error";

export default function VerifyEmailScreen() {
  const token = new URLSearchParams(window.location.search).get("token") ?? "";
  const [status, setStatus] = useState<Status>("pending");
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    if (!token) {
      setStatus("error");
      setMessage("Missing verification token.");
      return;
    }
    api
      .verifyEmail(token)
      .then((result) => {
        if (active) {
          setStatus("ok");
          setMessage(result.message);
        }
      })
      .catch((err: unknown) => {
        if (active) {
          setStatus("error");
          setMessage(
            err instanceof ApiError ? err.message : "Verification failed.",
          );
        }
      });
    return () => {
      active = false;
    };
  }, [token]);

  return (
    <div className="flex h-full items-center justify-center overflow-y-auto p-4 sm:p-6">
      <div className="glass-panel w-full max-w-sm rounded-2xl p-6 text-center shadow-2xl">
        <span className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-fuchsia-500">
          <MailCheck className="h-5 w-5 text-white" />
        </span>
        <div className="mb-1 text-sm font-semibold text-white">
          {status === "ok"
            ? "Email verified"
            : status === "error"
              ? "Verification failed"
              : "Verifying…"}
        </div>
        <p className="mb-4 text-xs text-slate-400">
          {message ?? "Please wait."}
        </p>
        <a
          href="/"
          className="inline-block rounded-lg bg-gradient-to-r from-indigo-500 to-fuchsia-500 px-4 py-2 text-sm font-semibold text-white"
        >
          Continue
        </a>
      </div>
    </div>
  );
}