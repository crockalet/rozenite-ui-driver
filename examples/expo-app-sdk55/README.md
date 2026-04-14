# Expo 55 example app

This app is the stable Expo 55 / React Native 0.83 end-to-end demo for the local packages:

- `@rozenite-ui-driver/babel-plugin`
- `rozenite-ui-driver-runtime`
- `@rozenite-ui-driver/plugin`

It mounts `RozeniteUiDriverAgentTools` with `logAgentInteractions`, enables the Babel transform, and wraps Metro with Rozenite.

## Run it

From the repo root, install the local workspace packages once:

```bash
bun install
```

Then start the stable example:

```bash
cd examples/expo-app-sdk55
bun install
bun run start
```

That starts the Expo server for `examples/expo-app-sdk55`.

To launch a native client from the app directory:

```bash
cd examples/expo-app-sdk55
bun run android
```

Or on macOS with Xcode installed:

```bash
cd examples/expo-app-sdk55
bun run ios
```

## What to try

The demo screen registers these `testID`s:

- `demo.form.message`
- `demo.actions.echo.primary`
- `demo.actions.echo.secondary`
- `demo.actions.reset`
- `demo.settings.notifications`
- `demo.feedback.button`
- `demo.feedback.summary`
- `demo.feedback.notifications`
- `demo.feedback.last-action`
- `demo.feedback.event-count`
- `demo.feedback.history`
- `demo.feedback.hint`

Useful selectors:

```text
exact:    demo.actions.echo.primary
contains: demo.actions.echo
regex:    ^demo\.actions\.echo\.
```

The screen is designed to exercise the current agent action surface:

- `press` on the primary/secondary action buttons, reset button, and switch
- `type-text`, `clear-text`, `focus`, and `blur` on the message input
- read-only `Text` snapshots on the feedback and summary panels

Each interaction now updates multiple visible `Text` targets so agents can verify changes through `snapshot`, `feedback.changedElements`, and `get-changes-since` without re-reading the entire UI tree.

Suggested flow:

1. Call `get-runtime-status` and keep the returned `currentRevision`.
2. Interact with `press`, `type-text`, `focus`, or `blur`.
3. Inspect `feedback.target.before`, `feedback.target.after`, and `feedback.changedElements`.
4. Call `get-changes-since` with the earlier revision cursor if you want a compact delta feed.
