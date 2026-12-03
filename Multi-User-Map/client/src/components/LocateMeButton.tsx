import { Navigation } from "lucide-react";

interface LocateMeButtonProps {
  onClick: () => void;
}

export default function LocateMeButton({ onClick }: LocateMeButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="glass-panel flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium text-white shadow-lg transition hover:bg-indigo-500/80 active:scale-95"
    >
      <Navigation className="h-4 w-4" />
      Locate Me
    </button>
  );
}