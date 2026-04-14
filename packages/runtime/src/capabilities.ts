export type UiDriverActionName = "press" | "type" | "focus" | "blur";

export type UiDriverCapabilityReason =
  | "available"
  | "disabled"
  | "missing-handler"
  | "missing-ref"
  | "not-editable"
  | "unsupported-element"
  | "unmounted";

export type UiDriverElementKind =
  | "pressable"
  | "touchable-opacity"
  | "touchable-highlight"
  | "touchable-without-feedback"
  | "text"
  | "text-input"
  | "switch";

export type UiDriverSnapshotPrimitive = string | number | boolean | null;

export type UiDriverSnapshotValue =
  | UiDriverSnapshotPrimitive
  | readonly UiDriverSnapshotValue[]
  | {
      readonly [key: string]: UiDriverSnapshotValue;
    };

export type UiDriverSnapshotRecord = Readonly<Record<string, UiDriverSnapshotValue>>;

export interface UiDriverElementSnapshot {
  readonly schema: "rozenite-ui-driver.element-snapshot.v1";
  readonly elementId: string;
  readonly testID: string;
  readonly kind: UiDriverElementKind;
  readonly props: UiDriverSnapshotRecord;
  readonly state: UiDriverSnapshotRecord;
  readonly feedback: UiDriverSnapshotRecord;
}

export interface UiDriverActionFeedbackTarget {
  readonly before: UiDriverElementSnapshot | null;
  readonly after: UiDriverElementSnapshot | null;
}

export interface UiDriverActionFeedback {
  readonly target: UiDriverActionFeedbackTarget;
  readonly changedElements: readonly UiDriverElementSnapshot[];
}

export interface UiDriverActionFeedbackInput {
  readonly target?: Partial<UiDriverActionFeedbackTarget>;
  readonly changedElements?: readonly UiDriverElementSnapshot[];
}

export type UiDriverActionRequest =
  | { readonly action: "press" }
  | { readonly action: "focus" }
  | { readonly action: "blur" }
  | { readonly action: "type"; readonly value: string };

export interface UiDriverCapabilityDescriptor<
  Name extends UiDriverActionName = UiDriverActionName,
> {
  readonly action: Name;
  readonly supported: boolean;
  readonly reason: UiDriverCapabilityReason;
}

export type UiDriverCapabilityMap = Readonly<
  Record<UiDriverActionName, UiDriverCapabilityDescriptor>
>;

export type UiDriverActionStatus = "performed" | "unsupported" | "blocked";

export interface UiDriverActionResult {
  readonly action: UiDriverActionName;
  readonly status: UiDriverActionStatus;
  readonly elementId: string;
  readonly testID: string;
  readonly kind: UiDriverElementKind | "unknown";
  readonly reason?: UiDriverCapabilityReason;
  readonly feedback: UiDriverActionFeedback;
}

export function createElementSnapshot(
  params: Omit<UiDriverElementSnapshot, "schema" | "props" | "state" | "feedback"> & {
    readonly props?: UiDriverSnapshotRecord;
    readonly state?: UiDriverSnapshotRecord;
    readonly feedback?: UiDriverSnapshotRecord;
  },
): UiDriverElementSnapshot {
  return {
    schema: "rozenite-ui-driver.element-snapshot.v1",
    elementId: params.elementId,
    testID: params.testID,
    kind: params.kind,
    props: params.props ?? {},
    state: params.state ?? {},
    feedback: params.feedback ?? {},
  };
}

export function createActionFeedback(
  params: UiDriverActionFeedbackInput = {},
): UiDriverActionFeedback {
  return {
    target: {
      before: params.target?.before ?? null,
      after: params.target?.after ?? null,
    },
    changedElements: params.changedElements ?? [],
  };
}

export function createSupportedCapability<Name extends UiDriverActionName>(
  action: Name,
): UiDriverCapabilityDescriptor<Name> {
  return {
    action,
    supported: true,
    reason: "available",
  };
}

export function createUnsupportedCapability<Name extends UiDriverActionName>(
  action: Name,
  reason: Exclude<UiDriverCapabilityReason, "available">,
): UiDriverCapabilityDescriptor<Name> {
  return {
    action,
    supported: false,
    reason,
  };
}

export function createCapabilityMap(
  overrides: Partial<UiDriverCapabilityMap>,
): UiDriverCapabilityMap {
  return {
    press: overrides.press ?? createUnsupportedCapability("press", "unsupported-element"),
    type: overrides.type ?? createUnsupportedCapability("type", "unsupported-element"),
    focus: overrides.focus ?? createUnsupportedCapability("focus", "unsupported-element"),
    blur: overrides.blur ?? createUnsupportedCapability("blur", "unsupported-element"),
  };
}

export function createActionResult(
  params: Omit<UiDriverActionResult, "status" | "feedback"> & {
    readonly status?: UiDriverActionStatus;
    readonly feedback?: UiDriverActionFeedbackInput;
  },
): UiDriverActionResult {
  return {
    ...params,
    status: params.status ?? "performed",
    feedback: createActionFeedback(params.feedback),
  };
}
