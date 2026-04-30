import { getUiDriverRegistry } from "@rozenite-ui-driver/runtime/registry";

import { getElement, type UiDriverActionToolResult, type UiDriverElementSummary } from "./core";

const MAX_SETTLE_PASSES = 8;
const REQUIRED_STABLE_PASSES = 2;

function delayMacrotask(): Promise<void> {
  return new Promise((resolve) => {
    const runtimeGlobal = globalThis as {
      setTimeout?: (callback: () => void, delay?: number) => unknown;
    };

    if (runtimeGlobal.setTimeout) {
      runtimeGlobal.setTimeout(resolve, 0);
      return;
    }

    Promise.resolve().then(resolve);
  });
}

async function waitForRevisionToSettle(initialRevision: number): Promise<number> {
  let lastRevision = initialRevision;
  let stablePasses = 0;

  for (let pass = 0; pass < MAX_SETTLE_PASSES; pass += 1) {
    await Promise.resolve();
    await delayMacrotask();

    const currentRevision = getUiDriverRegistry().getRevision();

    if (currentRevision === lastRevision) {
      stablePasses += 1;

      if (stablePasses >= REQUIRED_STABLE_PASSES) {
        return currentRevision;
      }

      continue;
    }

    lastRevision = currentRevision;
    stablePasses = 0;
  }

  return getUiDriverRegistry().getRevision();
}

function mergeChangedElements(params: {
  readonly baselineRevision: number;
  readonly targetElementId?: string;
  readonly explicit: UiDriverActionToolResult["feedback"]["changedElements"];
}): UiDriverActionToolResult["feedback"]["changedElements"] {
  const changedElements: Array<NonNullable<UiDriverElementSummary["snapshot"]>> = [];
  const seen = new Set<string>();

  const append = (summary: UiDriverElementSummary | null | undefined): void => {
    const snapshot = summary?.snapshot;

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
    if (snapshot.elementId === params.targetElementId || seen.has(snapshot.elementId)) {
      continue;
    }

    seen.add(snapshot.elementId);
    changedElements.push(snapshot);
  }

  for (const change of getUiDriverRegistry().getChangesSince(params.baselineRevision)) {
    if (change.after == null) {
      continue;
    }

    append(getElement(change.after.elementId).element);
  }

  return changedElements;
}

export async function settleActionToolResult(
  result: UiDriverActionToolResult,
  baselineRevision: number,
): Promise<UiDriverActionToolResult> {
  if (result.resolution !== "resolved") {
    return result;
  }

  const targetElementId = result.matches[0]?.elementId;
  const settledRevision = await waitForRevisionToSettle(result.currentRevision);
  const settledMatches = result.matches.map(
    (match) => getElement(match.elementId).element ?? match,
  );
  const settledTarget = targetElementId ? getElement(targetElementId).element : null;
  const feedback = {
    target: {
      before: result.feedback.target.before,
      after: settledTarget?.snapshot ?? result.feedback.target.after,
    },
    changedElements: mergeChangedElements({
      baselineRevision,
      targetElementId,
      explicit: result.feedback.changedElements,
    }),
  } as const;

  return {
    ...result,
    currentRevision: settledRevision,
    matches: settledMatches,
    feedback,
    result: result.result
      ? {
          ...result.result,
          feedback,
        }
      : result.result,
  };
}
