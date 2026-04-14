import { beforeEach, describe, expect, test } from "bun:test";

import {
  createActionResult,
  createCapabilityMap,
  createSupportedCapability,
  type UiDriverActionRequest,
  type UiDriverActionResult,
  type UiDriverCapabilityMap,
  type UiDriverElementKind,
} from "rozenite-ui-driver-runtime/capabilities";
import {
  getUiDriverRegistry,
  resetUiDriverRegistryForTests,
} from "rozenite-ui-driver-runtime/registry";

import {
  clearText,
  findElements,
  getElement,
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
  readonly perform?: (action: UiDriverActionRequest) => UiDriverActionResult;
}): void {
  getUiDriverRegistry().upsert({
    elementId: params.elementId,
    testID: params.testID,
    kind: params.kind,
    capabilities: params.capabilities,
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
      message:
        'exact selector "login.submit.primary" matched 1 element.',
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

  test("typeText and clearText map onto the runtime type action", () => {
    let lastAction: UiDriverActionRequest | undefined;

    registerElement({
      elementId: "input",
      testID: "login.email",
      kind: "text-input",
      capabilities: createCapabilityMap({
        type: createSupportedCapability("type"),
      }),
      perform: (action) => {
        lastAction = action;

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

    const clearResult = clearText(target);

    expect(clearResult.resolution).toBe("resolved");
    expect(clearResult.message).toContain("Cleared text");
    expect(lastAction).toEqual({
      action: "type",
      value: "",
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
      ],
    });

    expect(getRuntimeStatus()).toEqual({
      pluginId: "@rozenite-ui-driver/plugin",
      ready: true,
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
      ],
      message: "UI-driver runtime has 1 registered element.",
    });
  });
});
