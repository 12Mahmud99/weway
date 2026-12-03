import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import { ArrowLeft, Check, UserPlus, X } from "lucide-react-native";
import { useAuthStore } from "../src/store/authStore";
import { useFriendsStore } from "../src/store/friendsStore";
import type { FriendUser } from "../src/types";

export default function FriendsScreen() {
  const router = useRouter();
  const accessToken = useAuthStore((s) => s.accessToken);
  const { friends, requests, loading, error, refresh, search, sendRequest, respond } =
    useFriendsStore();

  const [query, setQuery] = useState("");
  const [results, setResults] = useState<FriendUser[]>([]);
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    if (accessToken) void refresh(accessToken);
  }, [accessToken, refresh]);

  const onSearch = useCallback(
    async (text: string) => {
      setQuery(text);
      if (!accessToken || text.trim().length < 2) {
        setResults([]);
        return;
      }
      setSearching(true);
      try {
        setResults(await search(accessToken, text.trim()));
      } finally {
        setSearching(false);
      }
    },
    [accessToken, search],
  );

  async function add(u: FriendUser) {
    if (!accessToken) return;
    await sendRequest(accessToken, { username: u.username });
    setResults((r) => r.filter((x) => x.id !== u.id));
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Pressable style={styles.back} onPress={() => router.back()}>
          <ArrowLeft size={20} color="#e5e7eb" />
        </Pressable>
        <Text style={styles.title}>Friends</Text>
      </View>

      <TextInput
        style={styles.search}
        placeholder="Search by @username or email"
        placeholderTextColor="#64748b"
        autoCapitalize="none"
        autoCorrect={false}
        value={query}
        onChangeText={onSearch}
      />

      {searching && <ActivityIndicator color="#818cf8" style={{ margin: 12 }} />}

      {results.length > 0 && (
        <View style={styles.section}>
          {results.map((u) => (
            <View key={u.id} style={styles.row}>
              <View style={[styles.avatar, { backgroundColor: u.color }]} />
              <View style={{ flex: 1 }}>
                <Text style={styles.name}>{u.name}</Text>
                <Text style={styles.meta}>@{u.username}</Text>
              </View>
              <Pressable style={styles.addBtn} onPress={() => add(u)}>
                <UserPlus size={16} color="#fff" />
              </Pressable>
            </View>
          ))}
        </View>
      )}

      {requests.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Requests</Text>
          {requests.map((r) => (
            <View key={r.id} style={styles.row}>
              <View style={[styles.avatar, { backgroundColor: r.from.color }]} />
              <View style={{ flex: 1 }}>
                <Text style={styles.name}>{r.from.name}</Text>
                <Text style={styles.meta}>@{r.from.username}</Text>
              </View>
              <Pressable
                style={styles.acceptBtn}
                onPress={() => accessToken && respond(accessToken, r.id, "accept")}
              >
                <Check size={16} color="#fff" />
              </Pressable>
              <Pressable
                style={styles.declineBtn}
                onPress={() => accessToken && respond(accessToken, r.id, "decline")}
              >
                <X size={16} color="#fca5a5" />
              </Pressable>
            </View>
          ))}
        </View>
      )}

      {error && <Text style={styles.error}>{error}</Text>}

      <FlatList
        data={friends}
        keyExtractor={(f) => f.id}
        refreshControl={
          <RefreshControl
            refreshing={loading}
            onRefresh={() => {
              if (accessToken) void refresh(accessToken);
            }}
            tintColor="#818cf8"
          />
        }
        ListHeaderComponent={
          friends.length > 0 ? (
            <Text style={styles.sectionTitle}>Your friends</Text>
          ) : undefined
        }
        renderItem={({ item: f }) => (
          <View style={styles.row}>
            <View style={[styles.avatar, { backgroundColor: f.color }]} />
            <View style={{ flex: 1 }}>
              <Text style={styles.name}>{f.name}</Text>
              <Text style={styles.meta}>
                @{f.username} · {f.isOnline ? "online" : "offline"}
              </Text>
            </View>
            {f.shareLocation && <Text style={styles.liveBadge}>LIVE</Text>}
          </View>
        )}
ListEmptyComponent={
          !loading ? (
            <Text style={styles.empty}>No friends yet. Search above to add someone.</Text>
          ) : undefined
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#0b1020", padding: 16 },
  header: { flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 12 },
  back: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: "#111827",
    alignItems: "center",
    justifyContent: "center",
  },
  title: { color: "#fff", fontSize: 22, fontWeight: "800" },
  search: {
    backgroundColor: "#111827",
    color: "#e5e7eb",
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: "#1f2937",
    marginBottom: 8,
  },
  section: { marginBottom: 8 },
  sectionTitle: { color: "#64748b", fontSize: 12, fontWeight: "700", marginVertical: 8 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#111827",
  },
  avatar: { width: 36, height: 36, borderRadius: 12 },
  name: { color: "#fff", fontWeight: "700" },
  meta: { color: "#94a3b8", fontSize: 12 },
  addBtn: {
    backgroundColor: "#6366f1",
    borderRadius: 10,
    padding: 8,
  },
  acceptBtn: { backgroundColor: "#22c55e", borderRadius: 10, padding: 8 },
  declineBtn: { backgroundColor: "#1f2937", borderRadius: 10, padding: 8 },
  liveBadge: { color: "#34d399", fontWeight: "800", fontSize: 11 },
  empty: { color: "#64748b", textAlign: "center", marginTop: 24 },
  error: { color: "#f87171", marginVertical: 8 },
});