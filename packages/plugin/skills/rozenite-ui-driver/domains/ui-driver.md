# UI Driver Agent Tools

A safe, `testID`-driven tool surface for React Native UI. The runtime only registers mounted elements on supported primitives, and action tools refuse ambiguous targets.

## Plugin

- Plugin ID: `@rozenite-ui-driver/plugin`
- Selector modes: `exact`, `contains`, `regex`

## Tools

- `list-capabilities` -> `{}`
  Returns plugin metadata, selector modes, all tool names, action tools, and read-only tools.
- `find-elements` -> `{"mode":"exact","value":"settings.save"}`
  Returns every registered match for a selector, including `elementId`, `testID`, duplicate state, supported actions, and actionability details.
- `get-element` -> `{"elementId":"<id>"}`
  Returns details for one registered element.
- `press` -> `{"elementId":"<id>"}` or `{"selector":{"mode":"exact","value":"settings.save"}}`
- `type-text` -> `{"elementId":"<id>","text":"hello"}` or `{"selector":{"mode":"exact","value":"profile.name"},"text":"hello"}`
- `clear-text` -> `{"elementId":"<id>"}` or `{"selector":{"mode":"exact","value":"profile.name"}}`
- `focus` -> `{"elementId":"<id>"}` or `{"selector":{"mode":"exact","value":"profile.name"}}`
- `blur` -> `{"elementId":"<id>"}` or `{"selector":{"mode":"exact","value":"profile.name"}}`
- `get-runtime-status` -> `{}`
  Returns registry-level state like registered element count, duplicate `testID`s, selector modes, and available tools.

## Supported elements

- `press`: `Pressable`, `TouchableOpacity`, `TouchableHighlight`, `TouchableWithoutFeedback`, `Switch`
- `type-text`, `clear-text`, `focus`, `blur`: `TextInput`

## Minimal flows

Discovery:
`list-capabilities` -> `find-elements` -> `get-element`

Press:
`find-elements` -> `press`

Text input:
`find-elements` -> `focus` -> `type-text` -> `blur`

## Failure modes

- Ambiguous selector matches are refused for action tools.
- Disabled, unmounted, unsupported, or handler-less elements are refused.
- `clear-text` works by sending an empty string.
