import { expect, test } from "bun:test";
import * as React from "react";

import { createCapabilityMap, createElementSnapshot } from "./capabilities";
import { collectReadOnlyTextSegments, createTextSnapshot } from "./readonly-core";
import { UiDriverRegistry, resetUiDriverRegistryForTests } from "./registry";

test("collectReadOnlyTextSegments flattens nested text content", () => {
  expect(
    collectReadOnlyTextSegments([
      "Status: ",
      React.createElement(React.Fragment, null, "Sync", React.createElement("span", null, "ing")),
      null,
      false,
      3,
    ]),
  ).toEqual(["Status: ", "Sync", "ing", "3"]);
});

test("createTextSnapshot builds a serializable read-only payload", () => {
  expect(
    createTextSnapshot("text-1", {
      testID: "status.label",
      accessibilityLabel: "Sync status",
      numberOfLines: 1,
      selectable: true,
      children: ["Sync", React.createElement(React.Fragment, null, "ing…")],
    }),
  ).toEqual(
    createElementSnapshot({
      elementId: "text-1",
      testID: "status.label",
      kind: "text",
      props: {
        accessibilityLabel: "Sync status",
        disabled: false,
        ellipsizeMode: null,
        numberOfLines: 1,
        selectable: true,
      },
      state: {
        empty: false,
        textLength: 8,
      },
      feedback: {
        text: "Syncing…",
        segments: ["Sync", "ing…"],
      },
    }),
  );
});

test("registry returns unsupported action feedback for read-only text snapshots", () => {
  resetUiDriverRegistryForTests();
  const registry = new UiDriverRegistry();
  const snapshot = createTextSnapshot("text-1", {
    testID: "status.label",
    children: "Ready",
  });

  registry.upsert({
    elementId: "text-1",
    testID: "status.label",
    kind: "text",
    capabilities: createCapabilityMap({}),
    getSnapshot: () => snapshot,
    perform: (action) => ({
      action: action.action,
      elementId: "text-1",
      testID: "status.label",
      kind: "text",
      status: "unsupported",
      reason: "unsupported-element",
      feedback: {
        target: {
          before: snapshot,
          after: snapshot,
        },
        changedElements: [],
      },
    }),
  });

  expect(registry.performAction("text-1", { action: "press" })).toEqual({
    action: "press",
    elementId: "text-1",
    testID: "status.label",
    kind: "text",
    status: "unsupported",
    reason: "unsupported-element",
    feedback: {
      target: {
        before: snapshot,
        after: snapshot,
      },
      changedElements: [],
    },
  });
});
