import { beforeEach, describe, expect, test } from "bun:test";

import {
  createActionResult,
  createCapabilityMap,
  createElementSnapshot,
  createSupportedCapability,
  type UiDriverActionRequest,
  type UiDriverActionResult,
  type UiDriverCapabilityMap,
  type UiDriverElementKind,
  type UiDriverElementSnapshot,
} from "@rozenite-ui-driver/runtime/capabilities";
import {
  getUiDriverRegistry,
  resetUiDriverRegistryForTests,
} from "@rozenite-ui-driver/runtime/registry";

import {
  clearText,
  findElements,
  getElement,
  getChangesSince,
  getRuntimeStatus,
  listCapabilities,
  press,
  typeText,
  type UiDriverTargetInput,
} from "./core";

function registerElement(params: {
  readonly elementId: string;
  readonly testID: string;
  readonly kind: UiDriverElementKind;
  readonly capabilities: UiDriverCapabilityMap;
  readonly getSnapshot?: () => UiDriverElementSnapshot | null;
  readonly perform?: (action: UiDriverActionRequest) => UiDriverActionResult;
}): void {
  getUiDriverRegistry().upsert({
    elementId: params.elementId,
    testID: params.testID,
    kind: params.kind,
    capabilities: params.capabilities,
    getSnapshot: params.getSnapshot ?? (() => null),
    perform:
      params.perform ??
      ((action) =>
        createActionResult({
          action: action.action,
          elementId: params.elementId,
          testID: params.testID,
          kind: params.kind,
        })),
  });
}

describe("rozenite ui driver plugin", () => {
  beforeEach(() => {
    resetUiDriverRegistryForTests();
  });

  test("findElements supports exact, contains, and regex selectors", () => {
    const pressableCapabilities = createCapabilityMap({
      press: createSupportedCapability("press"),
    });

    registerElement({
      elementId: "one",
      testID: "login.submit.primary",
      kind: "pressable",
      capabilities: pressableCapabilities,
    });
    registerElement({
      elementId: "two",
      testID: "login.submit.secondary",
      kind: "pressable",
      capabilities: pressableCapabilities,
    });

    expect(
      findElements({
        mode: "exact",
        value: "login.submit.primary",
      }),
    ).toMatchObject({
      status: "matched",
      count: 1,
      hasDuplicateMatches: false,
      message: 'exact selector "login.submit.primary" matched 1 element.',
    });
    expect(
      findElements({
        mode: "exact",
        value: "login.submit.primary",
      }).matches.map((match) => match.elementId),
    ).toEqual(["one"]);
    expect(
      findElements({
        mode: "contains",
        value: "login.submit",
      }).matches.map((match) => match.elementId),
    ).toEqual(["one", "two"]);
    expect(
      findElements({
        mode: "regex",
        value: "^login\\.submit\\.",
      }).matches[0]?.actionability.press.status,
    ).toBe("actionable");
    expect(
      findElements({
        mode: "regex",
        value: "^login\\.submit\\.",
      }).matches.map((match) => match.elementId),
    ).toEqual(["one", "two"]);
  });

  test("press returns ambiguous when a selector matches multiple elements", () => {
    const pressableCapabilities = createCapabilityMap({
      press: createSupportedCapability("press"),
    });

    registerElement({
      elementId: "one",
      testID: "login.submit.primary",
      kind: "pressable",
      capabilities: pressableCapabilities,
    });
    registerElement({
      elementId: "two",
      testID: "login.submit.secondary",
      kind: "pressable",
      capabilities: pressableCapabilities,
    });

    const result = press({
      selector: {
        mode: "contains",
        value: "login.submit",
      },
    });

    expect(result.resolution).toBe("ambiguous");
    expect(result.matchedCount).toBe(2);
    expect(result.result).toBeUndefined();
    expect(result.message).toContain("Refine the selector or use elementId");
  });

  test("press exposes before and after snapshots when runtime state changes", () => {
    let value = false;
    let lastAction: UiDriverActionRequest["action"] | null = null;
    let status = "Disabled";

    registerElement({
      elementId: "switch",
      testID: "settings.notifications",
      kind: "switch",
      capabilities: createCapabilityMap({
        press: createSupportedCapability("press"),
      }),
      getSnapshot: () =>
        createElementSnapshot({
          elementId: "switch",
          testID: "settings.notifications",
          kind: "switch",
          props: {
            disabled: false,
          },
          state: {
            value,
          },
          feedback: {
            press: "available",
            lastAction,
          },
        }),
      perform: (action) => {
        if (action.action === "press") {
          value = !value;
          lastAction = action.action;
          status = value ? "Enabled" : "Disabled";
        }

        return createActionResult({
          action: action.action,
          elementId: "switch",
          testID: "settings.notifications",
          kind: "switch",
        });
      },
    });

    registerElement({
      elementId: "status",
      testID: "settings.notifications.label",
      kind: "text",
      capabilities: createCapabilityMap({}),
      getSnapshot: () =>
        createElementSnapshot({
          elementId: "status",
          testID: "settings.notifications.label",
          kind: "text",
          state: {
            empty: false,
            textLength: status.length,
          },
          feedback: {
            text: status,
            segments: [status],
          },
        }),
    });

    const baselineRevision = getUiDriverRegistry().getRevision();

    const result = press({
      elementId: "switch",
    });

    expect(result.resolution).toBe("resolved");
    expect(result.feedback.target.before).toEqual(
      createElementSnapshot({
        elementId: "switch",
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
    expect(result.feedback.target.after).toEqual(
      createElementSnapshot({
        elementId: "switch",
        testID: "settings.notifications",
        kind: "switch",
        props: {
          disabled: false,
        },
        state: {
          value: true,
        },
        feedback: {
          press: "available",
          lastAction: "press",
        },
      }),
    );
    expect(result.feedback.changedElements).toEqual([
      createElementSnapshot({
        elementId: "status",
        testID: "settings.notifications.label",
        kind: "text",
        state: {
          empty: false,
          textLength: 7,
        },
        feedback: {
          text: "Enabled",
          segments: ["Enabled"],
        },
      }),
    ]);
    expect(result.currentRevision).toBe(baselineRevision + 1);
    expect(result.matches[0]?.snapshot).toEqual(result.feedback.target.after);
    expect(getChangesSince({ sinceRevision: baselineRevision })).toEqual({
      sinceRevision: baselineRevision,
      currentRevision: baselineRevision + 1,
      changeCount: 2,
      changes: [
        {
          revision: baselineRevision + 1,
          change: "updated",
          elementId: "switch",
          testID: "settings.notifications",
          kind: "switch",
          before: createElementSnapshot({
            elementId: "switch",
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
          after: createElementSnapshot({
            elementId: "switch",
            testID: "settings.notifications",
            kind: "switch",
            props: {
              disabled: false,
            },
            state: {
              value: true,
            },
            feedback: {
              press: "available",
              lastAction: "press",
            },
          }),
        },
        {
          revision: baselineRevision + 1,
          change: "updated",
          elementId: "status",
          testID: "settings.notifications.label",
          kind: "text",
          before: createElementSnapshot({
            elementId: "status",
            testID: "settings.notifications.label",
            kind: "text",
            state: {
              empty: false,
              textLength: 8,
            },
            feedback: {
              text: "Disabled",
              segments: ["Disabled"],
            },
          }),
          after: createElementSnapshot({
            elementId: "status",
            testID: "settings.notifications.label",
            kind: "text",
            state: {
              empty: false,
              textLength: 7,
            },
            feedback: {
              text: "Enabled",
              segments: ["Enabled"],
            },
          }),
        },
      ],
      message: `Found 2 registry changes after revision ${baselineRevision}.`,
    });
  });

  test("typeText and clearText map onto the runtime type action", () => {
    let lastAction: UiDriverActionRequest | undefined;
    let value = "";

    registerElement({
      elementId: "input",
      testID: "login.email",
      kind: "text-input",
      capabilities: createCapabilityMap({
        type: createSupportedCapability("type"),
      }),
      getSnapshot: () =>
        createElementSnapshot({
          elementId: "input",
          testID: "login.email",
          kind: "text-input",
          state: {
            value,
            empty: value.length === 0,
          },
        }),
      perform: (action) => {
        lastAction = action;

        if (action.action === "type") {
          value = action.value;
        }

        return createActionResult({
          action: action.action,
          elementId: "input",
          testID: "login.email",
          kind: "text-input",
        });
      },
    });

    const target: UiDriverTargetInput = {
      selector: {
        mode: "exact",
        value: "login.email",
      },
    };

    const typeResult = typeText({
      ...target,
      text: "hello@example.com",
    });

    expect(typeResult.resolution).toBe("resolved");
    expect(lastAction).toEqual({
      action: "type",
      value: "hello@example.com",
    });
    expect(typeResult.feedback).toEqual({
      target: {
        before: createElementSnapshot({
          elementId: "input",
          testID: "login.email",
          kind: "text-input",
          state: {
            value: "",
            empty: true,
          },
        }),
        after: createElementSnapshot({
          elementId: "input",
          testID: "login.email",
          kind: "text-input",
          state: {
            value: "hello@example.com",
            empty: false,
          },
        }),
      },
      changedElements: [],
    });
    expect(typeResult.result?.feedback).toEqual(typeResult.feedback);
    expect(typeResult.matches[0]?.snapshot).toEqual(
      createElementSnapshot({
        elementId: "input",
        testID: "login.email",
        kind: "text-input",
        state: {
          value: "hello@example.com",
          empty: false,
        },
      }),
    );

    const clearResult = clearText(target);

    expect(clearResult.resolution).toBe("resolved");
    expect(clearResult.message).toContain("Cleared text");
    expect(lastAction).toEqual({
      action: "type",
      value: "",
    });
    expect(clearResult.feedback.target.before?.state).toEqual({
      value: "hello@example.com",
      empty: false,
    });
    expect(clearResult.feedback.target.after?.state).toEqual({
      value: "",
      empty: true,
    });
  });

  test("getElement returns resolved details and helpers expose runtime metadata", () => {
    const capabilities = createCapabilityMap({
      press: createSupportedCapability("press"),
      focus: createSupportedCapability("focus"),
    });

    registerElement({
      elementId: "button",
      testID: "login.submit",
      kind: "pressable",
      capabilities,
    });

    expect(getElement("button")).toMatchObject({
      status: "resolved",
      matchedCount: 1,
      message: 'Resolved "login.submit" (button) by elementId.',
      element: {
        elementId: "button",
        testID: "login.submit",
        kind: "pressable",
        duplicateTestIdCount: 1,
        hasDuplicateTestId: false,
        snapshot: null,
        actionability: {
          press: {
            action: "press",
            supported: true,
            status: "actionable",
            reason: "available",
          },
          focus: {
            action: "focus",
            supported: true,
            status: "actionable",
            reason: "available",
          },
        },
      },
    });
    expect(getElement("button").element?.mountOrder).toBeGreaterThan(0);

    expect(listCapabilities()).toMatchObject({
      pluginId: "@rozenite-ui-driver/plugin",
      selectorModes: ["exact", "contains", "regex"],
      actionTools: ["press", "type-text", "clear-text", "focus", "blur"],
      readOnlyTools: [
        "find-elements",
        "get-element",
        "list-capabilities",
        "get-runtime-status",
        "get-changes-since",
      ],
    });

    expect(getRuntimeStatus()).toEqual({
      pluginId: "@rozenite-ui-driver/plugin",
      ready: true,
      currentRevision: 0,
      registeredElementCount: 1,
      uniqueTestIdCount: 1,
      registeredTestIds: ["login.submit"],
      duplicateTestIds: [],
      selectorModes: ["exact", "contains", "regex"],
      toolNames: [
        "find-elements",
        "get-element",
        "press",
        "type-text",
        "clear-text",
        "focus",
        "blur",
        "list-capabilities",
        "get-runtime-status",
        "get-changes-since",
      ],
      message: "UI-driver runtime has 1 registered element.",
    });
  });

  test("findElements exposes read-only text snapshots for inspection", () => {
    registerElement({
      elementId: "status",
      testID: "login.status",
      kind: "text",
      capabilities: createCapabilityMap({}),
      getSnapshot: () =>
        createElementSnapshot({
          elementId: "status",
          testID: "login.status",
          kind: "text",
          state: {
            empty: false,
            textLength: 7,
          },
          feedback: {
            text: "Invalid",
            segments: ["Invalid"],
          },
        }),
    });

    expect(
      findElements({
        mode: "exact",
        value: "login.status",
      }),
    ).toMatchObject({
      status: "matched",
      count: 1,
      matches: [
        {
          elementId: "status",
          testID: "login.status",
          kind: "text",
          actionability: {
            press: {
              status: "unsupported",
              reason: "unsupported-element",
            },
            "type-text": {
              status: "unsupported",
              reason: "unsupported-element",
            },
            "clear-text": {
              status: "unsupported",
              reason: "unsupported-element",
            },
          },
          snapshot: {
            feedback: {
              text: "Invalid",
              segments: ["Invalid"],
            },
            state: {
              empty: false,
              textLength: 7,
            },
          },
        },
      ],
    });
  });
});
