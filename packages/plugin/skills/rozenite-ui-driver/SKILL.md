---
name: rozenite-ui-driver
description: Skill for discovering and driving React Native UI through rozenite-ui-driver agent tools.
---

## When to use

Use this skill when a React Native app has mounted `RozeniteUiDriverAgentTools` and you need to discover or interact with elements by `testID`.

## Rules

- Prefer `exact` selectors first. Use `contains` or `regex` only for discovery.
- If you do not already have an `elementId`, start with `find-elements`.
- When `find-elements` returns one match, prefer its `elementId` for follow-up calls.
- Use `get-element` to inspect a known `elementId`.
- `press` works on pressables, touchables, and switches.
- `type-text`, `clear-text`, `focus`, and `blur` work on text inputs.
- Action tools refuse ambiguous matches and can fail when the element is disabled, unmounted, unsupported, or missing the required handler. Surface that failure instead of retrying blindly.
- Use `get-runtime-status` when expected elements are missing or selector results look wrong.
- Read `domains/ui-driver.md` for the exact tool surface and input shapes.

## Minimal flow

1. Call `find-elements` with an exact `testID` selector.
2. If one match is returned, keep the `elementId`.
3. Call `press`, `type-text`, `clear-text`, `focus`, or `blur` with that `elementId`.
4. Fall back to `get-element` or `get-runtime-status` if the action is refused.
