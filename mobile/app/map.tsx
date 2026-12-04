import { useEffect, useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { LogOut, MapPin, Users } from "lucide-react-native";
import MapView from "../src/components/map/MapView";
import { useAuthStore } from "../src/store/authStore";
import { useMapStore } from "../src/store/mapStore";
import { createSocketClient } from "../src/services/realtime";
import { api } from "../src/services/api";
import { useGeolocation } from "../src/hooks/useGeolocation";
import { startBackgroundLocationUpdates, stopBackgroundLocationUpdates } from "../src/services/backgroundLocation";
import type { Coordinates } from "../src/types";

export default function MapScreen() {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const accessToken = useAuthStore((s) => s.accessToken);
  const clearSession = useAuthStore((s) => s.clearSession);
  const updateUser = useAuthStore((s) => s.updateUser);

  const self = useMapStore((s) => s.self);
  const users = useMapStore((s) => s.users);
  const focus = useMapStore((s) => s.focus);
  const setSelfLocation = useMapStore((s) => s.setSelfLocation);
  const setUsers = useMapStore((s) => s.setUsers);
  const setFocus = useMapStore((s) => s.setFocus);

  const [share, setShare] = useState(user?.shareLocation ?? false);
  const [busy, setBusy] = useState(false);

  const client = useMemo(
    () => (accessToken && user ? createSocketClient(accessToken, user.id) : null),
    [accessToken, user],
  );

  useEffect(() => {
    if (!client) return;
    client.connect();
    const unsub = client.subscribe((p) => setUsers(p.users));
    return () => {
      unsub();
      client.disconnect();
    };
  }, [client, setUsers]);

  useEffect(() => {
    if (client && self) {
      client.publishLocation({
        longitude: self.longitude,
        latitude: self.latitude,
        status: self.status,
        heading: self.heading,
      });
    }
  }, [client, self]);

  const { locateMe, permission } = useGeolocation({
    onLocation: (coords) => {
      setSelfLocation({ ...coords, status: "idle", heading: 0 });
      setFocus({ center: [coords.longitude, coords.latitude], zoom: 14, key: Date.now() });
    },
    onError: (msg) => console.warn(msg),
    enableBackground: true,
  });

  async function toggleShare() {
    if (!accessToken || !user) return;
    setBusy(true);
    try {
      const next = !share;
      await api.setShareLocation(accessToken, next);
      setShare(next);
      updateUser({ ...user, shareLocation: next });

      if (next) {
        await startBackgroundLocationUpdates();
      } else {
        await stopBackgroundLocationUpdates();
      }
    } finally {
      setBusy(false);
    }
  }

  async function logout() {
    try {
      await api.signout();
    } catch {
      // best-effort
    }
    await stopBackgroundLocationUpdates();
    clearSession();
    router.replace("/signin");
  }

  return (
    <View style={styles.container}>
      <MapView
        users={users}
        self={self}
        selfColor={user?.color ?? "#6366f1"}
        focus={focus}
        onGeolocate={locateMe}
      />

      <View style={styles.topBar}>
        <View style={styles.userCard}>
          <View style={[styles.avatar, { backgroundColor: user?.color ?? "#6366f1" }]}>
            <MapPin size={16} color="#fff" />
          </View>
          <View>
            <Text style={styles.userName}>{user?.name}</Text>
            <Text style={styles.userMeta}>@{user?.username}</Text>
          </View>
        </View>
        <Pressable style={styles.iconBtn} onPress={logout}>
          <LogOut size={18} color="#cbd5e1" />
        </Pressable>
      </View>

      <View style={styles.bottomBar}>
        <Pressable
          style={[styles.pill, share && styles.pillActive]}
          onPress={toggleShare}
          disabled={busy || permission !== "granted"}
        >
          <MapPin size={16} color={share ? "#fff" : "#cbd5e1"} />
          <Text style={[styles.pillText, share && styles.pillTextActive]}>
            {share ? "Sharing location" : "Share my location"}
          </Text>
        </Pressable>

        <Pressable style={styles.pill} onPress={() => router.push("/friends")}>
          <Users size={16} color="#cbd5e1" />
          <Text style={styles.pillText}>Friends</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#0b1020" },
  topBar: {
    position: "absolute",
    top: 48,
    left: 16,
    right: 16,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  userCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: "rgba(17,24,39,0.85)",
    borderRadius: 16,
    padding: 10,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
  },
  avatar: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  userName: { color: "#fff", fontWeight: "700", fontSize: 14 },
  userMeta: { color: "#94a3b8", fontSize: 11 },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: "rgba(17,24,39,0.85)",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
  },
  bottomBar: {
    position: "absolute",
    bottom: 32,
    left: 16,
    right: 16,
    flexDirection: "row",
    gap: 12,
  },
  pill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "rgba(17,24,39,0.9)",
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
  },
  pillActive: { backgroundColor: "#6366f1", borderColor: "#6366f1" },
  pillText: { color: "#cbd5e1", fontWeight: "600" },
  pillTextActive: { color: "#fff" },
});