export {
  createActionFeedback,
  createActionResult,
  createCapabilityMap,
  createElementSnapshot,
  createSupportedCapability,
  createUnsupportedCapability,
} from "./capabilities";
export type {
  UiDriverActionName,
  UiDriverActionFeedback,
  UiDriverActionFeedbackInput,
  UiDriverActionFeedbackTarget,
  UiDriverActionRequest,
  UiDriverActionResult,
  UiDriverActionStatus,
  UiDriverCapabilityDescriptor,
  UiDriverCapabilityMap,
  UiDriverCapabilityReason,
  UiDriverElementKind,
  UiDriverElementSnapshot,
  UiDriverSnapshotPrimitive,
  UiDriverSnapshotRecord,
  UiDriverSnapshotValue,
} from "./capabilities";
export {
  UiDriverRegistry,
  createUiDriverElementId,
  createUiDriverRuntime,
  getUiDriverRegistry,
  resetUiDriverRegistryForTests,
} from "./registry";
export type {
  UiDriverRegistration,
  UiDriverRegistryChange,
  UiDriverRegistryChangeKind,
  UiDriverRegistryEntry,
  UiDriverRuntime,
} from "./registry";

export const SUPPORTED_INSTRUMENTED_IMPORTS = {
  Pressable: "InstrumentedPressable",
  TouchableOpacity: "InstrumentedTouchableOpacity",
  TouchableHighlight: "InstrumentedTouchableHighlight",
  TouchableWithoutFeedback: "InstrumentedTouchableWithoutFeedback",
  Text: "InstrumentedText",
  TextInput: "InstrumentedTextInput",
  Switch: "InstrumentedSwitch",
} as const;
