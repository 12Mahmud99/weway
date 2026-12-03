import { View, Text, StyleSheet } from "react-native";
import type { MapViewProps } from "./types";
import { config } from "../../config";

type MapboxType = typeof import("@rnmapbox/maps");

let Mapbox: MapboxType | null = null;
try {
  Mapbox = require("@rnmapbox/maps");
} catch {
  Mapbox = null;
}

export default function MapView(props: MapViewProps) {
  if (!Mapbox) {
    return (
      <View style={styles.fallback}>
        <Text style={styles.fallbackTitle}>Map needs a development build</Text>
        <Text style={styles.fallbackBody}>
          You're running Expo Go, which can't load the Mapbox native module.
          Build a dev client to see the live map. Auth and Friends work here.
        </Text>
      </View>
    );
  }

  const { users, self, selfColor, focus, onMapClick } = props;
  const MapboxLib = Mapbox;
  MapboxLib.setAccessToken(config.mapboxToken);

  return (
    <MapboxLib.MapView
      style={{ flex: 1 }}
      styleURL={MapboxLib.StyleURL.Street}
      onPress={(feature) => {
        const { geometry } = feature;
        if (geometry?.coordinates) {
          onMapClick?.({
            longitude: geometry.coordinates[0],
            latitude: geometry.coordinates[1],
          });
        }
      }}
    >
      <MapboxLib.Camera
        defaultSettings={{
          centerCoordinate: focus ? focus.center : [-122.42, 37.78],
          zoomLevel: focus?.zoom ?? 12,
        }}
      />
      {users.map((u) => (
        <MapboxLib.PointAnnotation
          key={u.id}
          id={u.id}
          coordinate={[u.longitude, u.latitude]}
        >
          <View style={{ alignItems: "center" }}>
            <View
              style={{
                width: 16,
                height: 16,
                borderRadius: 8,
                backgroundColor: u.color,
              }}
            />
          </View>
        </MapboxLib.PointAnnotation>
      ))}
      {self && (
        <MapboxLib.PointAnnotation
          id="self"
          coordinate={[self.longitude, self.latitude]}
        >
          <View style={{ alignItems: "center" }}>
            <View
              style={{
                width: 18,
                height: 18,
                borderRadius: 9,
                backgroundColor: selfColor,
                borderWidth: 2,
                borderColor: "#fff",
              }}
            />
          </View>
        </MapboxLib.PointAnnotation>
      )}
    </MapboxLib.MapView>
  );
}

const styles = StyleSheet.create({
  fallback: {
    flex: 1,
    backgroundColor: "#0b1020",
    alignItems: "center",
    justifyContent: "center",
    padding: 32,
    gap: 12,
  },
  fallbackTitle: { color: "#fff", fontSize: 18, fontWeight: "800" },
  fallbackBody: { color: "#94a3b8", textAlign: "center", lineHeight: 20 },
});