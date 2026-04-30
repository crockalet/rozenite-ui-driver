import * as ReactNative from "react-native";
import { TouchableOpacity as CTA } from "react-native";
import {
  InstrumentedPressable,
  InstrumentedTouchableOpacity,
  InstrumentedSwitch,
  InstrumentedText,
} from "@rozenite-ui-driver/runtime";

export const Example = () => (
  <>
    <InstrumentedTouchableOpacity testID="cta" ref={ctaRef} />
    <InstrumentedSwitch testID={switchTestId} value={enabled} />
    <InstrumentedText testID="status.label">Ready</InstrumentedText>
    <InstrumentedPressable testID="already-instrumented" />
  </>
);
