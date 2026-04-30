import { beforeEach, expect, test } from "bun:test";

import {
  createActionResult,
  createCapabilityMap,
  createElementSnapshot,
  createSupportedCapability,
} from "@rozenite-ui-driver/runtime/capabilities";
import {
  getUiDriverRegistry,
  resetUiDriverRegistryForTests,
} from "@rozenite-ui-driver/runtime/registry";

import { press } from "./core";
import { settleActionToolResult } from "./settle-action-feedback";

beforeEach(() => {
  resetUiDriverRegistryForTests();
});

test("settleActionToolResult folds delayed sibling updates into changedElements", async () => {
  const registry = getUiDriverRegistry();
  let enabled = false;
  let status = "Disabled";

  const registerStatus = () => {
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
  };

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

        queueMicrotask(() => {
          status = enabled ? "Enabled" : "Disabled";
          registerStatus();
        });
      }

      return createActionResult({
        action: action.action,
        elementId: "switch",
        testID: "settings.notifications",
        kind: "switch",
      });
    },
  });

  registerStatus();

  const baselineRevision = registry.getRevision();
  const immediateResult = press({
    elementId: "switch",
  });

  expect(immediateResult.feedback.changedElements).toEqual([]);

  const settledResult = await settleActionToolResult(immediateResult, baselineRevision);

  expect(settledResult.currentRevision).toBeGreaterThan(immediateResult.currentRevision);
  expect(settledResult.feedback.changedElements).toEqual([
    createElementSnapshot({
      elementId: "status",
      testID: "settings.notifications.label",
      kind: "text",
      state: {
        empty: false,
        textLength: "Enabled".length,
      },
      feedback: {
        text: "Enabled",
        segments: ["Enabled"],
      },
    }),
  ]);
});
