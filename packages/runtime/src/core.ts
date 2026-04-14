export {
  createActionResult,
  createCapabilityMap,
  createSupportedCapability,
  createUnsupportedCapability,
} from "./capabilities";
export type {
  UiDriverActionName,
  UiDriverActionRequest,
  UiDriverActionResult,
  UiDriverActionStatus,
  UiDriverCapabilityDescriptor,
  UiDriverCapabilityMap,
  UiDriverCapabilityReason,
  UiDriverElementKind,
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
  UiDriverRegistryEntry,
  UiDriverRuntime,
} from "./registry";

export const SUPPORTED_INSTRUMENTED_IMPORTS = {
  Pressable: "InstrumentedPressable",
  TouchableOpacity: "InstrumentedTouchableOpacity",
  TouchableHighlight: "InstrumentedTouchableHighlight",
  TouchableWithoutFeedback: "InstrumentedTouchableWithoutFeedback",
  TextInput: "InstrumentedTextInput",
  Switch: "InstrumentedSwitch",
} as const;
