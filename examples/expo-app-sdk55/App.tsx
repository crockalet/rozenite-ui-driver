import { useCallback, useMemo, useState } from "react";
import {
  Platform,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

import { RozeniteUiDriverAgentTools } from "@rozenite-ui-driver/plugin";

export default function App() {
  const [message, setMessage] = useState("");
  const [notificationsEnabled, setNotificationsEnabled] = useState(false);
  const [inputFocused, setInputFocused] = useState(false);
  const [lastAction, setLastAction] = useState("Idle");
  const [buttonFeedback, setButtonFeedback] = useState("No button pressed yet.");
  const [eventCount, setEventCount] = useState(0);
  const [recentEvents, setRecentEvents] = useState<string[]>(["UI driver ready"]);

  const recordEvent = useCallback((nextEvent: string) => {
    setLastAction(nextEvent);
    setEventCount((current) => current + 1);
    setRecentEvents((current) => [nextEvent, ...current].slice(0, 4));
  }, []);

  const summary = useMemo(
    () =>
      `message="${message || "(empty)"}" | notifications=${notificationsEnabled ? "on" : "off"} | input=${inputFocused ? "focused" : "blurred"} | events=${eventCount} | last=${lastAction}`,
    [eventCount, inputFocused, lastAction, message, notificationsEnabled],
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      <RozeniteUiDriverAgentTools logAgentInteractions />
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.container}
        keyboardDismissMode="on-drag"
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.eyebrow}>Example app</Text>
        <Text style={styles.title}>Rozenite UI Driver</Text>
        <Text style={styles.subtitle}>
          This screen is wired to the local Babel plugin, runtime, and agent tools. Use exact,
          contains, or regex selectors against the test IDs below.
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
              recordEvent(`Message updated to "${nextValue || "(empty)"}"`);
            }}
            onFocus={() => {
              setInputFocused(true);
              recordEvent("Input focused");
            }}
            onBlur={() => {
              setInputFocused(false);
              recordEvent("Input blurred");
            }}
          />
          <Text style={styles.helper}>
            testID: <Text style={styles.mono}>demo.form.message</Text>
          </Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Press actions</Text>
          <View style={styles.buttonRow}>
            <TouchableOpacity
              activeOpacity={0.6}
              testID="demo.actions.echo.primary"
              style={[styles.button, styles.primaryButton]}
              onPress={() => {
                const feedback = `Primary button pressed with "${message || "(empty)"}"`;
                setButtonFeedback(feedback);
                recordEvent(feedback);
              }}
            >
              <Text style={styles.buttonLabel}>Primary action</Text>
            </TouchableOpacity>
            <TouchableOpacity
              activeOpacity={0.6}
              testID="demo.actions.echo.secondary"
              style={[styles.button, styles.secondaryButton]}
              onPress={() => {
                const feedback = `Secondary button pressed with "${message || "(empty)"}"`;
                setButtonFeedback(feedback);
                recordEvent(feedback);
              }}
            >
              <Text style={styles.buttonLabel}>Secondary action</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.feedbackBanner}>
            <Text style={styles.feedbackLabel}>Button feedback</Text>
            <Text testID="demo.feedback.button" style={styles.feedbackValue}>
              {buttonFeedback}
            </Text>
          </View>

          <TouchableOpacity
            activeOpacity={0.6}
            testID="demo.actions.reset"
            style={[styles.button, styles.ghostButton]}
            onPress={() => {
              setMessage("");
              setButtonFeedback("Reset cleared the message.");
              recordEvent("Reset pressed");
            }}
          >
            <Text style={styles.ghostButtonLabel}>Reset message</Text>
          </TouchableOpacity>

          <Text style={styles.helper}>
            Exact selector: <Text style={styles.mono}>demo.actions.echo.primary</Text>
          </Text>
          <Text style={styles.helper}>
            Contains selector: <Text style={styles.mono}>demo.actions.echo</Text>
          </Text>
          <Text style={styles.helper}>
            Regex selector: <Text style={styles.mono}>^demo\.actions\.echo\.</Text>
          </Text>
        </View>

        <View style={styles.card}>
          <View style={styles.switchRow}>
            <View style={styles.switchCopy}>
              <Text style={styles.sectionTitle}>Switch action</Text>
              <Text style={styles.helper}>
                testID: <Text style={styles.mono}>demo.settings.notifications</Text>
              </Text>
            </View>
            <Switch
              testID="demo.settings.notifications"
              value={notificationsEnabled}
              onValueChange={(nextValue) => {
                setNotificationsEnabled(nextValue);
                recordEvent(`Notifications ${nextValue ? "enabled" : "disabled"}`);
              }}
            />
          </View>
          <Text testID="demo.feedback.notifications" style={styles.helper}>
            Notifications are currently{" "}
            <Text style={styles.mono}>{notificationsEnabled ? "enabled" : "disabled"}</Text>.
          </Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Live summary</Text>
          <Text testID="demo.feedback.summary" style={styles.summary}>
            {summary}
          </Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Read-only snapshot targets</Text>
          <Text style={styles.helper}>
            These text nodes are registered for inspection and change tracking after interactions.
          </Text>
          <View style={styles.feedbackBanner}>
            <Text style={styles.feedbackLabel}>Latest action</Text>
            <Text testID="demo.feedback.last-action" style={styles.feedbackValue}>
              Latest action: <Text style={styles.mono}>{lastAction}</Text>
            </Text>
          </View>
          <View style={styles.feedbackBanner}>
            <Text style={styles.feedbackLabel}>Observed updates</Text>
            <Text testID="demo.feedback.event-count" style={styles.feedbackValue}>
              {eventCount} UI updates recorded
            </Text>
          </View>
          <View style={styles.feedbackBanner}>
            <Text style={styles.feedbackLabel}>Recent changes</Text>
            <Text testID="demo.feedback.history" style={styles.feedbackValue}>
              {recentEvents.join(" -> ")}
            </Text>
          </View>
          <Text testID="demo.feedback.hint" style={styles.helper}>
            Agent flow: <Text style={styles.mono}>get-runtime-status</Text>
            {" -> "}
            <Text style={styles.mono}>press</Text>
            {" -> "}
            <Text style={styles.mono}>get-changes-since</Text>
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#111827",
    paddingTop: Platform.OS === "android" ? (StatusBar.currentHeight ?? 0) : 0,
  },
  scrollView: {
    flex: 1,
  },
  container: {
    flexGrow: 1,
    paddingTop: 24,
    paddingHorizontal: 24,
    paddingBottom: 32,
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
  feedbackBanner: {
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: "#111827",
    borderWidth: 1,
    borderColor: "#374151",
    gap: 4,
  },
  feedbackLabel: {
    color: "#93c5fd",
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 0.6,
    textTransform: "uppercase",
  },
  feedbackValue: {
    color: "#f9fafb",
    fontSize: 15,
    lineHeight: 22,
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
