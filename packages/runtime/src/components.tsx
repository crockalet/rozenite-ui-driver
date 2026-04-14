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
  createElementSnapshot,
  createSupportedCapability,
  createUnsupportedCapability,
  type UiDriverActionName,
  type UiDriverActionRequest,
  type UiDriverActionResult,
  type UiDriverCapabilityMap,
  type UiDriverElementSnapshot,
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

type PressableSnapshotState = {
  readonly pressCountRef: React.MutableRefObject<number>;
  readonly lastActionRef: React.MutableRefObject<UiDriverActionName | null>;
};

type PressHandler = (event: GestureResponderEvent) => void;

type TextInputSnapshotState = {
  readonly valueRef: React.MutableRefObject<string>;
  readonly focusedRef: React.MutableRefObject<boolean>;
  readonly lastActionRef: React.MutableRefObject<UiDriverActionName | null>;
};

type SwitchSnapshotState = {
  readonly valueRef: React.MutableRefObject<boolean>;
  readonly lastActionRef: React.MutableRefObject<UiDriverActionName | null>;
};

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

function useTrackedOnPress(
  onPress: PressHandler | null | undefined,
  snapshotState: PressableSnapshotState,
): PressHandler | undefined {
  return React.useMemo(() => {
    if (!onPress) {
      return undefined;
    }

    return (event: GestureResponderEvent) => {
      snapshotState.pressCountRef.current += 1;
      snapshotState.lastActionRef.current = "press";
      onPress(event);
    };
  }, [onPress, snapshotState.lastActionRef, snapshotState.pressCountRef]);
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

function isTextInputEditable(props: TextInputProps): boolean {
  return props.editable !== false && props.readOnly !== true;
}

function createPressableSnapshot(params: {
  readonly elementId: string;
  readonly testID: string;
  readonly kind: UiDriverElementKind;
  readonly props: PressableLikeProps;
  readonly capability: UiDriverCapabilityMap["press"];
  readonly snapshotState: PressableSnapshotState;
}): UiDriverElementSnapshot {
  return createElementSnapshot({
    elementId: params.elementId,
    testID: params.testID,
    kind: params.kind,
    props: {
      disabled: params.props.disabled === true,
    },
    state: {
      pressCount: params.snapshotState.pressCountRef.current,
    },
    feedback: {
      press: params.capability.reason,
      lastAction: params.snapshotState.lastActionRef.current,
    },
  });
}

function createTextInputSnapshot(params: {
  readonly elementId: string;
  readonly testID: string;
  readonly props: TextInputProps;
  readonly capabilities: UiDriverCapabilityMap;
  readonly snapshotState: TextInputSnapshotState;
}): UiDriverElementSnapshot {
  return createElementSnapshot({
    elementId: params.elementId,
    testID: params.testID,
    kind: "text-input",
    props: {
      editable: isTextInputEditable(params.props),
      readOnly: params.props.readOnly === true,
    },
    state: {
      value: params.snapshotState.valueRef.current,
      focused: params.snapshotState.focusedRef.current,
    },
    feedback: {
      type: params.capabilities.type.reason,
      focus: params.capabilities.focus.reason,
      blur: params.capabilities.blur.reason,
      lastAction: params.snapshotState.lastActionRef.current,
    },
  });
}

function createSwitchSnapshot(params: {
  readonly elementId: string;
  readonly testID: string;
  readonly props: SwitchProps;
  readonly capability: UiDriverCapabilityMap["press"];
  readonly snapshotState: SwitchSnapshotState;
}): UiDriverElementSnapshot {
  return createElementSnapshot({
    elementId: params.elementId,
    testID: params.testID,
    kind: "switch",
    props: {
      disabled: params.props.disabled === true,
    },
    state: {
      value: params.snapshotState.valueRef.current,
    },
    feedback: {
      press: params.capability.reason,
      lastAction: params.snapshotState.lastActionRef.current,
    },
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
  snapshotState: PressableSnapshotState,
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

  snapshotState.pressCountRef.current += 1;
  snapshotState.lastActionRef.current = "press";
  props.onPress(createPressEvent());

  return createActionResult({
    action: request.action,
    elementId,
    testID,
    kind,
  });
}

function createTextInputCapabilities(props: TextInputProps): UiDriverCapabilityMap {
  const editable = isTextInputEditable(props);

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
  snapshotState: TextInputSnapshotState,
): UiDriverActionResult {
  const testID = props.testID ?? "";
  const kind: UiDriverElementKind = "text-input";

  switch (request.action) {
    case "type": {
      if (!isTextInputEditable(props)) {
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

      snapshotState.valueRef.current = request.value;
      snapshotState.lastActionRef.current = "type";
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
      snapshotState.focusedRef.current = true;
      snapshotState.lastActionRef.current = "focus";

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
      snapshotState.focusedRef.current = false;
      snapshotState.lastActionRef.current = "blur";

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
  snapshotState: SwitchSnapshotState,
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

  const nextValue = !snapshotState.valueRef.current;
  snapshotState.valueRef.current = nextValue;
  snapshotState.lastActionRef.current = "press";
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
  readonly getSnapshot?: () => UiDriverElementSnapshot | null;
  readonly perform: (request: UiDriverActionRequest) => UiDriverActionResult;
}): void {
  const registry = getUiDriverRegistry();
  const getSnapshot = React.useCallback(() => params.getSnapshot?.() ?? null, [params.getSnapshot]);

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
      getSnapshot,
      perform: params.perform,
    });
  }, [
    getSnapshot,
    registry,
    params.capabilities,
    params.elementId,
    params.kind,
    params.perform,
    params.testID,
  ]);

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
    const pressCountRef = React.useRef(0);
    const lastActionRef = React.useRef<UiDriverActionName | null>(null);
    const getSnapshot = React.useCallback(
      () =>
        createPressableSnapshot({
          elementId,
          testID: props.testID ?? "",
          kind: "pressable",
          props,
          capability: capabilities.press,
          snapshotState: {
            pressCountRef,
            lastActionRef,
          },
        }),
      [capabilities.press, elementId, lastActionRef, pressCountRef, props],
    );
    const onPress = useTrackedOnPress(props.onPress ?? undefined, {
      pressCountRef,
      lastActionRef,
    });
    const perform = React.useCallback(
      (request: UiDriverActionRequest) =>
        performPressableAction(request, props, elementId, "pressable", {
          pressCountRef,
          lastActionRef,
        }),
      [elementId, lastActionRef, pressCountRef, props],
    );

    useInstrumentedRegistration({
      elementId,
      testID: props.testID,
      kind: "pressable",
      capabilities,
      getSnapshot,
      perform,
    });

    return React.createElement(Pressable, {
      ...props,
      onPress,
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
  const pressCountRef = React.useRef(0);
  const lastActionRef = React.useRef<UiDriverActionName | null>(null);
  const getSnapshot = React.useCallback(
    () =>
      createPressableSnapshot({
        elementId,
        testID: props.testID ?? "",
        kind: "touchable-opacity",
        props,
        capability: capabilities.press,
        snapshotState: {
          pressCountRef,
          lastActionRef,
        },
      }),
    [capabilities.press, elementId, lastActionRef, pressCountRef, props],
  );
  const onPress = useTrackedOnPress(props.onPress ?? undefined, {
    pressCountRef,
    lastActionRef,
  });
  const perform = React.useCallback(
    (request: UiDriverActionRequest) =>
      performPressableAction(request, props, elementId, "touchable-opacity", {
        pressCountRef,
        lastActionRef,
      }),
    [elementId, lastActionRef, pressCountRef, props],
  );

  useInstrumentedRegistration({
    elementId,
    testID: props.testID,
    kind: "touchable-opacity",
    capabilities,
    getSnapshot,
    perform,
  });

  return React.createElement(TouchableOpacity, {
    ...props,
    onPress,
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
  const pressCountRef = React.useRef(0);
  const lastActionRef = React.useRef<UiDriverActionName | null>(null);
  const getSnapshot = React.useCallback(
    () =>
      createPressableSnapshot({
        elementId,
        testID: props.testID ?? "",
        kind: "touchable-highlight",
        props,
        capability: capabilities.press,
        snapshotState: {
          pressCountRef,
          lastActionRef,
        },
      }),
    [capabilities.press, elementId, lastActionRef, pressCountRef, props],
  );
  const onPress = useTrackedOnPress(props.onPress ?? undefined, {
    pressCountRef,
    lastActionRef,
  });
  const perform = React.useCallback(
    (request: UiDriverActionRequest) =>
      performPressableAction(request, props, elementId, "touchable-highlight", {
        pressCountRef,
        lastActionRef,
      }),
    [elementId, lastActionRef, pressCountRef, props],
  );

  useInstrumentedRegistration({
    elementId,
    testID: props.testID,
    kind: "touchable-highlight",
    capabilities,
    getSnapshot,
    perform,
  });

  return React.createElement(TouchableHighlight, {
    ...props,
    onPress,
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
  const pressCountRef = React.useRef(0);
  const lastActionRef = React.useRef<UiDriverActionName | null>(null);
  const getSnapshot = React.useCallback(
    () =>
      createPressableSnapshot({
        elementId,
        testID: props.testID ?? "",
        kind: "touchable-without-feedback",
        props,
        capability: capabilities.press,
        snapshotState: {
          pressCountRef,
          lastActionRef,
        },
      }),
    [capabilities.press, elementId, lastActionRef, pressCountRef, props],
  );
  const onPress = useTrackedOnPress(props.onPress ?? undefined, {
    pressCountRef,
    lastActionRef,
  });
  const perform = React.useCallback(
    (request: UiDriverActionRequest) =>
      performPressableAction(request, props, elementId, "touchable-without-feedback", {
        pressCountRef,
        lastActionRef,
      }),
    [elementId, lastActionRef, pressCountRef, props],
  );

  useInstrumentedRegistration({
    elementId,
    testID: props.testID,
    kind: "touchable-without-feedback",
    capabilities,
    getSnapshot,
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
      onPress,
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
    const valueRef = React.useRef(props.value ?? props.defaultValue ?? "");
    const focusedRef = React.useRef(false);
    const lastActionRef = React.useRef<UiDriverActionName | null>(null);

    if (typeof props.value === "string") {
      valueRef.current = props.value;
    }

    const capabilities = createTextInputCapabilities(props);
    const getSnapshot = React.useCallback(
      () =>
        createTextInputSnapshot({
          elementId,
          testID: props.testID ?? "",
          props,
          capabilities,
          snapshotState: {
            valueRef,
            focusedRef,
            lastActionRef,
          },
        }),
      [capabilities, elementId, focusedRef, lastActionRef, props, valueRef],
    );
    const onChangeText = React.useCallback(
      (value: string) => {
        valueRef.current = value;
        props.onChangeText?.(value);
      },
      [props, valueRef],
    );
    const onChange = React.useCallback(
      (event: Parameters<NonNullable<TextInputProps["onChange"]>>[0]) => {
        valueRef.current = event.nativeEvent.text;
        props.onChange?.(event);
      },
      [props, valueRef],
    );
    const onFocus = React.useCallback(
      (event: Parameters<NonNullable<TextInputProps["onFocus"]>>[0]) => {
        focusedRef.current = true;
        props.onFocus?.(event);
      },
      [focusedRef, props],
    );
    const onBlur = React.useCallback(
      (event: Parameters<NonNullable<TextInputProps["onBlur"]>>[0]) => {
        focusedRef.current = false;
        props.onBlur?.(event);
      },
      [focusedRef, props],
    );
    const perform = React.useCallback(
      (request: UiDriverActionRequest) =>
        performTextInputAction(request, props, localRef, elementId, {
          valueRef,
          focusedRef,
          lastActionRef,
        }),
      [elementId, focusedRef, lastActionRef, localRef, props, valueRef],
    );

    useInstrumentedRegistration({
      elementId,
      testID: props.testID,
      kind: "text-input",
      capabilities,
      getSnapshot,
      perform,
    });

    return React.createElement(TextInput, {
      ...props,
      onBlur,
      onChange,
      onChangeText,
      onFocus,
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
    const valueRef = React.useRef(props.value === true);
    const lastActionRef = React.useRef<UiDriverActionName | null>(null);

    if (typeof props.value === "boolean") {
      valueRef.current = props.value;
    }

    const capabilities = createSwitchCapabilities(props);
    const getSnapshot = React.useCallback(
      () =>
        createSwitchSnapshot({
          elementId,
          testID: props.testID ?? "",
          props,
          capability: capabilities.press,
          snapshotState: {
            valueRef,
            lastActionRef,
          },
        }),
      [capabilities.press, elementId, lastActionRef, props, valueRef],
    );
    const onValueChange = React.useCallback(
      (value: boolean) => {
        valueRef.current = value;
        props.onValueChange?.(value);
      },
      [props, valueRef],
    );
    const onChange = React.useCallback(
      (event: Parameters<NonNullable<SwitchProps["onChange"]>>[0]) => {
        valueRef.current = event.nativeEvent.value;
        props.onChange?.(event);
      },
      [props, valueRef],
    );
    const perform = React.useCallback(
      (request: UiDriverActionRequest) =>
        performSwitchAction(request, props, elementId, {
          valueRef,
          lastActionRef,
        }),
      [elementId, lastActionRef, props, valueRef],
    );

    useInstrumentedRegistration({
      elementId,
      testID: props.testID,
      kind: "switch",
      capabilities,
      getSnapshot,
      perform,
    });

    return React.createElement(Switch, {
      ...props,
      onChange,
      onValueChange,
      ref: forwardedRef,
    });
  },
);

InstrumentedSwitch.displayName = "InstrumentedSwitch";
