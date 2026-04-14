import * as React from "react";
import type {
  GestureResponderEvent,
  NativeSyntheticEvent,
  PressableProps,
  SwitchProps,
  TextInputProps,
  TouchableHighlightProps,
  TouchableOpacityProps,
  TouchableWithoutFeedbackProps,
} from "react-native";
import {
  Pressable,
  Switch,
  TextInput,
  TouchableHighlight,
  TouchableOpacity,
  TouchableWithoutFeedback,
} from "react-native";

import {
  createActionResult,
  createCapabilityMap,
  createSupportedCapability,
  createUnsupportedCapability,
  type UiDriverActionRequest,
  type UiDriverActionResult,
  type UiDriverCapabilityMap,
  type UiDriverElementKind,
} from "./capabilities";
import { createUiDriverElementId, getUiDriverRegistry } from "./registry";

type InstrumentedPressableRef = React.ElementRef<typeof Pressable>;
type InstrumentedTouchableOpacityRef = React.ElementRef<typeof TouchableOpacity>;
type InstrumentedTouchableHighlightRef = React.ElementRef<typeof TouchableHighlight>;
type InstrumentedTouchableWithoutFeedbackRef = React.ElementRef<typeof TouchableWithoutFeedback>;
type InstrumentedTextInputRef = React.ElementRef<typeof TextInput>;
type InstrumentedSwitchRef = React.ElementRef<typeof Switch>;

type PressableLikeProps =
  | PressableProps
  | TouchableOpacityProps
  | TouchableHighlightProps
  | TouchableWithoutFeedbackProps;

function assignRef<T>(ref: React.Ref<T> | undefined, value: T): void {
  if (!ref) {
    return;
  }

  if (typeof ref === "function") {
    ref(value);
    return;
  }

  (ref as React.MutableRefObject<T>).current = value;
}

function useComposedRef<T>(
  forwardedRef: React.Ref<T> | undefined,
  localRef: React.MutableRefObject<T>,
): React.RefCallback<T> {
  return React.useCallback(
    (value: T) => {
      localRef.current = value;
      assignRef(forwardedRef, value);
    },
    [forwardedRef, localRef],
  );
}

function useStableElementId(): string {
  const elementIdRef = React.useRef<string | undefined>(undefined);

  if (!elementIdRef.current) {
    elementIdRef.current = createUiDriverElementId();
  }

  return elementIdRef.current;
}

function createSyntheticEvent<T extends { target: number | string }>(
  nativeEvent: T,
): NativeSyntheticEvent<T> {
  let defaultPrevented = false;
  let propagationStopped = false;

  return {
    nativeEvent,
    currentTarget: nativeEvent.target as never,
    target: nativeEvent.target as never,
    bubbles: false,
    cancelable: false,
    defaultPrevented,
    eventPhase: 3,
    isTrusted: true,
    preventDefault() {
      defaultPrevented = true;
    },
    isDefaultPrevented() {
      return defaultPrevented;
    },
    stopPropagation() {
      propagationStopped = true;
    },
    isPropagationStopped() {
      return propagationStopped;
    },
    persist() {},
    timeStamp: Date.now(),
    type: "rozenite-ui-driver",
  } as unknown as NativeSyntheticEvent<T>;
}

function createPressEvent(): GestureResponderEvent {
  return createSyntheticEvent({
    changedTouches: [],
    identifier: "rozenite-ui-driver",
    locationX: 0,
    locationY: 0,
    pageX: 0,
    pageY: 0,
    target: "0",
    timestamp: Date.now(),
    touches: [],
  }) as unknown as GestureResponderEvent;
}

function createTextInputChangeEvent(value: string) {
  return createSyntheticEvent({
    eventCount: 0,
    target: 0,
    text: value,
  }) as Parameters<NonNullable<TextInputProps["onChange"]>>[0];
}

function createSwitchChangeEvent(value: boolean) {
  return createSyntheticEvent({
    target: 0,
    value,
  }) as Parameters<NonNullable<SwitchProps["onChange"]>>[0];
}

function createUnsupportedResult(
  request: UiDriverActionRequest,
  elementId: string,
  testID: string,
  kind: UiDriverElementKind,
): UiDriverActionResult {
  return createActionResult({
    action: request.action,
    elementId,
    testID,
    kind,
    status: "unsupported",
    reason: "unsupported-element",
  });
}

function createBlockedResult(
  request: UiDriverActionRequest,
  elementId: string,
  testID: string,
  kind: UiDriverElementKind,
  reason: "disabled" | "missing-ref" | "not-editable",
): UiDriverActionResult {
  return createActionResult({
    action: request.action,
    elementId,
    testID,
    kind,
    status: "blocked",
    reason,
  });
}

function createPressableCapabilities(props: PressableLikeProps): UiDriverCapabilityMap {
  return createCapabilityMap({
    press: props.disabled
      ? createUnsupportedCapability("press", "disabled")
      : props.onPress
        ? createSupportedCapability("press")
        : createUnsupportedCapability("press", "missing-handler"),
  });
}

function performPressableAction(
  request: UiDriverActionRequest,
  props: PressableLikeProps & { readonly testID?: string },
  elementId: string,
  kind: UiDriverElementKind,
): UiDriverActionResult {
  const testID = props.testID ?? "";

  if (request.action !== "press") {
    return createUnsupportedResult(request, elementId, testID, kind);
  }

  if (props.disabled) {
    return createBlockedResult(request, elementId, testID, kind, "disabled");
  }

  if (!props.onPress) {
    return createActionResult({
      action: request.action,
      elementId,
      testID,
      kind,
      status: "unsupported",
      reason: "missing-handler",
    });
  }

  props.onPress(createPressEvent());

  return createActionResult({
    action: request.action,
    elementId,
    testID,
    kind,
  });
}

function createTextInputCapabilities(props: TextInputProps): UiDriverCapabilityMap {
  const editable = props.editable !== false && props.readOnly !== true;

  return createCapabilityMap({
    type: !editable
      ? createUnsupportedCapability("type", "not-editable")
      : props.onChangeText || props.onChange
        ? createSupportedCapability("type")
        : createUnsupportedCapability("type", "missing-handler"),
    focus: createSupportedCapability("focus"),
    blur: createSupportedCapability("blur"),
  });
}

function performTextInputAction(
  request: UiDriverActionRequest,
  props: TextInputProps,
  ref: React.RefObject<InstrumentedTextInputRef | null>,
  elementId: string,
): UiDriverActionResult {
  const testID = props.testID ?? "";
  const kind: UiDriverElementKind = "text-input";

  switch (request.action) {
    case "type": {
      if (props.editable === false || props.readOnly === true) {
        return createBlockedResult(request, elementId, testID, kind, "not-editable");
      }

      if (!props.onChangeText && !props.onChange) {
        return createActionResult({
          action: request.action,
          elementId,
          testID,
          kind,
          status: "unsupported",
          reason: "missing-handler",
        });
      }

      props.onChangeText?.(request.value);
      props.onChange?.(createTextInputChangeEvent(request.value));

      return createActionResult({
        action: request.action,
        elementId,
        testID,
        kind,
      });
    }
    case "focus": {
      if (!ref.current?.focus) {
        return createBlockedResult(request, elementId, testID, kind, "missing-ref");
      }

      ref.current.focus();

      return createActionResult({
        action: request.action,
        elementId,
        testID,
        kind,
      });
    }
    case "blur": {
      if (!ref.current?.blur) {
        return createBlockedResult(request, elementId, testID, kind, "missing-ref");
      }

      ref.current.blur();

      return createActionResult({
        action: request.action,
        elementId,
        testID,
        kind,
      });
    }
    default:
      return createUnsupportedResult(request, elementId, testID, kind);
  }
}

function createSwitchCapabilities(props: SwitchProps): UiDriverCapabilityMap {
  return createCapabilityMap({
    press: props.disabled
      ? createUnsupportedCapability("press", "disabled")
      : props.onValueChange || props.onChange
        ? createSupportedCapability("press")
        : createUnsupportedCapability("press", "missing-handler"),
  });
}

function performSwitchAction(
  request: UiDriverActionRequest,
  props: SwitchProps,
  elementId: string,
): UiDriverActionResult {
  const testID = props.testID ?? "";
  const kind: UiDriverElementKind = "switch";

  if (request.action !== "press") {
    return createUnsupportedResult(request, elementId, testID, kind);
  }

  if (props.disabled) {
    return createBlockedResult(request, elementId, testID, kind, "disabled");
  }

  if (!props.onValueChange && !props.onChange) {
    return createActionResult({
      action: request.action,
      elementId,
      testID,
      kind,
      status: "unsupported",
      reason: "missing-handler",
    });
  }

  const nextValue = !props.value;
  props.onValueChange?.(nextValue);
  props.onChange?.(createSwitchChangeEvent(nextValue));

  return createActionResult({
    action: request.action,
    elementId,
    testID,
    kind,
  });
}

function useInstrumentedRegistration(params: {
  readonly elementId: string;
  readonly testID?: string;
  readonly kind: UiDriverElementKind;
  readonly capabilities: UiDriverCapabilityMap;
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
      kind: params.kind,
      capabilities: params.capabilities,
      perform: params.perform,
    });
  }, [registry, params.capabilities, params.elementId, params.kind, params.perform, params.testID]);

  React.useEffect(
    () => () => {
      registry.remove(params.elementId);
    },
    [registry, params.elementId],
  );
}

export const InstrumentedPressable = React.forwardRef<InstrumentedPressableRef, PressableProps>(
  function InstrumentedPressable(
    props: PressableProps,
    forwardedRef: React.ForwardedRef<InstrumentedPressableRef>,
  ) {
    const elementId = useStableElementId();
    const capabilities = createPressableCapabilities(props);
    const perform = React.useCallback(
      (request: UiDriverActionRequest) =>
        performPressableAction(request, props, elementId, "pressable"),
      [elementId, props],
    );

    useInstrumentedRegistration({
      elementId,
      testID: props.testID,
      kind: "pressable",
      capabilities,
      perform,
    });

    return React.createElement(Pressable, {
      ...props,
      ref: forwardedRef,
    });
  },
);

InstrumentedPressable.displayName = "InstrumentedPressable";

export const InstrumentedTouchableOpacity = React.forwardRef<
  InstrumentedTouchableOpacityRef,
  TouchableOpacityProps
>(function InstrumentedTouchableOpacity(
  props: TouchableOpacityProps,
  forwardedRef: React.ForwardedRef<InstrumentedTouchableOpacityRef>,
) {
  const elementId = useStableElementId();
  const capabilities = createPressableCapabilities(props);
  const perform = React.useCallback(
    (request: UiDriverActionRequest) =>
      performPressableAction(request, props, elementId, "touchable-opacity"),
    [elementId, props],
  );

  useInstrumentedRegistration({
    elementId,
    testID: props.testID,
    kind: "touchable-opacity",
    capabilities,
    perform,
  });

  return React.createElement(TouchableOpacity, {
    ...props,
    ref: forwardedRef,
  });
});

InstrumentedTouchableOpacity.displayName = "InstrumentedTouchableOpacity";

export const InstrumentedTouchableHighlight = React.forwardRef<
  InstrumentedTouchableHighlightRef,
  TouchableHighlightProps
>(function InstrumentedTouchableHighlight(
  props: TouchableHighlightProps,
  forwardedRef: React.ForwardedRef<InstrumentedTouchableHighlightRef>,
) {
  const elementId = useStableElementId();
  const capabilities = createPressableCapabilities(props);
  const perform = React.useCallback(
    (request: UiDriverActionRequest) =>
      performPressableAction(request, props, elementId, "touchable-highlight"),
    [elementId, props],
  );

  useInstrumentedRegistration({
    elementId,
    testID: props.testID,
    kind: "touchable-highlight",
    capabilities,
    perform,
  });

  return React.createElement(TouchableHighlight, {
    ...props,
    ref: forwardedRef,
  });
});

InstrumentedTouchableHighlight.displayName = "InstrumentedTouchableHighlight";

export const InstrumentedTouchableWithoutFeedback = React.forwardRef<
  InstrumentedTouchableWithoutFeedbackRef,
  TouchableWithoutFeedbackProps
>(function InstrumentedTouchableWithoutFeedback(
  props: TouchableWithoutFeedbackProps,
  forwardedRef: React.ForwardedRef<InstrumentedTouchableWithoutFeedbackRef>,
) {
  const elementId = useStableElementId();
  const capabilities = createPressableCapabilities(props);
  const perform = React.useCallback(
    (request: UiDriverActionRequest) =>
      performPressableAction(request, props, elementId, "touchable-without-feedback"),
    [elementId, props],
  );

  useInstrumentedRegistration({
    elementId,
    testID: props.testID,
    kind: "touchable-without-feedback",
    capabilities,
    perform,
  });

  return React.createElement(
    TouchableWithoutFeedback as React.ComponentType<
      TouchableWithoutFeedbackProps & {
        ref?: React.Ref<InstrumentedTouchableWithoutFeedbackRef>;
      }
    >,
    {
      ...props,
      ref: forwardedRef,
    },
  );
});

InstrumentedTouchableWithoutFeedback.displayName = "InstrumentedTouchableWithoutFeedback";

export const InstrumentedTextInput = React.forwardRef<InstrumentedTextInputRef, TextInputProps>(
  function InstrumentedTextInput(
    props: TextInputProps,
    forwardedRef: React.ForwardedRef<InstrumentedTextInputRef>,
  ) {
    const localRef = React.useRef<InstrumentedTextInputRef | null>(null);
    const composedRef = useComposedRef(forwardedRef, localRef);
    const elementId = useStableElementId();
    const capabilities = createTextInputCapabilities(props);
    const perform = React.useCallback(
      (request: UiDriverActionRequest) =>
        performTextInputAction(request, props, localRef, elementId),
      [elementId, localRef, props],
    );

    useInstrumentedRegistration({
      elementId,
      testID: props.testID,
      kind: "text-input",
      capabilities,
      perform,
    });

    return React.createElement(TextInput, {
      ...props,
      ref: composedRef,
    });
  },
);

InstrumentedTextInput.displayName = "InstrumentedTextInput";

export const InstrumentedSwitch = React.forwardRef<InstrumentedSwitchRef, SwitchProps>(
  function InstrumentedSwitch(
    props: SwitchProps,
    forwardedRef: React.ForwardedRef<InstrumentedSwitchRef>,
  ) {
    const elementId = useStableElementId();
    const capabilities = createSwitchCapabilities(props);
    const perform = React.useCallback(
      (request: UiDriverActionRequest) => performSwitchAction(request, props, elementId),
      [elementId, props],
    );

    useInstrumentedRegistration({
      elementId,
      testID: props.testID,
      kind: "switch",
      capabilities,
      perform,
    });

    return React.createElement(Switch, {
      ...props,
      ref: forwardedRef,
    });
  },
);

InstrumentedSwitch.displayName = "InstrumentedSwitch";
