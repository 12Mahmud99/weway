import clsx from "clsx";
import { Users } from "lucide-react";
import type { MapUser } from "../types";

interface UsersPanelProps {
  users: MapUser[];
  selfId: string;
  selectedUserId: string | null;
  onSelectUser: (user: MapUser) => void;
}

export default function UsersPanel({
  users,
  selfId,
  selectedUserId,
  onSelectUser,
}: UsersPanelProps) {
  return (
    <div className="glass-panel w-56 rounded-2xl p-3 shadow-2xl sm:w-64">
      <div className="mb-2 flex items-center justify-between px-1">
        <div className="flex items-center gap-2 text-sm font-semibold text-white">
          <Users className="h-4 w-4 text-indigo-400" />
          Online
        </div>
        <span className="rounded-full bg-indigo-500/20 px-2 py-0.5 text-xs font-medium text-indigo-300">
          {users.length}
        </span>
      </div>
      <ul className="flex max-h-64 flex-col gap-1 overflow-y-auto">
        {users.length === 0 && (
          <li className="px-1 py-2 text-xs text-slate-400">
            Waiting for people to appear…
          </li>
        )}
        {users.map((user) => (
          <li key={user.id}>
            <button
              type="button"
              onClick={() => onSelectUser(user)}
              title={`Show ${user.name} on the map`}
              className={clsx(
                "flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left transition",
                user.id === selectedUserId
                  ? "bg-indigo-500/20 ring-1 ring-indigo-400/40"
                  : "hover:bg-white/5",
              )}
            >
              <span
                className="h-2.5 w-2.5 shrink-0 rounded-full"
                style={{ backgroundColor: user.color }}
              />
              <span className="flex-1 truncate text-sm text-slate-200">
                {user.name}
                {user.id === selfId && (
                  <span className="ml-1 text-xs text-slate-500">(you)</span>
                )}
              </span>
              <span
                className={clsx(
                  "text-[10px] font-semibold uppercase tracking-wide",
                  user.status === "moving" ? "text-emerald-400" : "text-slate-500",
                )}
              >
                {user.status}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}