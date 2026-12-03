import { useState } from "react";
import { Crosshair, X } from "lucide-react";

interface CoordinateBarProps {
  longitude: string;
  latitude: string;
  onLongitudeChange: (value: string) => void;
  onLatitudeChange: (value: string) => void;
  onSubmit: () => void;
  onClear: () => void;
}

export default function CoordinateBar({
  longitude,
  latitude,
  onLongitudeChange,
  onLatitudeChange,
  onSubmit,
  onClear,
}: CoordinateBarProps) {
  const [focused, setFocused] = useState(false);

  return (
    <div className="glass-panel flex flex-col gap-2 rounded-2xl p-3 shadow-2xl">
      <div className="flex flex-wrap items-center gap-2">
        <input
          type="number"
          inputMode="decimal"
          placeholder="Longitude"
          aria-label="Longitude"
          value={longitude}
          onChange={(event) => onLongitudeChange(event.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => {
            setFocused(false);
            onSubmit();
          }}
          onKeyDown={(event) => event.key === "Enter" && onSubmit()}
          className="w-24 rounded-lg border border-white/10 bg-black/30 px-3 py-1.5 text-sm text-white outline-none transition focus:border-indigo-400 sm:w-32"
        />
        <input
          type="number"
          inputMode="decimal"
          placeholder="Latitude"
          aria-label="Latitude"
          value={latitude}
          onChange={(event) => onLatitudeChange(event.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => {
            setFocused(false);
            onSubmit();
          }}
          onKeyDown={(event) => event.key === "Enter" && onSubmit()}
          className="w-24 rounded-lg border border-white/10 bg-black/30 px-3 py-1.5 text-sm text-white outline-none transition focus:border-indigo-400 sm:w-32"
        />
        <button
          type="button"
          onClick={onClear}
          title="Clear marker"
          aria-label="Clear marker"
          className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-black/30 text-white transition hover:border-red-400 hover:text-red-400"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
      <div className="flex items-center gap-1.5 text-xs text-slate-400">
        <Crosshair className={focused ? "h-3.5 w-3.5 text-indigo-400" : "h-3.5 w-3.5"} />
        Click the map or enter coordinates to drop your pin
      </div>
    </div>
  );
}