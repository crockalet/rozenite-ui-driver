# Expo 56 canary example app

This app is the end-to-end demo for the workspace packages:

- `@rozenite-ui-driver/babel-plugin`
- `rozenite-ui-driver-runtime`
- `@rozenite-ui-driver/plugin`

It mounts `RozeniteUiDriverAgentTools` with `logAgentInteractions`, enables the Babel transform, and wraps Metro with Rozenite on the Expo 56 canary / React Native 0.85 path.

## Run it

From the repo root:

```bash
bun install
bun run dev:expo-app
```

That starts the Expo server for `examples/expo-app`.

If you want the stable Expo 55 example instead, run `bun run dev:expo-app-sdk55`.

To launch a native client from the app directory:

```bash
cd examples/expo-app
bun run android
```

Or on macOS with Xcode installed:

```bash
cd examples/expo-app
bun run ios
```

## What to try

The demo screen registers these `testID`s:

- `demo.form.message`
- `demo.actions.echo.primary`
- `demo.actions.echo.secondary`
- `demo.actions.reset`
- `demo.settings.notifications`

Useful selectors:

```text
exact:    demo.actions.echo.primary
contains: demo.actions.echo
regex:    ^demo\.actions\.echo\.
```

The screen is designed to exercise the current agent action surface:

- `press` on the primary/secondary action buttons, reset button, and switch
- `type-text`, `clear-text`, `focus`, and `blur` on the message input

The primary and secondary buttons also update a visible feedback panel so presses are obvious on screen.
