import clsx from "clsx";
import type { PresenceStatus } from "../types";

interface MovementBadgeProps {
  status: PresenceStatus | null;
}

export default function MovementBadge({ status }: MovementBadgeProps) {
  const isMoving = status === "moving";
  const label = status === null ? "NO SIGNAL" : isMoving ? "MOVING" : "IDLE";

  return (
    <div
      className={clsx(
        "glass-panel inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-semibold tracking-wide shadow-lg",
        status === null && "text-slate-400",
        isMoving && "text-emerald-400",
        status === "idle" && "text-sky-400",
      )}
    >
      <span
        className={clsx(
          "h-2 w-2 rounded-full",
          status === null && "bg-slate-500",
          isMoving && "animate-pulse bg-emerald-400",
          status === "idle" && "bg-sky-400",
        )}
      />
      {label}
    </div>
  );
}