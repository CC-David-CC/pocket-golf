# Pocket Golf

Pocket Golf is a six-hole Babylon.js miniature-golf preview. It uses Havok's
web runtime for the tabletop course, renders the game without an external
asset service, and saves checkpoints through WebOS Files.

## Try a round

1. Open **Games → World games (XR planned) → Pocket Golf (preview)**.
2. Choose **Start / resume**, adjust the power and press **Putt**.
3. When the ball stops, give the checkpoint a name ending in `.game.json`
   and choose **Save to My files**.
4. Close the game. In **System Tools → Files**, double-click the saved round.
   Check the hole and stroke count, then choose **Start / resume**.

**Guest saves last only in the current tab.** Download the file before
reloading or leaving. Sign in before playing to keep saves in your account.

## Controls

- Choose a hole or the practice green.
- Choose **Start / resume**, then drag on the course to aim and release.
- **Aim left**, **Aim right**, the power slider and **Putt** provide
  keyboard, touch and assistive alternatives to dragging.
- **Cancel aim** clears a pointer gesture without launching.
- **Reset lie** restores the last safe lie and adds a one-stroke penalty.
- Press Escape to pause; focus loss, minimizing, workspace changes, roll-up
  and browser visibility changes also pause play.
- **Enter XR** probes immersive VR/AR support when the browser exposes WebXR.

## Save behavior

Checkpoints are `.game.json` files with app ID `pocket-golf`. When the ball is
settled, Save records the current lie. If Save is selected during a roll, it
writes the last settled checkpoint and says that the current roll was not
included. The current roll remains marked unsaved, so closing asks for
confirmation. Changing holes with unsaved progress also asks first. Loading restores the round paused.

The current preview uses a clearly labeled procedural caddie and score stand.
`golf-scoreboard.riv` remains an acceptance-gated asset. Physical-phone input,
real Havok tuning beyond the bounded test course, a complete visual polish
pass and Galaxy XR hardware verification remain open.

## Opening saves from Files

The title bar identifies the checkpoint. Opening the same revision focuses
the existing game. Opening a newer revision starts a separate window so you
can keep an unsaved round. Give that older round a different filename before
saving it. If Files reports a changed selection, refresh the listing and
open the current revision. Ordinary JSON still opens in Text Editor.

## Browser checks

These results cover the WebOS integration with Pocket Golf source
`94e88e4`, Desktop `9850497` and WebOS `c71eaa9`. Each test used Chromium
with a 1366 × 810 viewport and WebGL 2. The game and Files ran in adjacent
647-pixel windows.

| Renderer | Environment | Result |
| --- | --- | --- |
| Intel UHD Graphics 620 | Live guest and signed-in | Passed |
| NVIDIA RTX PRO 6000 | Isolated guest and simulated account | Passed |
| SwiftShader | Live guest and signed-in | Passed |

On ksu.codes release `dbfe6eacb8c0`, all four live checks reached the first
putt in under five seconds. A fresh sign-in retrieved the earlier saved round.

The tested workflow covered putting, saving, downloading, reopening,
recovering from a changed file, rejecting invalid stroke counts and
keeping a separate unsaved round. Software rendering worked for these
actions. Frame-rate parity, physical phones, XR and agent commands remain
unverified.

## Development

Run these commands in the independent Pocket Golf checkout with a Node.js
version that supports TypeScript type stripping.

```sh
npm ci --ignore-scripts
npm run typecheck
npm test
```

The WebOS app builder consumes `index.mjs`, `app.json`, the TypeScript
sources, stylesheet and Havok WebAssembly asset. The browser workflow
requires the WebOS Desktop and Files integration. The model tests alone
do not exercise the browser or account storage.

## Design requirements

The original [design brief, controls, save rules, artwork and acceptance plans](design/README.md) are retained as reference. They describe targets; the implementation and qualification status above takes precedence.
