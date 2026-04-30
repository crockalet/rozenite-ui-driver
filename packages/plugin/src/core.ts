import type { AgentTool } from "@rozenite/agent-bridge";
import {
  createActionFeedback,
  type UiDriverActionFeedback,
  type UiDriverActionRequest,
  type UiDriverActionResult,
  type UiDriverCapabilityDescriptor,
  type UiDriverCapabilityMap,
  type UiDriverCapabilityReason,
  type UiDriverElementKind,
  type UiDriverElementSnapshot,
} from "@rozenite-ui-driver/runtime/capabilities";
import {
  getUiDriverRegistry,
  type UiDriverRegistryChange,
  type UiDriverRegistry,
  type UiDriverRegistryEntry,
} from "@rozenite-ui-driver/runtime/registry";

export const ROZENITE_UI_DRIVER_PLUGIN_ID = "@rozenite-ui-driver/plugin";
export const UI_DRIVER_SELECTOR_MODES = ["exact", "contains", "regex"] as const;

const BLOCKED_REASONS = new Set<UiDriverCapabilityReason>([
  "disabled",
  "missing-ref",
  "not-editable",
  "unmounted",
]);

export type UiDriverSelectorMode = (typeof UI_DRIVER_SELECTOR_MODES)[number];
export type UiDriverRequestedAction = "press" | "type-text" | "clear-text" | "focus" | "blur";
export type UiDriverResolutionStatus = "resolved" | "not-found" | "ambiguous";
export type UiDriverActionabilityStatus = "actionable" | "blocked" | "unsupported";

export interface UiDriverSelector {
  readonly mode: UiDriverSelectorMode;
  readonly value: string;
}

export interface UiDriverElementActionabilityDescriptor {
  readonly action: UiDriverRequestedAction;
  readonly supported: boolean;
  readonly status: UiDriverActionabilityStatus;
  readonly reason?: UiDriverCapabilityReason;
}

export interface UiDriverElementActionability {
  readonly press: UiDriverElementActionabilityDescriptor;
  readonly "type-text": UiDriverElementActionabilityDescriptor;
  readonly "clear-text": UiDriverElementActionabilityDescriptor;
  readonly focus: UiDriverElementActionabilityDescriptor;
  readonly blur: UiDriverElementActionabilityDescriptor;
}

export interface UiDriverElementSummary {
  readonly elementId: string;
  readonly testID: string;
  readonly kind: UiDriverElementKind;
  readonly mountOrder: number;
  readonly duplicateTestIdCount: number;
  readonly hasDuplicateTestId: boolean;
  readonly capabilities: UiDriverCapabilityMap;
  readonly actionability: UiDriverElementActionability;
  readonly snapshot: UiDriverElementSnapshot | null;
}

export interface UiDriverRuntimeStatus {
  readonly pluginId: typeof ROZENITE_UI_DRIVER_PLUGIN_ID;
  readonly ready: boolean;
  readonly currentRevision: number;
  readonly registeredElementCount: number;
  readonly uniqueTestIdCount: number;
  readonly registeredTestIds: readonly string[];
  readonly duplicateTestIds: readonly {
    readonly testID: string;
    readonly count: number;
  }[];
  readonly selectorModes: readonly UiDriverSelectorMode[];
  readonly toolNames: readonly string[];
  readonly message: string;
}

export interface UiDriverFoundElementsResult {
  readonly status: "matched" | "not-found";
  readonly selector: UiDriverSelector;
  readonly count: number;
  readonly hasDuplicateMatches: boolean;
  readonly matches: readonly UiDriverElementSummary[];
  readonly message: string;
}

export interface UiDriverElementLookupResult {
  readonly status: UiDriverResolutionStatus;
  readonly element: UiDriverElementSummary | null;
  readonly matchedCount: number;
  readonly matches: readonly UiDriverElementSummary[];
  readonly message: string;
}

export type UiDriverTargetInput =
  | {
      readonly elementId: string;
      readonly selector?: never;
    }
  | {
      readonly selector: UiDriverSelector;
      readonly elementId?: never;
    };

export interface UiDriverActionToolResult {
  readonly requestedAction: UiDriverRequestedAction;
  readonly resolution: UiDriverResolutionStatus;
  readonly currentRevision: number;
  readonly matchedCount: number;
  readonly matches: readonly UiDriverElementSummary[];
  readonly feedback: UiDriverActionFeedback;
  readonly result?: UiDriverActionResult;
  readonly message: string;
}

export interface UiDriverCapabilitiesResult {
  readonly resolution: UiDriverResolutionStatus;
  readonly matchedCount: number;
  readonly matches: readonly UiDriverElementSummary[];
  readonly capabilities?: UiDriverCapabilityMap;
  readonly message: string;
}

export interface UiDriverCapabilityListingResult {
  readonly pluginId: typeof ROZENITE_UI_DRIVER_PLUGIN_ID;
  readonly selectorModes: readonly UiDriverSelectorMode[];
  readonly tools: readonly {
    readonly name: string;
    readonly description: string;
  }[];
  readonly actionTools: readonly UiDriverRequestedAction[];
  readonly readOnlyTools: readonly string[];
}

export interface UiDriverChangesSinceResult {
  readonly sinceRevision: number;
  readonly currentRevision: number;
  readonly changeCount: number;
  readonly changes: readonly UiDriverRegistryChange[];
  readonly message: string;
}

export interface UiDriverPluginMetadata {
  readonly packageName: "@rozenite-ui-driver/plugin";
  readonly pluginId: typeof ROZENITE_UI_DRIVER_PLUGIN_ID;
  readonly status: "ready";
  readonly toolCount: number;
  readonly tools: readonly AgentTool[];
}

const selectorSchema: AgentTool["inputSchema"] = {
  type: "object",
  additionalProperties: false,
  properties: {
    mode: {
      type: "string",
      enum: [...UI_DRIVER_SELECTOR_MODES],
      description:
        "Selector mode. exact matches the whole testID, contains matches substrings, regex uses a JavaScript regular expression.",
    },
    value: {
      type: "string",
      description: "testID selector value.",
    },
  },
  required: ["mode", "value"],
};

const targetSchema: AgentTool["inputSchema"] = {
  type: "object",
  additionalProperties: false,
  properties: {
    elementId: {
      type: "string",
      description: "Stable runtime element ID returned by find-elements or get-element.",
    },
    selector: selectorSchema,
  },
  oneOf: [{ required: ["elementId"] }, { required: ["selector"] }],
};

const typeTextSchema: AgentTool["inputSchema"] = {
  type: "object",
  additionalProperties: false,
  properties: {
    elementId: {
      type: "string",
      description: "Stable runtime element ID returned by find-elements or get-element.",
    },
    selector: selectorSchema,
    text: {
      type: "string",
      description: "Text to send to the selected input.",
    },
  },
  required: ["text"],
  oneOf: [{ required: ["elementId"] }, { required: ["selector"] }],
};

const changesSinceSchema: AgentTool["inputSchema"] = {
  type: "object",
  additionalProperties: false,
  properties: {
    sinceRevision: {
      type: "integer",
      minimum: 0,
      description: "Return registry changes recorded after this revision.",
    },
  },
  required: ["sinceRevision"],
};

export const findElementsTool: AgentTool = {
  name: "find-elements",
  description:
    "Find registered runtime elements by testID selector. Returns every match with duplicate and actionability details.",
  inputSchema: selectorSchema,
};

export const getElementTool: AgentTool = {
  name: "get-element",
  description:
    "Resolve a single runtime element by stable elementId. Use find-elements first when you only know a testID.",
  inputSchema: {
    type: "object",
    additionalProperties: false,
    properties: {
      elementId: {
        type: "string",
      },
    },
    required: ["elementId"],
  },
};

export const pressTool: AgentTool = {
  name: "press",
  description:
    "Press a uniquely resolved runtime element by stable elementId or selector. Refuses to act on duplicate matches.",
  inputSchema: targetSchema,
};

export const typeTextTool: AgentTool = {
  name: "type-text",
  description:
    "Type text into a uniquely resolved runtime element by elementId or selector. Refuses to act on duplicate matches.",
  inputSchema: typeTextSchema,
};

export const clearTextTool: AgentTool = {
  name: "clear-text",
  description: "Clear a uniquely resolved runtime element by elementId or selector.",
  inputSchema: targetSchema,
};

export const focusTool: AgentTool = {
  name: "focus",
  description: "Focus a uniquely resolved runtime element by elementId or selector.",
  inputSchema: targetSchema,
};

export const blurTool: AgentTool = {
  name: "blur",
  description: "Blur a uniquely resolved runtime element by elementId or selector.",
  inputSchema: targetSchema,
};

export const listCapabilitiesTool: AgentTool = {
  name: "list-capabilities",
  description: "List the UI-driver tool surface, selector modes, and read-only helper tools.",
  inputSchema: {
    type: "object",
    additionalProperties: false,
    properties: {},
  },
};

export const getRuntimeStatusTool: AgentTool = {
  name: "get-runtime-status",
  description: "Return registry-level runtime status for the UI driver.",
  inputSchema: {
    type: "object",
    additionalProperties: false,
    properties: {},
  },
};

export const getChangesSinceTool: AgentTool = {
  name: "get-changes-since",
  description: "Return compact registry deltas recorded after a revision cursor.",
  inputSchema: changesSinceSchema,
};

export const ROZENITE_UI_DRIVER_AGENT_TOOLS = [
  findElementsTool,
  getElementTool,
  pressTool,
  typeTextTool,
  clearTextTool,
  focusTool,
  blurTool,
  listCapabilitiesTool,
  getRuntimeStatusTool,
  getChangesSinceTool,
] as const;

function getRegistry(): UiDriverRegistry {
  return getUiDriverRegistry();
}

function getActionabilityStatus(
  capability: UiDriverCapabilityDescriptor,
): UiDriverActionabilityStatus {
  if (capability.supported) {
    return "actionable";
  }

  return BLOCKED_REASONS.has(capability.reason) ? "blocked" : "unsupported";
}

function toActionabilityDescriptor(
  action: UiDriverRequestedAction,
  capability: UiDriverCapabilityDescriptor,
): UiDriverElementActionabilityDescriptor {
  return {
    action,
    supported: capability.supported,
    status: getActionabilityStatus(capability),
    reason: capability.reason,
  };
}

function toElementSummary(entry: UiDriverRegistryEntry): UiDriverElementSummary {
  const duplicateTestIdCount = getRegistry().getByTestId(entry.testID).length;

  return {
    elementId: entry.elementId,
    testID: entry.testID,
    kind: entry.kind,
    mountOrder: entry.mountOrder,
    duplicateTestIdCount,
    hasDuplicateTestId: duplicateTestIdCount > 1,
    capabilities: entry.capabilities,
    actionability: {
      press: toActionabilityDescriptor("press", entry.capabilities.press),
      "type-text": toActionabilityDescriptor("type-text", entry.capabilities.type),
      "clear-text": toActionabilityDescriptor("clear-text", entry.capabilities.type),
      focus: toActionabilityDescriptor("focus", entry.capabilities.focus),
      blur: toActionabilityDescriptor("blur", entry.capabilities.blur),
    },
    snapshot: entry.getSnapshot(),
  };
}

function createSelectorMatcher(selector: UiDriverSelector): (testID: string) => boolean {
  switch (selector.mode) {
    case "exact":
      return (testID) => testID === selector.value;
    case "contains":
      return (testID) => testID.includes(selector.value);
    case "regex": {
      let pattern: RegExp;

      try {
        pattern = new RegExp(selector.value);
      } catch (error) {
        throw new Error(
          `Invalid regex selector "${selector.value}": ${error instanceof Error ? error.message : String(error)}`,
        );
      }

      return (testID) => pattern.test(testID);
    }
  }
}

function resolveSelector(selector: UiDriverSelector): readonly UiDriverRegistryEntry[] {
  const matcher = createSelectorMatcher(selector);

  return getRegistry()
    .getAll()
    .filter((entry) => matcher(entry.testID));
}

function resolveTarget(input: UiDriverTargetInput): {
  readonly resolution: UiDriverResolutionStatus;
  readonly matches: readonly UiDriverRegistryEntry[];
  readonly entry?: UiDriverRegistryEntry;
  readonly message: string;
} {
  if (typeof input.elementId === "string") {
    const entry = getRegistry().getByElementId(input.elementId);

    if (!entry) {
      return {
        resolution: "not-found",
        matches: [],
        message: `No registered element exists for elementId "${input.elementId}".`,
      };
    }

    return {
      resolution: "resolved",
      matches: [entry],
      entry,
      message: `Resolved "${entry.testID}" (${entry.elementId}) by elementId.`,
    };
  }

  const matches = resolveSelector(input.selector);

  if (matches.length === 0) {
    return {
      resolution: "not-found",
      matches: [],
      message: `No elements matched ${input.selector.mode} selector "${input.selector.value}".`,
    };
  }

  if (matches.length > 1) {
    return {
      resolution: "ambiguous",
      matches,
      message: `${input.selector.mode} selector "${input.selector.value}" matched ${matches.length} elements. Refine the selector or use elementId.`,
    };
  }

  return {
    resolution: "resolved",
    matches,
    entry: matches[0],
    message: `Resolved "${matches[0]?.testID}" (${matches[0]?.elementId}) by ${input.selector.mode} selector "${input.selector.value}".`,
  };
}

function createActionToolResult(params: {
  readonly requestedAction: UiDriverRequestedAction;
  readonly resolution: UiDriverResolutionStatus;
  readonly matches: readonly UiDriverRegistryEntry[];
  readonly result?: UiDriverActionResult;
  readonly message: string;
}): UiDriverActionToolResult {
  return {
    requestedAction: params.requestedAction,
    resolution: params.resolution,
    currentRevision: getRegistry().getRevision(),
    matchedCount: params.matches.length,
    matches: params.matches.map(toElementSummary),
    feedback: params.result?.feedback ?? createActionFeedback(),
    result: params.result,
    message: params.message,
  };
}

function getPerformedMessage(
  action: UiDriverRequestedAction,
  match: UiDriverRegistryEntry,
): string {
  switch (action) {
    case "press":
      return `Pressed "${match.testID}" (${match.elementId}).`;
    case "type-text":
      return `Typed text into "${match.testID}" (${match.elementId}).`;
    case "clear-text":
      return `Cleared text for "${match.testID}" (${match.elementId}).`;
    case "focus":
      return `Focused "${match.testID}" (${match.elementId}).`;
    case "blur":
      return `Blurred "${match.testID}" (${match.elementId}).`;
  }
}

function performAction(params: {
  readonly input: UiDriverTargetInput;
  readonly requestedAction: UiDriverRequestedAction;
  readonly runtimeAction: UiDriverActionRequest;
}): UiDriverActionToolResult {
  const resolved = resolveTarget(params.input);

  if (!resolved.entry) {
    return createActionToolResult({
      requestedAction: params.requestedAction,
      resolution: resolved.resolution,
      matches: resolved.matches,
      message: resolved.message,
    });
  }

  const result = getRegistry().performAction(resolved.entry.elementId, params.runtimeAction);
  const reasonSuffix = result.reason ? `: ${result.reason}.` : ".";

  return createActionToolResult({
    requestedAction: params.requestedAction,
    resolution: "resolved",
    matches: resolved.matches,
    result,
    message:
      result.status === "performed"
        ? getPerformedMessage(params.requestedAction, resolved.entry)
        : result.status === "blocked"
          ? `Cannot ${params.requestedAction} "${resolved.entry.testID}" (${resolved.entry.elementId})${reasonSuffix}`
          : `"${resolved.entry.testID}" (${resolved.entry.elementId}) does not support ${params.requestedAction}${reasonSuffix}`,
  });
}

export function getRuntimeStatus(): UiDriverRuntimeStatus {
  const entries = getRegistry().getAll();
  const testIdCounts = new Map<string, number>();

  for (const entry of entries) {
    testIdCounts.set(entry.testID, (testIdCounts.get(entry.testID) ?? 0) + 1);
  }

  return {
    pluginId: ROZENITE_UI_DRIVER_PLUGIN_ID,
    ready: entries.length > 0,
    currentRevision: getRegistry().getRevision(),
    registeredElementCount: entries.length,
    uniqueTestIdCount: testIdCounts.size,
    registeredTestIds: [...testIdCounts.keys()],
    duplicateTestIds: [...testIdCounts.entries()]
      .filter(([, count]) => count > 1)
      .map(([testID, count]) => ({ testID, count })),
    selectorModes: UI_DRIVER_SELECTOR_MODES,
    toolNames: ROZENITE_UI_DRIVER_AGENT_TOOLS.map((tool) => tool.name),
    message:
      entries.length === 0
        ? "UI-driver runtime is available but has no registered elements yet."
        : `UI-driver runtime has ${entries.length} registered element${entries.length === 1 ? "" : "s"}.`,
  };
}

export function findElements(selector: UiDriverSelector): UiDriverFoundElementsResult {
  const matches = resolveSelector(selector).map(toElementSummary);

  return {
    status: matches.length === 0 ? "not-found" : "matched",
    selector,
    count: matches.length,
    hasDuplicateMatches: matches.length > 1,
    matches,
    message:
      matches.length === 0
        ? `No elements matched ${selector.mode} selector "${selector.value}".`
        : `${selector.mode} selector "${selector.value}" matched ${matches.length} element${matches.length === 1 ? "" : "s"}${matches.length > 1 ? ". Refine the selector or use elementId to act on one match." : "."}`,
  };
}

export function getElement(elementId: string): UiDriverElementLookupResult {
  const entry = getRegistry().getByElementId(elementId);

  if (!entry) {
    return {
      status: "not-found",
      element: null,
      matchedCount: 0,
      matches: [],
      message: `No registered element exists for elementId "${elementId}".`,
    };
  }

  const element = toElementSummary(entry);
  return {
    status: "resolved",
    element,
    matchedCount: 1,
    matches: [element],
    message: `Resolved "${entry.testID}" (${entry.elementId}) by elementId.`,
  };
}

export function listCapabilities(): UiDriverCapabilityListingResult {
  return {
    pluginId: ROZENITE_UI_DRIVER_PLUGIN_ID,
    selectorModes: UI_DRIVER_SELECTOR_MODES,
    tools: ROZENITE_UI_DRIVER_AGENT_TOOLS.map((tool) => ({
      name: tool.name,
      description: tool.description ?? "",
    })),
    actionTools: ["press", "type-text", "clear-text", "focus", "blur"],
    readOnlyTools: [
      "find-elements",
      "get-element",
      "list-capabilities",
      "get-runtime-status",
      "get-changes-since",
    ],
  };
}

export function getChangesSince(input: {
  readonly sinceRevision: number;
}): UiDriverChangesSinceResult {
  const sinceRevision = Math.max(0, Math.trunc(input.sinceRevision));
  const currentRevision = getRegistry().getRevision();
  const changes = getRegistry().getChangesSince(sinceRevision);

  return {
    sinceRevision,
    currentRevision,
    changeCount: changes.length,
    changes,
    message:
      changes.length === 0
        ? `No registry changes recorded after revision ${sinceRevision}.`
        : `Found ${changes.length} registry change${changes.length === 1 ? "" : "s"} after revision ${sinceRevision}.`,
  };
}

export function press(input: UiDriverTargetInput): UiDriverActionToolResult {
  return performAction({
    input,
    requestedAction: "press",
    runtimeAction: { action: "press" },
  });
}

export function typeText(
  input: UiDriverTargetInput & {
    readonly text: string;
  },
): UiDriverActionToolResult {
  return performAction({
    input,
    requestedAction: "type-text",
    runtimeAction: {
      action: "type",
      value: input.text,
    },
  });
}

export function clearText(input: UiDriverTargetInput): UiDriverActionToolResult {
  return performAction({
    input,
    requestedAction: "clear-text",
    runtimeAction: {
      action: "type",
      value: "",
    },
  });
}

export function focus(input: UiDriverTargetInput): UiDriverActionToolResult {
  return performAction({
    input,
    requestedAction: "focus",
    runtimeAction: { action: "focus" },
  });
}

export function blur(input: UiDriverTargetInput): UiDriverActionToolResult {
  return performAction({
    input,
    requestedAction: "blur",
    runtimeAction: { action: "blur" },
  });
}

export function createRozeniteUiDriverPlugin(): UiDriverPluginMetadata {
  return {
    packageName: "@rozenite-ui-driver/plugin",
    pluginId: ROZENITE_UI_DRIVER_PLUGIN_ID,
    status: "ready",
    toolCount: ROZENITE_UI_DRIVER_AGENT_TOOLS.length,
    tools: ROZENITE_UI_DRIVER_AGENT_TOOLS,
  };
}
