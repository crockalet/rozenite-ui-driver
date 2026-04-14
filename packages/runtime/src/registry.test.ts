import { expect, test } from "bun:test";

import {
  createActionResult,
  createCapabilityMap,
  createElementSnapshot,
  createSupportedCapability,
  createUnsupportedCapability,
} from "./capabilities";
import { UiDriverRegistry, resetUiDriverRegistryForTests } from "./registry";

test("registry keeps duplicate testID matches in mount order", () => {
  resetUiDriverRegistryForTests();
  const registry = new UiDriverRegistry();

  registry.upsert({
    elementId: "element-1",
    testID: "shared-id",
    kind: "pressable",
    capabilities: createCapabilityMap({
      press: createSupportedCapability("press"),
    }),
    getSnapshot: () => null,
    perform: (action) =>
      createActionResult({
        action: action.action,
        elementId: "element-1",
        testID: "shared-id",
        kind: "pressable",
      }),
  });

  registry.upsert({
    elementId: "element-2",
    testID: "shared-id",
    kind: "pressable",
    capabilities: createCapabilityMap({
      press: createSupportedCapability("press"),
    }),
    getSnapshot: () => null,
    perform: (action) =>
      createActionResult({
        action: action.action,
        elementId: "element-2",
        testID: "shared-id",
        kind: "pressable",
      }),
  });

  expect(registry.getByTestId("shared-id").map((entry) => entry.elementId)).toEqual([
    "element-1",
    "element-2",
  ]);
});

test("registry preserves mount order when an element is updated", () => {
  resetUiDriverRegistryForTests();
  const registry = new UiDriverRegistry();

  registry.upsert({
    elementId: "element-1",
    testID: "old-id",
    kind: "pressable",
    capabilities: createCapabilityMap({
      press: createSupportedCapability("press"),
    }),
    getSnapshot: () => null,
    perform: (action) =>
      createActionResult({
        action: action.action,
        elementId: "element-1",
        testID: "old-id",
        kind: "pressable",
      }),
  });

  registry.upsert({
    elementId: "element-1",
    testID: "new-id",
    kind: "pressable",
    capabilities: createCapabilityMap({
      press: createSupportedCapability("press"),
    }),
    getSnapshot: () => null,
    perform: (action) =>
      createActionResult({
        action: action.action,
        elementId: "element-1",
        testID: "new-id",
        kind: "pressable",
      }),
  });

  const [entry] = registry.getByTestId("new-id");
  expect(entry?.mountOrder).toBe(1);
  expect(registry.getByTestId("old-id")).toHaveLength(0);
});

test("registry returns blocked results when capabilities deny an action", () => {
  resetUiDriverRegistryForTests();
  const registry = new UiDriverRegistry();
  const snapshot = createElementSnapshot({
    elementId: "element-1",
    testID: "field",
    kind: "text-input",
    props: {
      editable: false,
    },
    state: {
      value: "locked",
    },
    feedback: {
      type: "not-editable",
    },
  });

  registry.upsert({
    elementId: "element-1",
    testID: "field",
    kind: "text-input",
    capabilities: createCapabilityMap({
      type: createUnsupportedCapability("type", "not-editable"),
    }),
    getSnapshot: () => snapshot,
    perform: (action) =>
      createActionResult({
        action: action.action,
        elementId: "element-1",
        testID: "field",
        kind: "text-input",
      }),
  });

  expect(registry.performAction("element-1", { action: "type", value: "hello" })).toEqual({
    action: "type",
    elementId: "element-1",
    testID: "field",
    kind: "text-input",
    status: "blocked",
    reason: "not-editable",
    feedback: {
      target: {
        before: snapshot,
        after: snapshot,
      },
      changedElements: [],
    },
  });
});

test("registry exposes snapshots and captures target feedback around actions", () => {
  resetUiDriverRegistryForTests();
  const registry = new UiDriverRegistry();
  let value = "before";

  registry.upsert({
    elementId: "element-1",
    testID: "field",
    kind: "text-input",
    capabilities: createCapabilityMap({
      type: createSupportedCapability("type"),
    }),
    getSnapshot: () =>
      createElementSnapshot({
        elementId: "element-1",
        testID: "field",
        kind: "text-input",
        state: {
          value,
        },
      }),
    perform: (action) => {
      if (action.action === "type") {
        value = action.value;
      }

      return createActionResult({
        action: action.action,
        elementId: "element-1",
        testID: "field",
        kind: "text-input",
      });
    },
  });

  expect(registry.getByElementId("element-1")?.getSnapshot()).toEqual(
    createElementSnapshot({
      elementId: "element-1",
      testID: "field",
      kind: "text-input",
      state: {
        value: "before",
      },
    }),
  );

  expect(registry.performAction("element-1", { action: "type", value: "after" })).toEqual(
    createActionResult({
      action: "type",
      elementId: "element-1",
      testID: "field",
      kind: "text-input",
      feedback: {
        target: {
          before: createElementSnapshot({
            elementId: "element-1",
            testID: "field",
            kind: "text-input",
            state: {
              value: "before",
            },
          }),
          after: createElementSnapshot({
            elementId: "element-1",
            testID: "field",
            kind: "text-input",
            state: {
              value: "after",
            },
          }),
        },
      },
    }),
  );
});

test("registry preserves read-only snapshots when actions are unsupported", () => {
  resetUiDriverRegistryForTests();
  const registry = new UiDriverRegistry();
  const snapshot = createElementSnapshot({
    elementId: "element-1",
    testID: "status.label",
    kind: "text",
    state: {
      empty: false,
      textLength: 5,
    },
    feedback: {
      text: "Ready",
      segments: ["Ready"],
    },
  });

  registry.upsert({
    elementId: "element-1",
    testID: "status.label",
    kind: "text",
    capabilities: createCapabilityMap({}),
    getSnapshot: () => snapshot,
    perform: (action) =>
      createActionResult({
        action: action.action,
        elementId: "element-1",
        testID: "status.label",
        kind: "text",
        status: "unsupported",
        reason: "unsupported-element",
      }),
  });

  expect(registry.performAction("element-1", { action: "press" })).toEqual(
    createActionResult({
      action: "press",
      elementId: "element-1",
      testID: "status.label",
      kind: "text",
      status: "unsupported",
      reason: "unsupported-element",
      feedback: {
        target: {
          before: snapshot,
          after: snapshot,
        },
      },
    }),
  );
});

test("registry tracks revisioned cross-element deltas after actions", () => {
  resetUiDriverRegistryForTests();
  const registry = new UiDriverRegistry();
  let enabled = false;
  let status = "Disabled";

  registry.upsert({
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
        state: {
          value: enabled,
        },
      }),
    perform: (action) => {
      if (action.action === "press") {
        enabled = !enabled;
        status = enabled ? "Enabled" : "Disabled";
      }

      return createActionResult({
        action: action.action,
        elementId: "switch",
        testID: "settings.notifications",
        kind: "switch",
      });
    },
  });

  registry.upsert({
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
    perform: (action) =>
      createActionResult({
        action: action.action,
        elementId: "status",
        testID: "settings.notifications.label",
        kind: "text",
        status: "unsupported",
        reason: "unsupported-element",
      }),
  });

  const baselineRevision = registry.getRevision();

  expect(registry.performAction("switch", { action: "press" })).toEqual(
    createActionResult({
      action: "press",
      elementId: "switch",
      testID: "settings.notifications",
      kind: "switch",
      feedback: {
        target: {
          before: createElementSnapshot({
            elementId: "switch",
            testID: "settings.notifications",
            kind: "switch",
            state: {
              value: false,
            },
          }),
          after: createElementSnapshot({
            elementId: "switch",
            testID: "settings.notifications",
            kind: "switch",
            state: {
              value: true,
            },
          }),
        },
        changedElements: [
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
        ],
      },
    }),
  );

  expect(registry.getRevision()).toBe(baselineRevision + 1);
  expect(registry.getChangesSince(baselineRevision)).toEqual([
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
        state: {
          value: false,
        },
      }),
      after: createElementSnapshot({
        elementId: "switch",
        testID: "settings.notifications",
        kind: "switch",
        state: {
          value: true,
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
  ]);
});

test("registry exposes removal deltas from revision cursors", () => {
  resetUiDriverRegistryForTests();
  const registry = new UiDriverRegistry();
  const snapshot = createElementSnapshot({
    elementId: "status",
    testID: "login.status",
    kind: "text",
    state: {
      empty: false,
      textLength: 5,
    },
    feedback: {
      text: "Ready",
      segments: ["Ready"],
    },
  });

  registry.upsert({
    elementId: "status",
    testID: "login.status",
    kind: "text",
    capabilities: createCapabilityMap({}),
    getSnapshot: () => snapshot,
    perform: (action) =>
      createActionResult({
        action: action.action,
        elementId: "status",
        testID: "login.status",
        kind: "text",
      }),
  });

  const baselineRevision = registry.getRevision();
  registry.remove("status");

  expect(registry.getChangesSince(baselineRevision)).toEqual([
    {
      revision: baselineRevision + 1,
      change: "removed",
      elementId: "status",
      testID: "login.status",
      kind: "text",
      before: snapshot,
      after: null,
    },
  ]);
});
