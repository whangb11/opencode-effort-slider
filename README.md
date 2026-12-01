# OpenCode Effort Slider

[English](README.md) | [简体中文](README_ZH_CN.md)

> **Disclaimer:** This project is not built by the OpenCode team and is not
> affiliated with OpenCode team in any way.

A mouse-driven slider for the OpenCode TUI prompt footer. It turns the selected
model's variants, such as reasoning effort levels `low`, `medium`, and `high`,
into a row of clickable blocks so you can change effort without leaving the
prompt.

```text
▰▰▰▱ high
```

<img width="562" height="266" alt="Here should be a preview image." src="https://github.com/user-attachments/assets/d9f48144-a510-4bc0-b689-d66ec41b56f0" />

Each stop gets one block. Blocks up to and including the active stop are
filled, and the active stop's label is shown to the right.

## Features

- One block per stop, with an implicit `default` stop before the model's
  variants.
- Click a block to switch immediately.
- Press and drag to preview stops; the label follows the pointer and the
  selection is committed on release.
- Selecting `default` clears the variant and returns to the model's own
  default behavior.
- Hides itself when it cannot do anything useful: narrow terminal, shell input
  mode, no model, no variants, or an unknown current variant.
- Uses the active OpenCode theme, including the warning color for the filled
  portion.
- No plugin-specific configuration.

## Requirements

- OpenCode with the V2 TUI plugin API.
- A model that exposes at least one variant. Many providers publish reasoning
  effort variants in their catalog; you can also define your own (see
  [Configuring variants](#configuring-variants)).
- A terminal that forwards mouse events. In tmux, keep mouse mode enabled.
- Node.js 22.6 or newer for development and tests.

## Installation

This is a local TUI plugin. It has no server part and does not need to be
published to npm.

### Global install with the deploy script (Windows)

From the repository checkout:

```powershell
npm run deploy
```

The script copies `src/tui.tsx` and `src/slider.ts` to
`%USERPROFILE%\.config\opencode\plugins\effort-slider`. It refuses to overwrite
a directory that does not look like this plugin, and removes a stale
`package.json` from the target so OpenCode resolves the plugin by its `tui.tsx`
entry file.

### Global install manually

On Linux and macOS:

```sh
mkdir -p ~/.config/opencode/plugins/effort-slider
cp src/tui.tsx src/slider.ts ~/.config/opencode/plugins/effort-slider/
```

On Windows PowerShell:

```powershell
$target = "$env:USERPROFILE\.config\opencode\plugins\effort-slider"
New-Item -ItemType Directory -Force $target | Out-Null
Copy-Item src\tui.tsx, src\slider.ts $target
```

If `XDG_CONFIG_HOME` is set, use
`$XDG_CONFIG_HOME/opencode/plugins/effort-slider` as the target directory.

Do not add a `package.json` with an `exports` field to the target directory.
OpenCode would resolve the plugin through those exports instead of the
`tui.tsx` entry file at the directory root. The deploy script removes any
existing manifest for this reason.

### Project install

Copy the same two files into `<project>/.opencode/plugins/effort-slider/`. The
plugin then loads only for that project.

### Load from another directory

To keep the sources outside the standard plugin folders, add the directory that
contains `tui.tsx` to `plugins` in `opencode.json(c)`:

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "plugins": ["./opencode-effort-slider/src"]
}
```

Absolute paths and `file://` URLs are also accepted.

### Reload

After installing, reload the TUI with `/reload`, or restart `opencode`, then
open a session and select a model that has variants.

The footer should show a slider such as `▰▰▱ low`. If it stays hidden, check
the conditions in [Visibility](#visibility).

## Usage

- The first stop is `default`, followed by the model's variants in server
  order.
- Filled blocks mark the current stop; the label on the right shows its name.
- Click a block to select that stop.
- Press and drag to preview stops while the label updates live, then release to
  commit the highlighted stop.
- If OpenCode refuses the selection, a warning toast is shown and the previous
  stop stays active.

## Visibility

The slider is mounted only when all of the following are true:

| Condition                         | Result  |
| --------------------------------- | ------- |
| Terminal width is at least 60     | shown   |
| Input mode is `normal`            | shown   |
| A model is selected               | shown   |
| At least one variant is available | shown   |
| Current variant is a known stop   | shown   |

Otherwise it is hidden, including in `shell` input mode and whenever the
current variant is not present in the stop list.

## Configuring variants

The slider displays whatever `context.ui.model.variant.list()` returns.
Variants usually come from the model catalog. You can define or override them
in `opencode.json(c)`:

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "providers": {
    "openai": {
      "models": {
        "gpt-6.1-sol": {
          "settings": {
            "reasoningEffort": "medium"
          },
          "variants": [
            {
              "id": "fast",
              "settings": {
                "reasoningEffort": "low"
              }
            },
            {
              "id": "deep",
              "settings": {
                "reasoningEffort": "high",
                "reasoningSummary": "auto"
              }
            }
          ]
        }
      }
    }
  }
}
```

Alternatively, declare the model's reasoning controls and let OpenCode build
the variants:

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "providers": {
    "openai": {
      "models": {
        "gpt-6.1-sol": {
          "capabilities": {
            "reasoning": {
              "supported": true,
              "effort": ["low", "medium", "high"]
            }
          }
        }
      }
    }
  }
}
```

The plugin drops blank variant names and duplicates, maps a literal `default`
to the implicit default stop, and keeps the remaining order.

## Development

```sh
npm install
npm run check
```

| Command             | Purpose                                                       |
| ------------------- | ------------------------------------------------------------- |
| `npm run typecheck` | TypeScript check with `tsc --noEmit`                          |
| `npm test`          | Unit tests with `node --test --experimental-strip-types`      |
| `npm run check`     | Typecheck and tests                                           |
| `npm run deploy`    | Copy sources to the global plugin directory (Windows)         |

The tests use Node's built-in test runner and type stripping. They import
`src/slider.ts` directly, so no build step is needed.

### Layout

```text
src/
  slider.ts       Pure slider logic: stops, indices, visibility, block cells
  slider.test.ts  Unit tests for the pure logic
  tui.tsx         Solid component and prompt.footer slot registration
scripts/
  deploy.ps1      Global deployment script for Windows PowerShell
```

### How it works

1. `Plugin.define` registers the component on the `prompt.footer` slot with
   `append` placement and the plugin ID `effort-slider`.
2. The component reactively reads `context.ui.model.current()` and
   `context.ui.model.variant.list()`.
3. `buildStops` prepends the implicit default stop and normalizes the list.
4. Mouse down, drag, and release map absolute terminal columns to a stop index
   using the track's screen origin and width. A preview signal drives the
   filled blocks and the label, and release calls
   `context.ui.model.variant.set(value)`.
5. The label width is reserved from the widest stop label, so previewing a
   shorter label never reflows the footer or moves the track under the pointer.

### Testing notes

The unit tests cover stop construction, default normalization, active index
resolution, width clamping and proportional mapping, visibility gates, and
block filling. They do not render the TUI component; mouse handling and layout
need a manual check in OpenCode.

## Limitations

- Mouse-only. The plugin adds no keybinding; OpenCode's existing variant
  controls continue to work.
- The unsupported-variant toast is currently hardcoded in Chinese.
- The slider is a single row and does not wrap. Very large variant lists take
  horizontal footer space.
- A terminal that does not forward mouse events cannot drive the slider.

## License

Released into the public domain under the Unlicense. See [LICENSE](LICENSE).
