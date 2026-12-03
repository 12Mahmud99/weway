import { useEffect, useRef } from "react";
import type { MapViewProps } from "./types";
import { config } from "../../config";

export default function MapView({
  users,
  self,
  selfColor,
  focus,
  onMapClick,
}: MapViewProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<import("mapbox-gl").Map | null>(null);
  const clickRef = useRef(onMapClick);
  clickRef.current = onMapClick;

  useEffect(() => {
    let cancelled = false;
    let map: import("mapbox-gl").Map | null = null;

    async function init() {
      const mapboxgl = (await import("mapbox-gl")).default;
      if (cancelled || !containerRef.current) return;
      mapboxgl.accessToken = config.mapboxToken;
      map = new mapboxgl.Map({
        container: containerRef.current,
        style: "mapbox://styles/mapbox/streets-v12",
        center: [-122.42, 37.78],
        zoom: 12,
      });
      mapRef.current = map;
      map.on("click", (event) => {
        const e = event as { lngLat: { lng: number; lat: number } };
        clickRef.current?.({
          longitude: e.lngLat.lng,
          latitude: e.lngLat.lat,
        });
      });
    }

    void init();
    return () => {
      cancelled = true;
      map?.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const all = [...users];
    if (self) {
      all.push({
        id: "self",
        name: "You",
        username: "you",
        color: selfColor,
        icon: "person",
        status: self.status,
        heading: self.heading,
        isSelf: true,
        updatedAt: Date.now(),
        longitude: self.longitude,
        latitude: self.latitude,
      });
    }
    // Marker sync is intentionally minimal in this scaffold; a full
    // implementation reconciles GeoJSON sources for users + self.
    void all;
  }, [users, self, selfColor]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !focus) return;
    map.flyTo({ center: focus.center, zoom: focus.zoom });
  }, [focus]);

  return (
    <div
      ref={containerRef}
      style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}
    />
  );
}