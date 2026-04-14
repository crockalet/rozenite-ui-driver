import { expect, test } from "bun:test";

import {
  createCapabilityMap,
  createSupportedCapability,
  createUnsupportedCapability,
} from "./capabilities";
import {
  UiDriverRegistry,
  resetUiDriverRegistryForTests,
} from "./registry";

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
    perform: (action) => ({
      action: action.action,
      elementId: "element-1",
      testID: "shared-id",
      kind: "pressable",
      status: "performed",
    }),
  });

  registry.upsert({
    elementId: "element-2",
    testID: "shared-id",
    kind: "pressable",
    capabilities: createCapabilityMap({
      press: createSupportedCapability("press"),
    }),
    perform: (action) => ({
      action: action.action,
      elementId: "element-2",
      testID: "shared-id",
      kind: "pressable",
      status: "performed",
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
    perform: (action) => ({
      action: action.action,
      elementId: "element-1",
      testID: "old-id",
      kind: "pressable",
      status: "performed",
    }),
  });

  registry.upsert({
    elementId: "element-1",
    testID: "new-id",
    kind: "pressable",
    capabilities: createCapabilityMap({
      press: createSupportedCapability("press"),
    }),
    perform: (action) => ({
      action: action.action,
      elementId: "element-1",
      testID: "new-id",
      kind: "pressable",
      status: "performed",
    }),
  });

  const [entry] = registry.getByTestId("new-id");
  expect(entry?.mountOrder).toBe(1);
  expect(registry.getByTestId("old-id")).toHaveLength(0);
});

test("registry returns blocked results when capabilities deny an action", () => {
  resetUiDriverRegistryForTests();
  const registry = new UiDriverRegistry();

  registry.upsert({
    elementId: "element-1",
    testID: "field",
    kind: "text-input",
    capabilities: createCapabilityMap({
      type: createUnsupportedCapability("type", "not-editable"),
    }),
    perform: (action) => ({
      action: action.action,
      elementId: "element-1",
      testID: "field",
      kind: "text-input",
      status: "performed",
    }),
  });

  expect(registry.performAction("element-1", { action: "type", value: "hello" })).toEqual(
    {
      action: "type",
      elementId: "element-1",
      testID: "field",
      kind: "text-input",
      status: "blocked",
      reason: "not-editable",
    },
  );
});

