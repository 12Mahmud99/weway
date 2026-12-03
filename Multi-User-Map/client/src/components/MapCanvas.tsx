import { useEffect, useRef } from "react";
import {
  FullscreenControl,
  GeolocateControl,
  Map,
  Marker,
  NavigationControl,
} from "react-map-gl";
import type { MapRef } from "react-map-gl";
import type {
  Coordinates,
  FocusTarget,
  MapUser,
  SelfLocation,
  ViewState,
} from "../types";
import UserMarkerIcon from "./UserMarkerIcon";

interface MapCanvasProps {
  token: string;
  viewState: ViewState;
  users: MapUser[];
  self: SelfLocation | null;
  selfColor: string;
  focus: FocusTarget | null;
  onViewStateChange: (viewState: ViewState) => void;
  onMapClick: (coords: Coordinates) => void;
  onGeolocate: (coords: Coordinates) => void;
}

export default function MapCanvas({
  token,
  viewState,
  users,
  self,
  selfColor,
  focus,
  onViewStateChange,
  onMapClick,
  onGeolocate,
}: MapCanvasProps) {
  const mapRef = useRef<MapRef>(null);

  useEffect(() => {
    if (focus) {
      mapRef.current?.flyTo({
        center: focus.center,
        zoom: focus.zoom,
        speed: 1.2,
      });
    }
  }, [focus]);

  return (
    <Map
      ref={mapRef}
      mapboxAccessToken={token}
      initialViewState={viewState}
      onMove={(event) => onViewStateChange(event.viewState)}
      onClick={(event) =>
        onMapClick({
          longitude: event.lngLat.lng,
          latitude: event.lngLat.lat,
        })
      }
      mapStyle="mapbox://styles/mapbox/streets-v12"
      style={{ width: "100%", height: "100%" }}
      dragRotate={false}
      attributionControl
    >
      {self && !users.some((user) => user.isSelf) && (
        <Marker
          longitude={self.longitude}
          latitude={self.latitude}
          anchor="bottom"
        >
          <span className="relative flex h-6 w-6 items-center justify-center">
            <span
              className="absolute inline-flex h-full w-full animate-ping rounded-full opacity-60"
              style={{ backgroundColor: selfColor }}
            />
            <span
              className="relative inline-flex h-4 w-4 items-center justify-center rounded-full border-2 border-white shadow-lg"
              style={{
                backgroundColor: selfColor,
                transform: `rotate(${self.heading}deg)`,
              }}
            >
              <UserMarkerIcon icon="person" className="h-2.5 w-2.5 text-white" />
            </span>
          </span>
        </Marker>
      )}

      {users.map((user) => {
        const heading = user.heading ?? 0;
        return (
          <Marker
            key={user.id}
            longitude={user.longitude}
            latitude={user.latitude}
            anchor="bottom"
          >
            <span
              className="flex h-5 w-5 items-center justify-center rounded-full border-2 border-white shadow-lg"
              style={{
                backgroundColor: user.color,
                transform: `rotate(${heading}deg)`,
              }}
            >
              <UserMarkerIcon icon="person" className="h-3 w-3 text-white" />
            </span>
          </Marker>
        );
      })}

      <NavigationControl position="top-left" />
      <FullscreenControl position="top-left" />
      <GeolocateControl
        position="top-left"
        positionOptions={{ enableHighAccuracy: true }}
        trackUserLocation
        showUserHeading
        showUserLocation
        onGeolocate={(event) =>
          onGeolocate({
            longitude: event.coords.longitude,
            latitude: event.coords.latitude,
          })
        }
      />
    </Map>
  );
}