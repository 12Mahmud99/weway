import { Bike, Car, Navigation, PersonStanding } from "lucide-react";
import type { MarkerIcon } from "../types";

const ICONS = {
  person: PersonStanding,
  car: Car,
  bike: Bike,
  arrow: Navigation,
} as const;

interface UserMarkerIconProps {
  icon: MarkerIcon;
  className?: string;
}

export default function UserMarkerIcon({
  icon,
  className,
}: UserMarkerIconProps) {
  const Icon = ICONS[icon] ?? PersonStanding;
  return <Icon className={className} />;
}