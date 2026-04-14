import {
  createActionFeedback,
  createActionResult,
  type UiDriverActionRequest,
  type UiDriverActionResult,
  type UiDriverCapabilityMap,
  type UiDriverCapabilityReason,
  type UiDriverElementSnapshot,
  type UiDriverElementKind,
} from "./capabilities";

export interface UiDriverRegistryEntry {
  readonly elementId: string;
  readonly testID: string;
  readonly kind: UiDriverElementKind;
  readonly mountOrder: number;
  readonly capabilities: UiDriverCapabilityMap;
  getSnapshot(): UiDriverElementSnapshot | null;
  perform(action: UiDriverActionRequest): UiDriverActionResult;
}

export interface UiDriverRegistration {
  readonly elementId: string;
  readonly testID: string;
  readonly kind: UiDriverElementKind;
  readonly capabilities: UiDriverCapabilityMap;
  getSnapshot(): UiDriverElementSnapshot | null;
  perform(action: UiDriverActionRequest): UiDriverActionResult;
}

interface UiDriverRegistryRecord extends UiDriverRegistration {
  readonly mountOrder: number;
}

export type UiDriverRegistryChangeKind = "added" | "updated" | "removed";

export interface UiDriverRegistryChange {
  readonly revision: number;
  readonly change: UiDriverRegistryChangeKind;
  readonly elementId: string;
  readonly testID: string;
  readonly kind: UiDriverElementKind;
  readonly before: UiDriverElementSnapshot | null;
  readonly after: UiDriverElementSnapshot | null;
}

const BLOCKED_REASONS = new Set<UiDriverCapabilityReason>([
  "disabled",
  "missing-ref",
  "not-editable",
  "unmounted",
]);

export class UiDriverRegistry {
  private readonly recordsByElementId = new Map<string, UiDriverRegistryRecord>();

  private readonly recordsByTestId = new Map<string, Map<string, UiDriverRegistryRecord>>();

  private readonly snapshotsByElementId = new Map<string, UiDriverElementSnapshot | null>();

  private readonly changeLog: UiDriverRegistryChange[] = [];

  private nextMountOrder = 1;

  private revision = 0;

  upsert(registration: UiDriverRegistration): UiDriverRegistryEntry {
    const existing = this.recordsByElementId.get(registration.elementId);
    const previousSnapshot =
      this.snapshotsByElementId.get(registration.elementId) ?? existing?.getSnapshot() ?? null;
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
      this.recordsByTestId.get(nextRecord.testID) ?? new Map<string, UiDriverRegistryRecord>();

    bucket.set(nextRecord.elementId, nextRecord);
    this.recordsByTestId.set(nextRecord.testID, bucket);

    const nextSnapshot = nextRecord.getSnapshot();
    this.snapshotsByElementId.set(nextRecord.elementId, nextSnapshot);
    this.appendChanges(
      this.createChangeInputs([
        {
          elementId: nextRecord.elementId,
          testID: nextRecord.testID,
          kind: nextRecord.kind,
          before: previousSnapshot,
          after: nextSnapshot,
        },
      ]),
    );

    return this.createEntry(nextRecord);
  }

  remove(elementId: string): void {
    const existing = this.recordsByElementId.get(elementId);

    if (!existing) {
      return;
    }

    const previousSnapshot =
      this.snapshotsByElementId.get(elementId) ?? existing.getSnapshot() ?? null;

    this.recordsByElementId.delete(elementId);
    this.deleteFromTestIdBucket(existing.testID, elementId);
    this.snapshotsByElementId.delete(elementId);
    this.appendChanges(
      this.createChangeInputs([
        {
          elementId,
          testID: existing.testID,
          kind: existing.kind,
          before: previousSnapshot,
          after: null,
        },
      ]),
    );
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

  getRevision(): number {
    return this.revision;
  }

  getChangesSince(revision: number): readonly UiDriverRegistryChange[] {
    return this.changeLog.filter((change) => change.revision > revision);
  }

  performAction(elementId: string, action: UiDriverActionRequest): UiDriverActionResult {
    const record = this.recordsByElementId.get(elementId);

    if (!record) {
      return createActionResult({
        action: action.action,
        elementId,
        testID: "",
        kind: "unknown",
        status: "blocked",
        reason: "unmounted",
      });
    }

    const capability = record.capabilities[action.action];
    const snapshotsBeforeAction = this.captureSnapshots();
    const currentSnapshot = snapshotsBeforeAction.get(elementId) ?? null;

    if (!capability.supported) {
      return createActionResult({
        action: action.action,
        elementId: record.elementId,
        testID: record.testID,
        kind: record.kind,
        status: BLOCKED_REASONS.has(capability.reason) ? "blocked" : "unsupported",
        reason: capability.reason,
        feedback: createActionFeedback({
          target: {
            before: currentSnapshot,
            after: currentSnapshot,
          },
        }),
      });
    }

    const beforeSnapshot = currentSnapshot;

    try {
      const result = record.perform(action);
      const snapshotsAfterAction = this.captureSnapshots();
      const changes = this.appendChanges(
        this.createChangeInputsFromSnapshots(snapshotsBeforeAction, snapshotsAfterAction),
      );
      const afterSnapshot = snapshotsAfterAction.get(elementId) ?? null;

      return createActionResult({
        ...result,
        feedback: createActionFeedback({
          target: {
            before: result.feedback.target.before ?? beforeSnapshot,
            after: result.feedback.target.after ?? afterSnapshot,
          },
          changedElements: this.mergeChangedElements({
            targetElementId: elementId,
            explicit: result.feedback.changedElements,
            changes,
          }),
        }),
      });
    } catch {
      const snapshotsAfterAction = this.captureSnapshots();
      this.appendChanges(
        this.createChangeInputsFromSnapshots(snapshotsBeforeAction, snapshotsAfterAction),
      );
      const afterSnapshot = snapshotsAfterAction.get(elementId) ?? null;
      return createActionResult({
        action: action.action,
        elementId: record.elementId,
        testID: record.testID,
        kind: record.kind,
        status: "blocked",
        feedback: createActionFeedback({
          target: {
            before: beforeSnapshot,
            after: afterSnapshot,
          },
        }),
      });
    }
  }

  clear(): void {
    this.recordsByElementId.clear();
    this.recordsByTestId.clear();
    this.snapshotsByElementId.clear();
    this.changeLog.length = 0;
    this.nextMountOrder = 1;
    this.revision = 0;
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
      getSnapshot: () => this.recordsByElementId.get(record.elementId)?.getSnapshot() ?? null,
      perform: (action) => this.performAction(record.elementId, action),
    };
  }

  private captureSnapshots(): Map<string, UiDriverElementSnapshot | null> {
    const snapshots = new Map<string, UiDriverElementSnapshot | null>();

    for (const record of this.recordsByElementId.values()) {
      snapshots.set(record.elementId, record.getSnapshot());
    }

    this.snapshotsByElementId.clear();

    for (const [elementId, snapshot] of snapshots.entries()) {
      this.snapshotsByElementId.set(elementId, snapshot);
    }

    return snapshots;
  }

  private createChangeInputsFromSnapshots(
    beforeSnapshots: ReadonlyMap<string, UiDriverElementSnapshot | null>,
    afterSnapshots: ReadonlyMap<string, UiDriverElementSnapshot | null>,
  ): readonly Omit<UiDriverRegistryChange, "revision">[] {
    const elementIds = new Set<string>([...beforeSnapshots.keys(), ...afterSnapshots.keys()]);
    const changes: Omit<UiDriverRegistryChange, "revision" | "change">[] = [];

    for (const elementId of elementIds) {
      const before = beforeSnapshots.get(elementId) ?? null;
      const after = afterSnapshots.get(elementId) ?? null;
      const record = this.recordsByElementId.get(elementId);
      const snapshot = after ?? before;
      const testID = snapshot?.testID ?? record?.testID;
      const kind = snapshot?.kind ?? record?.kind;

      if (!testID || !kind) {
        continue;
      }

      changes.push({
        elementId,
        testID,
        kind,
        before,
        after,
      });
    }

    return this.createChangeInputs(changes);
  }

  private createChangeInputs(
    changes: readonly Omit<UiDriverRegistryChange, "revision" | "change">[],
  ): readonly Omit<UiDriverRegistryChange, "revision">[] {
    return changes
      .filter((change) => this.haveSnapshotsChanged(change.before, change.after))
      .map((change) => ({
        ...change,
        change: change.before && change.after ? "updated" : change.after ? "added" : "removed",
      }));
  }

  private appendChanges(
    changes: readonly Omit<UiDriverRegistryChange, "revision">[],
  ): readonly UiDriverRegistryChange[] {
    if (changes.length === 0) {
      return [];
    }

    const revision = this.revision + 1;
    const revisionedChanges = changes.map((change) => ({
      ...change,
      revision,
    }));

    this.revision = revision;
    this.changeLog.push(...revisionedChanges);
    return revisionedChanges;
  }

  private mergeChangedElements(params: {
    readonly targetElementId: string;
    readonly explicit: readonly UiDriverElementSnapshot[];
    readonly changes: readonly UiDriverRegistryChange[];
  }): readonly UiDriverElementSnapshot[] {
    const changedElements: UiDriverElementSnapshot[] = [];
    const seen = new Set<string>();

    const appendSnapshot = (snapshot: UiDriverElementSnapshot | null): void => {
      if (
        !snapshot ||
        snapshot.elementId === params.targetElementId ||
        seen.has(snapshot.elementId)
      ) {
        return;
      }

      seen.add(snapshot.elementId);
      changedElements.push(snapshot);
    };

    for (const snapshot of params.explicit) {
      appendSnapshot(snapshot);
    }

    for (const change of params.changes) {
      appendSnapshot(change.after);
    }

    return changedElements;
  }

  private haveSnapshotsChanged(
    before: UiDriverElementSnapshot | null,
    after: UiDriverElementSnapshot | null,
  ): boolean {
    return JSON.stringify(before) !== JSON.stringify(after);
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
