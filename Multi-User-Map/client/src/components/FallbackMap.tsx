import { useEffect } from "react";
import {
  CircleMarker,
  MapContainer,
  TileLayer,
  useMap,
  useMapEvents,
} from "react-leaflet";
import "leaflet/dist/leaflet.css";
import type { Coordinates, FocusTarget, MapUser } from "../types";

function ClickHandler({
  onClick,
}: {
  onClick: (coords: Coordinates) => void;
}) {
  useMapEvents({
    click(event) {
      onClick({ longitude: event.latlng.lng, latitude: event.latlng.lat });
    },
  });
  return null;
}

function FocusController({ focus }: { focus: FocusTarget | null }) {
  const map = useMap();
  useEffect(() => {
    if (focus) {
      map.flyTo(focus.center, focus.zoom, { animate: true });
    }
  }, [focus, map]);
  return null;
}

interface FallbackMapProps {
  users: MapUser[];
  focus: FocusTarget | null;
  onMapClick: (coords: Coordinates) => void;
}

export default function FallbackMap({
  users,
  focus,
  onMapClick,
}: FallbackMapProps) {
  return (
    <MapContainer
      center={[37.8, -122.4]}
      zoom={12}
      style={{ width: "100%", height: "100%" }}
    >
      <TileLayer
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
      />
      <ClickHandler onClick={onMapClick} />
      <FocusController focus={focus} />
      {users.map((user) => (
        <CircleMarker
          key={user.id}
          center={[user.latitude, user.longitude]}
          radius={user.isSelf ? 9 : 7}
          pathOptions={{
            color: user.color,
            fillColor: user.color,
            fillOpacity: 1,
            weight: 2,
          }}
        />
      ))}
    </MapContainer>
  );
}