import {
  createActionResult,
  type UiDriverActionRequest,
  type UiDriverActionResult,
  type UiDriverCapabilityMap,
  type UiDriverCapabilityReason,
  type UiDriverElementKind,
} from "./capabilities";

export interface UiDriverRegistryEntry {
  readonly elementId: string;
  readonly testID: string;
  readonly kind: UiDriverElementKind;
  readonly mountOrder: number;
  readonly capabilities: UiDriverCapabilityMap;
  perform(action: UiDriverActionRequest): UiDriverActionResult;
}

export interface UiDriverRegistration {
  readonly elementId: string;
  readonly testID: string;
  readonly kind: UiDriverElementKind;
  readonly capabilities: UiDriverCapabilityMap;
  perform(action: UiDriverActionRequest): UiDriverActionResult;
}

interface UiDriverRegistryRecord extends UiDriverRegistration {
  readonly mountOrder: number;
}

const BLOCKED_REASONS = new Set<UiDriverCapabilityReason>([
  "disabled",
  "missing-ref",
  "not-editable",
  "unmounted",
]);

export class UiDriverRegistry {
  private readonly recordsByElementId = new Map<string, UiDriverRegistryRecord>();

  private readonly recordsByTestId = new Map<
    string,
    Map<string, UiDriverRegistryRecord>
  >();

  private nextMountOrder = 1;

  upsert(registration: UiDriverRegistration): UiDriverRegistryEntry {
    const existing = this.recordsByElementId.get(registration.elementId);
    const mountOrder = existing?.mountOrder ?? this.nextMountOrder++;

    if (existing && existing.testID !== registration.testID) {
      this.deleteFromTestIdBucket(existing.testID, existing.elementId);
    }

    const nextRecord: UiDriverRegistryRecord = {
      ...registration,
      mountOrder,
    };

    this.recordsByElementId.set(nextRecord.elementId, nextRecord);

    const bucket =
      this.recordsByTestId.get(nextRecord.testID) ??
      new Map<string, UiDriverRegistryRecord>();

    bucket.set(nextRecord.elementId, nextRecord);
    this.recordsByTestId.set(nextRecord.testID, bucket);

    return this.createEntry(nextRecord);
  }

  remove(elementId: string): void {
    const existing = this.recordsByElementId.get(elementId);

    if (!existing) {
      return;
    }

    this.recordsByElementId.delete(elementId);
    this.deleteFromTestIdBucket(existing.testID, elementId);
  }

  getByElementId(elementId: string): UiDriverRegistryEntry | undefined {
    const record = this.recordsByElementId.get(elementId);
    return record ? this.createEntry(record) : undefined;
  }

  getByTestId(testID: string): readonly UiDriverRegistryEntry[] {
    const bucket = this.recordsByTestId.get(testID);

    if (!bucket) {
      return [];
    }

    return [...bucket.values()]
      .sort((left, right) => left.mountOrder - right.mountOrder)
      .map((record) => this.createEntry(record));
  }

  getAll(): readonly UiDriverRegistryEntry[] {
    return [...this.recordsByElementId.values()]
      .sort((left, right) => left.mountOrder - right.mountOrder)
      .map((record) => this.createEntry(record));
  }

  performAction(
    elementId: string,
    action: UiDriverActionRequest,
  ): UiDriverActionResult {
    const record = this.recordsByElementId.get(elementId);

    if (!record) {
      return {
        action: action.action,
        elementId,
        testID: "",
        kind: "unknown",
        status: "blocked",
        reason: "unmounted",
      };
    }

    const capability = record.capabilities[action.action];

    if (!capability.supported) {
      return createActionResult({
        action: action.action,
        elementId: record.elementId,
        testID: record.testID,
        kind: record.kind,
        status: BLOCKED_REASONS.has(capability.reason)
          ? "blocked"
          : "unsupported",
        reason: capability.reason,
      });
    }

    try {
      return record.perform(action);
    } catch {
      return createActionResult({
        action: action.action,
        elementId: record.elementId,
        testID: record.testID,
        kind: record.kind,
        status: "blocked",
      });
    }
  }

  clear(): void {
    this.recordsByElementId.clear();
    this.recordsByTestId.clear();
    this.nextMountOrder = 1;
  }

  private deleteFromTestIdBucket(testID: string, elementId: string): void {
    const bucket = this.recordsByTestId.get(testID);

    if (!bucket) {
      return;
    }

    bucket.delete(elementId);

    if (bucket.size === 0) {
      this.recordsByTestId.delete(testID);
    }
  }

  private createEntry(record: UiDriverRegistryRecord): UiDriverRegistryEntry {
    return {
      elementId: record.elementId,
      testID: record.testID,
      kind: record.kind,
      mountOrder: record.mountOrder,
      capabilities: record.capabilities,
      perform: (action) => this.performAction(record.elementId, action),
    };
  }
}

const REGISTRY_KEY = "__rozeniteUiDriverRuntimeRegistry__";
const NEXT_ELEMENT_ID_KEY = "__rozeniteUiDriverRuntimeNextElementId__";

type RuntimeGlobal = typeof globalThis & {
  [REGISTRY_KEY]?: UiDriverRegistry;
  [NEXT_ELEMENT_ID_KEY]?: number;
};

export function getUiDriverRegistry(): UiDriverRegistry {
  const runtimeGlobal = globalThis as RuntimeGlobal;

  if (!runtimeGlobal[REGISTRY_KEY]) {
    runtimeGlobal[REGISTRY_KEY] = new UiDriverRegistry();
  }

  return runtimeGlobal[REGISTRY_KEY];
}

export function createUiDriverElementId(): string {
  const runtimeGlobal = globalThis as RuntimeGlobal;
  const nextValue = runtimeGlobal[NEXT_ELEMENT_ID_KEY] ?? 1;
  runtimeGlobal[NEXT_ELEMENT_ID_KEY] = nextValue + 1;
  return `rozenite-element-${nextValue}`;
}

export function resetUiDriverRegistryForTests(): void {
  const runtimeGlobal = globalThis as RuntimeGlobal;
  runtimeGlobal[NEXT_ELEMENT_ID_KEY] = 1;
  getUiDriverRegistry().clear();
}

export interface UiDriverRuntime {
  readonly kind: "rozenite-ui-driver-runtime";
  readonly registry: UiDriverRegistry;
}

export function createUiDriverRuntime(): UiDriverRuntime {
  return {
    kind: "rozenite-ui-driver-runtime",
    registry: getUiDriverRegistry(),
  };
}
