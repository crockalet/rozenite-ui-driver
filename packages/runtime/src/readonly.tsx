import * as React from "react";
import type { TextProps } from "react-native";
import { Text } from "react-native";

import {
  createActionResult,
  createCapabilityMap,
  type UiDriverActionRequest,
  type UiDriverActionResult,
  type UiDriverCapabilityMap,
  type UiDriverElementSnapshot,
} from "./capabilities";
import { createTextSnapshot } from "./readonly-core";
import { createUiDriverElementId, getUiDriverRegistry } from "./registry";

type InstrumentedTextRef = React.ElementRef<typeof Text>;

const READ_ONLY_CAPABILITIES = createCapabilityMap({});

function useStableElementId(): string {
  const elementIdRef = React.useRef<string | undefined>(undefined);

  if (!elementIdRef.current) {
    elementIdRef.current = createUiDriverElementId();
  }

  return elementIdRef.current;
}

function useInstrumentedRegistration(params: {
  readonly elementId: string;
  readonly testID?: string;
  readonly capabilities: UiDriverCapabilityMap;
  readonly getSnapshot: () => UiDriverElementSnapshot;
  readonly perform: (request: UiDriverActionRequest) => UiDriverActionResult;
}): void {
  const registry = getUiDriverRegistry();

  React.useEffect(() => {
    if (!params.testID) {
      registry.remove(params.elementId);
      return;
    }

    registry.upsert({
      elementId: params.elementId,
      testID: params.testID,
      kind: "text",
      capabilities: params.capabilities,
      getSnapshot: params.getSnapshot,
      perform: params.perform,
    });
  }, [
    params.capabilities,
    params.elementId,
    params.getSnapshot,
    params.perform,
    params.testID,
    registry,
  ]);

  React.useEffect(
    () => () => {
      registry.remove(params.elementId);
    },
    [params.elementId, registry],
  );
}

function performReadOnlyAction(
  request: UiDriverActionRequest,
  elementId: string,
  testID: string,
): UiDriverActionResult {
  return createActionResult({
    action: request.action,
    elementId,
    testID,
    kind: "text",
    status: "unsupported",
    reason: "unsupported-element",
  });
}

export const InstrumentedText = React.forwardRef<InstrumentedTextRef, TextProps>(
  function InstrumentedText(
    props: TextProps,
    forwardedRef: React.ForwardedRef<InstrumentedTextRef>,
  ) {
    const elementId = useStableElementId();
    const getSnapshot = React.useCallback(
      () => createTextSnapshot(elementId, props),
      [elementId, props],
    );
    const perform = React.useCallback(
      (request: UiDriverActionRequest) =>
        performReadOnlyAction(request, elementId, props.testID ?? ""),
      [elementId, props.testID],
    );

    useInstrumentedRegistration({
      elementId,
      testID: props.testID,
      capabilities: READ_ONLY_CAPABILITIES,
      getSnapshot,
      perform,
    });

    return React.createElement(Text, {
      ...props,
      ref: forwardedRef,
    });
  },
);

InstrumentedText.displayName = "InstrumentedText";
