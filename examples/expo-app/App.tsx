import { useMemo, useState } from "react";
import {
  Pressable,
  SafeAreaView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";

import { RozeniteUiDriverAgentTools } from "@rozenite-ui-driver/plugin";

export default function App() {
  const [message, setMessage] = useState("");
  const [notificationsEnabled, setNotificationsEnabled] = useState(false);
  const [inputFocused, setInputFocused] = useState(false);
  const [lastAction, setLastAction] = useState("Idle");

  const summary = useMemo(
    () =>
      `message="${message || "(empty)"}" | notifications=${notificationsEnabled ? "on" : "off"} | input=${inputFocused ? "focused" : "blurred"} | last=${lastAction}`,
    [inputFocused, lastAction, message, notificationsEnabled],
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      <RozeniteUiDriverAgentTools />
      <View style={styles.container}>
        <Text style={styles.eyebrow}>Example app</Text>
        <Text style={styles.title}>Rozenite UI Driver</Text>
        <Text style={styles.subtitle}>
          This screen is wired to the local Babel plugin, runtime, and agent
          tools. Use exact, contains, or regex selectors against the test IDs
          below.
        </Text>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Text input actions</Text>
          <TextInput
            testID="demo.form.message"
            style={styles.input}
            placeholder="Type a message"
            placeholderTextColor="#9ca3af"
            value={message}
            onChangeText={(nextValue) => {
              setMessage(nextValue);
              setLastAction(`Message updated to "${nextValue || "(empty)"}"`);
            }}
            onFocus={() => {
              setInputFocused(true);
              setLastAction("Input focused");
            }}
            onBlur={() => {
              setInputFocused(false);
              setLastAction("Input blurred");
            }}
          />
          <Text style={styles.helper}>
            testID: <Text style={styles.mono}>demo.form.message</Text>
          </Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Press actions</Text>
          <View style={styles.buttonRow}>
            <Pressable
              testID="demo.actions.echo.primary"
              style={[styles.button, styles.primaryButton]}
              onPress={() => {
                setLastAction(`Primary echo: ${message || "(empty)"}`);
              }}
            >
              <Text style={styles.buttonLabel}>Primary echo</Text>
            </Pressable>
            <Pressable
              testID="demo.actions.echo.secondary"
              style={[styles.button, styles.secondaryButton]}
              onPress={() => {
                setLastAction(`Secondary echo: ${message || "(empty)"}`);
              }}
            >
              <Text style={styles.buttonLabel}>Secondary echo</Text>
            </Pressable>
          </View>

          <Pressable
            testID="demo.actions.reset"
            style={[styles.button, styles.ghostButton]}
            onPress={() => {
              setMessage("");
              setLastAction("Reset pressed");
            }}
          >
            <Text style={styles.ghostButtonLabel}>Reset message</Text>
          </Pressable>

          <Text style={styles.helper}>
            Exact selector:{" "}
            <Text style={styles.mono}>demo.actions.echo.primary</Text>
          </Text>
          <Text style={styles.helper}>
            Contains selector: <Text style={styles.mono}>demo.actions.echo</Text>
          </Text>
          <Text style={styles.helper}>
            Regex selector:{" "}
            <Text style={styles.mono}>^demo\.actions\.echo\.</Text>
          </Text>
        </View>

        <View style={styles.card}>
          <View style={styles.switchRow}>
            <View style={styles.switchCopy}>
              <Text style={styles.sectionTitle}>Switch action</Text>
              <Text style={styles.helper}>
                testID:{" "}
                <Text style={styles.mono}>demo.settings.notifications</Text>
              </Text>
            </View>
            <Switch
              testID="demo.settings.notifications"
              value={notificationsEnabled}
              onValueChange={(nextValue) => {
                setNotificationsEnabled(nextValue);
                setLastAction(
                  `Notifications ${nextValue ? "enabled" : "disabled"}`,
                );
              }}
            />
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Live summary</Text>
          <Text style={styles.summary}>{summary}</Text>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#111827",
  },
  container: {
    flex: 1,
    paddingTop: 32,
    paddingHorizontal: 24,
    gap: 16,
  },
  eyebrow: {
    color: "#60a5fa",
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 1,
    textTransform: "uppercase",
  },
  title: {
    color: "#f9fafb",
    fontSize: 28,
    fontWeight: "700",
  },
  subtitle: {
    color: "#d1d5db",
    fontSize: 16,
    lineHeight: 22,
  },
  card: {
    backgroundColor: "#1f2937",
    borderRadius: 16,
    padding: 16,
    gap: 12,
  },
  sectionTitle: {
    color: "#f9fafb",
    fontSize: 18,
    fontWeight: "600",
  },
  input: {
    borderWidth: 1,
    borderColor: "#374151",
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: "#f9fafb",
    backgroundColor: "#111827",
    fontSize: 16,
  },
  buttonRow: {
    flexDirection: "row",
    gap: 12,
  },
  button: {
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  primaryButton: {
    flex: 1,
    backgroundColor: "#2563eb",
  },
  secondaryButton: {
    flex: 1,
    backgroundColor: "#0f766e",
  },
  ghostButton: {
    borderWidth: 1,
    borderColor: "#4b5563",
    backgroundColor: "transparent",
  },
  buttonLabel: {
    color: "#eff6ff",
    fontWeight: "600",
  },
  ghostButtonLabel: {
    color: "#e5e7eb",
    fontWeight: "600",
  },
  helper: {
    color: "#cbd5e1",
    fontSize: 14,
  },
  mono: {
    color: "#f9fafb",
    fontFamily: "Courier",
  },
  switchRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 16,
  },
  switchCopy: {
    flex: 1,
    gap: 6,
  },
  summary: {
    color: "#f9fafb",
    fontSize: 15,
    lineHeight: 22,
  },
});
