import { beforeEach, expect, mock, test } from "bun:test";

import { createElementSnapshot } from "./capabilities";
import { getUiDriverRegistry, resetUiDriverRegistryForTests } from "./registry";

type MockHookState = {
  refs: Array<{ current: unknown }>;
  cursor: number;
  cleanups: Array<() => void>;
};

let currentHookState: MockHookState | null = null;

function createMockForwardRefComponent(render: (props: unknown, ref: unknown) => unknown) {
  const hookState: MockHookState = {
    refs: [],
    cursor: 0,
    cleanups: [],
  };

  return Object.assign(
    (props: unknown, ref?: unknown) => {
      hookState.cursor = 0;
      currentHookState = hookState;

      try {
        return render(props, ref);
      } finally {
        currentHookState = null;
      }
    },
    {
      unmount() {
        for (const cleanup of hookState.cleanups.splice(0)) {
          cleanup();
        }
      },
    },
  );
}

mock.module("react", () => ({
  createElement(type: unknown, props: Record<string, unknown> | null, ...children: unknown[]) {
    return {
      type,
      props: {
        ...props,
        ...(children.length > 0
          ? {
              children: children.length === 1 ? children[0] : children,
            }
          : {}),
      },
    };
  },
  forwardRef: createMockForwardRefComponent,
  useCallback<T>(value: T): T {
    return value;
  },
  useEffect(effect: () => void | (() => void)) {
    const cleanup = effect();

    if (typeof cleanup === "function") {
      currentHookState?.cleanups.push(cleanup);
    }
  },
  useMemo<T>(factory: () => T): T {
    return factory();
  },
  useRef<T>(initialValue: T) {
    if (!currentHookState) {
      throw new Error("useRef called outside a mock render");
    }

    const slot = currentHookState.cursor++;
    const existing = currentHookState.refs[slot] as { current: T } | undefined;

    if (existing) {
      return existing;
    }

    const ref = { current: initialValue };
    currentHookState.refs[slot] = ref;
    return ref;
  },
}));

mock.module("react-native", () => ({
  Pressable: Symbol("Pressable"),
  Switch: Symbol("Switch"),
  TextInput: Symbol("TextInput"),
  TouchableHighlight: Symbol("TouchableHighlight"),
  TouchableOpacity: Symbol("TouchableOpacity"),
  TouchableWithoutFeedback: Symbol("TouchableWithoutFeedback"),
}));

const { InstrumentedPressable, InstrumentedSwitch, InstrumentedTextInput } =
  await import("./components");

beforeEach(() => {
  resetUiDriverRegistryForTests();
});

test("instrumented pressables expose disabled state and press snapshots", () => {
  let pressCount = 0;

  InstrumentedPressable(
    {
      testID: "login.submit",
      onPress: () => {
        pressCount += 1;
      },
    },
    undefined,
  );

  const entry = getUiDriverRegistry().getByTestId("login.submit")[0];
  expect(entry).toBeDefined();

  expect(entry?.getSnapshot()).toEqual(
    createElementSnapshot({
      elementId: entry!.elementId,
      testID: "login.submit",
      kind: "pressable",
      props: {
        disabled: false,
      },
      state: {
        pressCount: 0,
      },
      feedback: {
        press: "available",
        lastAction: null,
      },
    }),
  );

  const result = getUiDriverRegistry().performAction(entry!.elementId, { action: "press" });

  expect(pressCount).toBe(1);
  expect(result.feedback.target.before).toEqual(
    createElementSnapshot({
      elementId: entry!.elementId,
      testID: "login.submit",
      kind: "pressable",
      props: {
        disabled: false,
      },
      state: {
        pressCount: 0,
      },
      feedback: {
        press: "available",
        lastAction: null,
      },
    }),
  );
  expect(result.feedback.target.after).toEqual(
    createElementSnapshot({
      elementId: entry!.elementId,
      testID: "login.submit",
      kind: "pressable",
      props: {
        disabled: false,
      },
      state: {
        pressCount: 1,
      },
      feedback: {
        press: "available",
        lastAction: "press",
      },
    }),
  );
});

test("instrumented text inputs expose value and focus snapshots", () => {
  let changedValue = "";
  let focusCalls = 0;
  let blurCalls = 0;

  const rendered = InstrumentedTextInput(
    {
      defaultValue: "",
      onChangeText: (value) => {
        changedValue = value;
      },
      testID: "login.email",
    },
    undefined,
  ) as {
    props: {
      ref?: (value: { focus: () => void; blur: () => void }) => void;
    };
  };

  rendered.props.ref?.({
    blur() {
      blurCalls += 1;
    },
    focus() {
      focusCalls += 1;
    },
  });

  const entry = getUiDriverRegistry().getByTestId("login.email")[0];
  expect(entry).toBeDefined();

  expect(entry?.getSnapshot()).toEqual(
    createElementSnapshot({
      elementId: entry!.elementId,
      testID: "login.email",
      kind: "text-input",
      props: {
        editable: true,
        readOnly: false,
      },
      state: {
        value: "",
        focused: false,
      },
      feedback: {
        type: "available",
        focus: "available",
        blur: "available",
        lastAction: null,
      },
    }),
  );

  const typed = getUiDriverRegistry().performAction(entry!.elementId, {
    action: "type",
    value: "hello@example.com",
  });

  expect(changedValue).toBe("hello@example.com");
  expect(typed.feedback.target.after?.state).toEqual({
    value: "hello@example.com",
    focused: false,
  });
  expect(typed.feedback.target.after?.feedback).toEqual({
    type: "available",
    focus: "available",
    blur: "available",
    lastAction: "type",
  });

  const focused = getUiDriverRegistry().performAction(entry!.elementId, { action: "focus" });
  expect(focusCalls).toBe(1);
  expect(focused.feedback.target.after?.state).toEqual({
    value: "hello@example.com",
    focused: true,
  });

  const blurred = getUiDriverRegistry().performAction(entry!.elementId, { action: "blur" });
  expect(blurCalls).toBe(1);
  expect(blurred.feedback.target.after?.state).toEqual({
    value: "hello@example.com",
    focused: false,
  });
  expect(blurred.feedback.target.after?.feedback).toEqual({
    type: "available",
    focus: "available",
    blur: "available",
    lastAction: "blur",
  });
});

test("instrumented switches expose value snapshots across presses", () => {
  let nextValue: boolean | undefined;

  InstrumentedSwitch(
    {
      onValueChange: (value) => {
        nextValue = value;
      },
      testID: "settings.notifications",
      value: false,
    },
    undefined,
  );

  const entry = getUiDriverRegistry().getByTestId("settings.notifications")[0];
  expect(entry).toBeDefined();

  expect(entry?.getSnapshot()).toEqual(
    createElementSnapshot({
      elementId: entry!.elementId,
      testID: "settings.notifications",
      kind: "switch",
      props: {
        disabled: false,
      },
      state: {
        value: false,
      },
      feedback: {
        press: "available",
        lastAction: null,
      },
    }),
  );

  const firstPress = getUiDriverRegistry().performAction(entry!.elementId, { action: "press" });
  expect(nextValue).toBe(true);
  expect(firstPress.feedback.target.after?.state).toEqual({
    value: true,
  });

  const secondPress = getUiDriverRegistry().performAction(entry!.elementId, { action: "press" });
  expect(nextValue).toBe(false);
  expect(secondPress.feedback.target.before?.state).toEqual({
    value: true,
  });
  expect(secondPress.feedback.target.after?.state).toEqual({
    value: false,
  });
});
