import type { ReactNode } from "react";

import { createElementSnapshot, type UiDriverElementSnapshot } from "./capabilities";

export interface ReadOnlyTextSnapshotProps {
  readonly accessibilityLabel?: string | null;
  readonly children?: ReactNode;
  readonly disabled?: boolean;
  readonly ellipsizeMode?: string | null;
  readonly numberOfLines?: number | null;
  readonly selectable?: boolean;
  readonly testID?: string;
}

function isReactElementLike(value: unknown): value is {
  readonly props?: {
    readonly children?: ReactNode;
  };
} {
  return typeof value === "object" && value !== null && "props" in value;
}

export function collectReadOnlyTextSegments(children: ReactNode): readonly string[] {
  if (children == null || typeof children === "boolean") {
    return [];
  }

  if (typeof children === "string" || typeof children === "number") {
    return [String(children)];
  }

  if (Array.isArray(children)) {
    return children.flatMap((child) => collectReadOnlyTextSegments(child));
  }

  if (!isReactElementLike(children)) {
    return [];
  }

  return collectReadOnlyTextSegments(children.props?.children);
}

export function createTextSnapshot(
  elementId: string,
  props: ReadOnlyTextSnapshotProps,
): UiDriverElementSnapshot {
  const segments = collectReadOnlyTextSegments(props.children);
  const text = segments.join("");

  return createElementSnapshot({
    elementId,
    testID: props.testID ?? "",
    kind: "text",
    props: {
      accessibilityLabel: props.accessibilityLabel ?? null,
      disabled: props.disabled ?? false,
      ellipsizeMode: props.ellipsizeMode ?? null,
      numberOfLines: props.numberOfLines ?? null,
      selectable: props.selectable ?? false,
    },
    state: {
      empty: text.length === 0,
      textLength: text.length,
    },
    feedback: {
      text,
      segments,
    },
  });
}
