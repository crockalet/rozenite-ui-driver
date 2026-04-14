import {
  Pressable,
  Switch,
  Text,
  TextInput,
  TouchableHighlight,
  TouchableOpacity,
  TouchableWithoutFeedback,
} from "react-native";

export function Example() {
  return (
    <>
      <Pressable testID="pressable" onPress={handlePressablePress} />
      <TouchableOpacity testID="touchable-opacity" ref={touchableOpacityRef} />
      <TouchableHighlight testID="touchable-highlight" underlayColor="red" />
      <TouchableWithoutFeedback
        testID="touchable-without-feedback"
        ref={touchableWithoutFeedbackRef}
      />
      <Text testID="status.label">Syncing…</Text>
      <TextInput testID="text-input" ref={textInputRef} value={value} />
      <Switch testID="switch" value={enabled} />
    </>
  );
}
