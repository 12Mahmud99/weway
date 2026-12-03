import { Pressable, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { Mic, MicOff, Phone, PhoneOff } from "lucide-react-native";
import { useCallStore } from "../src/store/callStore";

export default function CallScreen() {
  const router = useRouter();
  const { state, participants, muted, accept, reject, end, toggleMute } = useCallStore();

  if (state === "idle") {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>No active call</Text>
        <Pressable style={styles.backBtn} onPress={() => router.back()}>
          <Text style={styles.backText}>Back</Text>
        </Pressable>
      </View>
    );
  }

  const isIncoming = state === "incoming";

  return (
    <View style={styles.container}>
      <Text style={styles.state}>{isIncoming ? "Incoming call" : state === "outgoing" ? "Calling…" : "In call"}</Text>

      <View style={styles.participants}>
        {participants.map((p) => (
          <View key={p.id} style={styles.participant}>
            <View style={[styles.avatar, { backgroundColor: p.color }]} />
            <Text style={styles.participantName}>{p.name}</Text>
            {p.muted && <MicOff size={14} color="#f87171" />}
          </View>
        ))}
      </View>

      {isIncoming ? (
        <View style={styles.controls}>
          <Pressable style={[styles.control, styles.decline]} onPress={reject}>
            <PhoneOff size={24} color="#fff" />
          </Pressable>
          <Pressable style={[styles.control, styles.accept]} onPress={accept}>
            <Phone size={24} color="#fff" />
          </Pressable>
        </View>
      ) : (
        <View style={styles.controls}>
          <Pressable style={styles.control} onPress={toggleMute}>
            {muted ? <MicOff size={24} color="#fff" /> : <Mic size={24} color="#fff" />}
          </Pressable>
          <Pressable style={[styles.control, styles.decline]} onPress={end}>
            <PhoneOff size={24} color="#fff" />
          </Pressable>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0b1020",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 80,
    paddingHorizontal: 24,
  },
  title: { color: "#fff", fontSize: 22, fontWeight: "800" },
  state: { color: "#94a3b8", fontSize: 16 },
  participants: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 20,
    justifyContent: "center",
  },
  participant: { alignItems: "center", gap: 6 },
  avatar: { width: 64, height: 64, borderRadius: 20 },
  participantName: { color: "#e5e7eb", fontWeight: "600" },
  controls: { flexDirection: "row", gap: 28 },
  control: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: "#1f2937",
    alignItems: "center",
    justifyContent: "center",
  },
  accept: { backgroundColor: "#22c55e" },
  decline: { backgroundColor: "#ef4444" },
  backBtn: {
    marginTop: 16,
    backgroundColor: "#1f2937",
    borderRadius: 12,
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  backText: { color: "#e5e7eb", fontWeight: "600" },
});