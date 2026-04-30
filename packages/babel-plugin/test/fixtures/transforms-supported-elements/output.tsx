import {
  Pressable,
  Switch,
  Text,
  TextInput,
  TouchableHighlight,
  TouchableOpacity,
  TouchableWithoutFeedback,
} from "react-native";
import {
  InstrumentedPressable,
  InstrumentedTouchableOpacity,
  InstrumentedTouchableHighlight,
  InstrumentedTouchableWithoutFeedback,
  InstrumentedText,
  InstrumentedTextInput,
  InstrumentedSwitch,
} from "@rozenite-ui-driver/runtime";

export function Example() {
  return (
    <>
      <InstrumentedPressable testID="pressable" onPress={handlePressablePress} />
      <InstrumentedTouchableOpacity
        testID="touchable-opacity"
        ref={touchableOpacityRef}
      />
      <InstrumentedTouchableHighlight
        testID="touchable-highlight"
        underlayColor="red"
      />
      <InstrumentedTouchableWithoutFeedback
        testID="touchable-without-feedback"
        ref={touchableWithoutFeedbackRef}
      />
      <InstrumentedText testID="status.label">Syncing…</InstrumentedText>
      <InstrumentedTextInput
        testID="text-input"
        ref={textInputRef}
        value={value}
      />
      <InstrumentedSwitch testID="switch" value={enabled} />
    </>
  );
}
