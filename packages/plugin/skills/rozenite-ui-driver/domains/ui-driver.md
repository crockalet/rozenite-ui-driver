# UI Driver Agent Tools

A safe, `testID`-driven tool surface for React Native UI. The runtime only registers mounted elements on supported primitives, exposes serializable snapshots, and action tools refuse ambiguous targets.

## Plugin

- Plugin ID: `@rozenite-ui-driver/plugin`
- Selector modes: `exact`, `contains`, `regex`

## Tools

- `list-capabilities` -> `{}`
  Returns plugin metadata, selector modes, all tool names, action tools, and read-only tools.
- `find-elements` -> `{"mode":"exact","value":"settings.save"}`
  Returns every registered match for a selector, including `elementId`, `testID`, duplicate state, supported actions, actionability details, and the current `snapshot`.
- `get-element` -> `{"elementId":"<id>"}`
  Returns details for one registered element, including its current `snapshot`.
- `press` -> `{"elementId":"<id>"}` or `{"selector":{"mode":"exact","value":"settings.save"}}`
  Returns `currentRevision`, target `before` / `after` snapshots, and any cross-element `changedElements`.
- `type-text` -> `{"elementId":"<id>","text":"hello"}` or `{"selector":{"mode":"exact","value":"profile.name"},"text":"hello"}`
  Returns `currentRevision`, target `before` / `after` snapshots, and any cross-element `changedElements`.
- `clear-text` -> `{"elementId":"<id>"}` or `{"selector":{"mode":"exact","value":"profile.name"}}`
  Returns `currentRevision`, target `before` / `after` snapshots, and any cross-element `changedElements`.
- `focus` -> `{"elementId":"<id>"}` or `{"selector":{"mode":"exact","value":"profile.name"}}`
  Returns `currentRevision`, target `before` / `after` snapshots, and any cross-element `changedElements`.
- `blur` -> `{"elementId":"<id>"}` or `{"selector":{"mode":"exact","value":"profile.name"}}`
  Returns `currentRevision`, target `before` / `after` snapshots, and any cross-element `changedElements`.
- `get-runtime-status` -> `{}`
  Returns registry-level state like the current revision, registered element count, duplicate `testID`s, selector modes, and available tools.
- `get-changes-since` -> `{"sinceRevision":12}`
  Returns compact registry deltas recorded after a revision cursor.

## Supported elements

- `press`: `Pressable`, `TouchableOpacity`, `TouchableHighlight`, `TouchableWithoutFeedback`, `Switch`
- `type-text`, `clear-text`, `focus`, `blur`: `TextInput`
- read-only snapshots: `Text`

## Minimal flows

Discovery:
`list-capabilities` -> `find-elements` -> `get-element`

Press:
`find-elements` -> `press` -> inspect `feedback.changedElements` -> `get-changes-since`

Text input:
`find-elements` -> `focus` -> `type-text` -> `blur`

Read-only inspection:
`find-elements` -> read `snapshot.feedback.text`

## Failure modes

- Ambiguous selector matches are refused for action tools.
- Disabled, unmounted, unsupported, or handler-less elements are refused.
- `clear-text` works by sending an empty string.
- `Text` is discoverable but not actionable.
