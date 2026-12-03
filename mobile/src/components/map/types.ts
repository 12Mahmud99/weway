import type { Coordinates, FocusTarget, MapUser, SelfLocation } from "../../types";

export interface MapViewProps {
  users: MapUser[];
  self: SelfLocation | null;
  selfColor: string;
  focus: FocusTarget | null;
  onMapClick?: (coords: Coordinates) => void;
  onGeolocate?: (coords: Coordinates) => void;
}