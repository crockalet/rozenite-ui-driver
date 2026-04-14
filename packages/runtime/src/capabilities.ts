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
  | "text-input"
  | "switch";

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
}

export function createSupportedCapability<
  Name extends UiDriverActionName,
>(action: Name): UiDriverCapabilityDescriptor<Name> {
  return {
    action,
    supported: true,
    reason: "available",
  };
}

export function createUnsupportedCapability<
  Name extends UiDriverActionName,
>(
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
    press:
      overrides.press ??
      createUnsupportedCapability("press", "unsupported-element"),
    type:
      overrides.type ?? createUnsupportedCapability("type", "unsupported-element"),
    focus:
      overrides.focus ??
      createUnsupportedCapability("focus", "unsupported-element"),
    blur:
      overrides.blur ?? createUnsupportedCapability("blur", "unsupported-element"),
  };
}

export function createActionResult(
  params: Omit<UiDriverActionResult, "status"> & {
    readonly status?: UiDriverActionStatus;
  },
): UiDriverActionResult {
  return {
    ...params,
    status: params.status ?? "performed",
  };
}
