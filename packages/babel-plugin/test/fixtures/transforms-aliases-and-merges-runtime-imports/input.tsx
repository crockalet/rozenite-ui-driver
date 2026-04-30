import * as ReactNative from "react-native";
import { TouchableOpacity as CTA } from "react-native";
import { InstrumentedPressable } from "@rozenite-ui-driver/runtime";

export const Example = () => (
  <>
    <CTA testID="cta" ref={ctaRef} />
    <ReactNative.Switch testID={switchTestId} value={enabled} />
    <ReactNative.Text testID="status.label">Ready</ReactNative.Text>
    <InstrumentedPressable testID="already-instrumented" />
  </>
);
