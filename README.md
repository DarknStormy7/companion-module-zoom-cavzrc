# companion-module-zoom-cavzrc

A [Bitfocus Companion](https://bitfocus.io/companion) module for **Custom AV for Zoom Rooms Controller (CAVZRC)**.

CAVZRC routes a Zoom Room's video to physical and network outputs (DeckLink SDI/HDMI, NDI, Dante) and exposes an OSC API. This module sends CAVZRC commands from Companion buttons and triggers, and turns CAVZRC's replies into Companion variables and feedbacks.

> This repository is a fork of [bitfocus/companion-module-zoom-cavzrc](https://github.com/bitfocus/companion-module-zoom-cavzrc). The version in the Companion module store is the upstream module and does not include the features listed under [Fork additions](#fork-additions).

## Contents

- [Features](#features)
- [Requirements](#requirements)
- [Installation](#installation)
- [Configuration](#configuration)
- [Usage](#usage)
  - [Polling](#polling)
  - [Addressing outputs by channel name](#addressing-outputs-by-channel-name)
  - [Sending an action to several channels](#sending-an-action-to-several-channels)
  - [Gallery seat management](#gallery-seat-management)
  - [Gallery layout](#gallery-layout)
  - [Automation examples](#automation-examples)
- [Actions, feedbacks and variables](#actions-feedbacks-and-variables)
- [Troubleshooting](#troubleshooting)
- [Development](#development)
- [License](#license)

## Features

### Upstream features

- Join, start and leave meetings.
- Control NDI, HWIO (DeckLink) and Dante outputs: content, selection, mode, input, resolution, audio mix.
- Devices (microphone, camera, speaker), overlays, content sharing, room pairing.
- Feedbacks and variables for room, meeting and output state.

### Fork additions

| Feature | Description |
| ------- | ----------- |
| [Configurable polling](#polling) | Per query: ask on connect and/or repeat every N seconds. |
| [Outputs by channel name](#addressing-outputs-by-channel-name) | Variables that resolve a channel name to its current number, and a one-button re-map of all outputs. |
| [Several channels](#sending-an-action-to-several-channels) | Send one HWIO, NDI or Dante action to a list of channels. |
| [Gallery seat management](#gallery-seat-management) | Count and clear "not joined" seats, distribution mode, exclude options, meeting ID from CAVZRC. |
| [Gallery layout](#gallery-layout) | Grid size and tile aspect ratio. |
| [Fixes](#fixes-compared-with-upstream) | Room index, room lists, "In meeting" state, variables in action fields, connection health. |

## Requirements

| Component | Minimum version | Needed for |
| --------- | --------------- | ---------- |
| Bitfocus Companion | 3.x | everything |
| Zoom Rooms | 6.5.0 | everything |
| CAVZRC | 1.2.0 | basic control |
| CAVZRC | 7.1.0 | gallery distribution mode, grid size, exclude options, seat actions |
| CAVZRC | 7.2.5 | reading the meeting ID |

The CAVZRC OSC API is marked Beta by Zoom; commands may change between CAVZRC versions.

## Installation

This fork is not in the Companion module store. Install it as a module package:

1. Build the package `zoom-cavzrc-<version>.tgz` with `yarn package` (see [Development](#development)).
2. In Companion, open **Modules**, choose **Import module package** and select the `.tgz` file.
3. Add a connection that uses this module (see [Configuration](#configuration)).

Connection settings and buttons created with an earlier version of this fork are upgraded automatically.

## Configuration

Add a **Zoom: Custom AV for Zoom Rooms Controller** connection in Companion. The OSC settings must match CAVZRC's OSC settings:

| Companion setting | Description | CAVZRC setting |
| ----------------- | ----------- | -------------- |
| CAVZRC host (IP) | Address of the computer running CAVZRC (`127.0.0.1` if local). | – |
| Receiving Port | Port CAVZRC listens on for commands. | Receiving Port |
| Transmission Port | Port Companion listens on for replies. `0` disables replies, so no feedbacks or variables. | Transmission Port, with Transmission IP set to the Companion computer |
| OSC output header | Prefix of CAVZRC's replies (default `/roomosc`). | OSC Output Header |
| Polling | See [Polling](#polling). | – |
| Hosts without a gallery seat | See [Counting "not joined" seats](#counting-not-joined-seats). | – |
| No-data warning | Marks the connection as failing after this much silence from CAVZRC. | – |

Room actions select a room by **ID**, **name**, **index** (1-based, in CAVZRC's list order) or **All rooms**.

## Usage

Examples below use a connection named `cavzrc` and room 1, e.g. `$(cavzrc:room_1_participant_count)`.

### Polling

CAVZRC pushes some events on its own (mute, camera, participant events), but most state is only sent in reply to a query. The module sends these queries for you. Each query has two settings:

- **Ask on connect**: send it when the connection starts, and again when CAVZRC replies after a period of silence (for example after CAVZRC restarted).
- **Then every (seconds)**: repeat interval. Decimals are allowed (e.g. `2.5`); `0` disables repeating; minimum `0.5`.

New connections use the recommended values below, which are also shown in each setting's label.

| Query | Recommended | Notes |
| ----- | ----------- | ----- |
| Meeting status | on connect, every 5 s | Runs outside meetings too, to detect a new call. |
| Participant count | on connect, every 2.5 s | Only during a meeting. |
| Gallery seats | on connect, every 30 s | Only during a meeting. Also re-read 1 s after the participant count changes. |
| Gallery mode, grid size, exclude options | on connect, every 30 s | Only during a meeting while **Repeat only during a meeting** is enabled (default). |
| HWIO channel routing | on connect | Re-read by **HWIO: Map screens**. |
| Room lists | always on connect | Also requested when a reply comes from an unknown room. |

When a meeting starts, participant count, seats and gallery settings are requested immediately. **Refresh all now** sends every query once. Longer intervals reduce OSC traffic; shorter intervals make variables update faster.

### Addressing outputs by channel name

CAVZRC addresses HWIO outputs by channel number. The numbering follows the order in which the host computer enumerates the DeckLink devices, and it can change after that computer restarts (for example with devices connected over Thunderbolt). Channel names set in Blackmagic Desktop Video Setup do not change, so the module can resolve a name to the current number.

**Channel variables.** For each HWIO channel the module sets `$(cavzrc:room_N_hwio_<name>_channel)` to its current number. `<name>` is the channel name in lowercase, with every character other than a letter or digit replaced by `_` (`Screen A-1` → `room_1_hwio_screen_a_1_channel`). Use the variable in the **Channel** field of any HWIO, NDI or Dante action. If the name cannot be resolved, the action is not sent and an error is logged; it never falls back to channel 1.

**Re-mapping all outputs with one button:**

1. **HWIO: Map screens (find channel numbers by name)**: queries every channel's name sequentially and updates the channel variables.
2. **HWIO: Show on screen (by channel name)**, one per output: the channel name (case and punctuation are ignored) and the content (gallery page, active speaker, screen share or off).

The **Show on screen** actions wait for **Map screens** to finish, then run one after another (**Wait before the next screen**, default 150 ms). `$(cavzrc:room_N_screen_map)` reports the result, e.g. `4 OK`, `3 OK, missing: SCREEN_4` or `Failed: CAVZRC did not answer`.

The preset **HWIO → Map screens (example, edit the screen names)** contains this button with four placeholder outputs (`SCREEN_1` to `SCREEN_4`) to rename and extend.

### Sending an action to several channels

Every HWIO, NDI and Dante channel action has a **Several channels** option. When enabled, enter a comma-separated list of channel numbers or variables, e.g. `1,3,$(cavzrc:room_1_hwio_screen_b_channel)`. The command is sent to each channel in turn with **Wait between channels** (default 250 ms) between them. Invalid entries are skipped with a warning.

### Gallery seat management

In CAVZRC's **Assigned** distribution mode each participant keeps a fixed gallery seat. When a participant leaves or renames, the seat remains and shows `<name> not joined`; a participant who rejoins under another name gets a new seat.

Actions:

- **Gallery: Clear all seats of the meeting (removes "not joined")**: removes the "not joined" seats; participants in the call keep their position.
- **Gallery: Delete seat**: removes a single seat.
- **Gallery: Set distribution mode**: Waterfall, Round Robin or Assigned.
- **Gallery: Exclude self / hosts / no-video**, **Gallery: Exclude participant by name**, **Gallery: Clear exclude-by-name list**.
- **Gallery: Hosts excluded (+1 / -1 / set / reset)**: see below.

Feedbacks: **Gallery has "not joined" seats**, **Gallery distribution mode is**.

#### Meeting ID

Seats are stored per meeting, so seat actions need a meeting ID. Leave the **Meeting ID** field empty to use `$(cavzrc:room_N_meeting_id)`:

- CAVZRC 7.2.5+: the module requests the ID when a meeting starts, including meetings started from the Zoom Rooms controller.
- Earlier versions: the ID is known only when the meeting was joined with **Join meeting**, or set with **Gallery: Set meeting ID**.

The ID is cleared when the meeting ends.

#### Counting "not joined" seats

CAVZRC reports seat names and the participant count but does not flag "not joined" seats, so the module estimates them:

```
gallery_ghosts = seats − (participant_count − hosts_excluded) − 1
```

| Term | Meaning |
| ---- | ------- |
| `seats` | All gallery seats, including "not joined" (`room_N_gallery_seats`). |
| `participant_count` | Participant count reported by CAVZRC, hosts included. |
| `hosts_excluded` | Hosts/co-hosts without a seat because **Exclude hosts** is on, not counting the room. |
| `1` | The room's own seat. |

Example: 10 participants, 2 hosts excluded, 11 seats → expected seats (10 − 2) + 1 = 9 → 2 "not joined" seats.

CAVZRC does not report the number of hosts, so set it:

- Connection setting **Hosts without a gallery seat, not counting the room (default per call)**. Calibrate it during a meeting with no "not joined" seats: `room_N_gallery_ghosts` should read 0.
- Action **Gallery: Hosts excluded** overrides it for the current meeting; it reverts to the default when the meeting ends. The value in use is `room_N_hosts_excluded`.

An incorrect value either misses a "not joined" seat or triggers an unnecessary clear, which does not move participants.

### Gallery layout

- **HWIO: Set gallery grid size**: rows × columns, optionally with the matching tile aspect ratio on selected channels.
- **HWIO: Set tile aspect ratio**: match the current grid (recommended), a preset or a custom value. For 1920×1080 outputs: 1x1/2x2/3x3 = 1.778, 1x2 = 0.889, 2x3 = 1.185, 3x4 = 1.333.
- **HWIO: Get layout settings**.

When combined, the grid is set first, then after **Wait after the grid change** (default 500 ms) each channel's aspect ratio (**Wait between channels**, default 250 ms).

> [!WARNING]
> Every command sent to CAVZRC increases Zoom Rooms memory usage. We recommend restarting the Mac running Zoom Rooms periodically.

### Automation examples

These use Companion **Triggers**.

**Clear "not joined" seats**

| Setting | Value |
| ------- | ----- |
| Event | Time interval, 30 s |
| Conditions | **In meeting**; **Gallery has "not joined" seats** |
| Action | **Gallery: Clear all seats of the meeting**, Meeting ID empty |

Requires the hosts number to be set, and participant count and gallery seat polling to be enabled.

**Gallery layout by participant count** (one trigger per grid size)

| Setting | Value |
| ------- | ----- |
| Events | On condition becoming true; Time interval, 30 s |
| Conditions | **In meeting**; `$(cavzrc:room_1_participant_count)` within this grid's range; `$(cavzrc:room_1_grid_size)` ≠ this grid |
| Action | **HWIO: Set gallery grid size** with the matching aspect ratio on the gallery channels |

Leave a gap between ranges (e.g. `< A` for the first grid, `> A and < B` for the next) so a count at the boundary does not switch the layout back and forth. Use `participant_count`, not `gallery_seats`, which includes "not joined" seats.

## Actions, feedbacks and variables

### Actions

| Group | Actions |
| ----- | ------- |
| Meetings | Join (ID, passcode, display name), start instant meeting, leave, reset join attempt limit |
| Room lists | Get added/paired room list and count |
| NDI / HWIO / Dante | Content (off, participant, active speaker, gallery, screen share, spotlight, pin group, test signal, mix), selection, HWIO mode and input, resolution/frame rate, audio mix, get configuration and channel count |
| HWIO by name | Map screens, Show on screen |
| Gallery | See [Gallery seat management](#gallery-seat-management) and [Gallery layout](#gallery-layout) |
| Devices | Microphone, camera and speaker selection; mute/unmute; camera start/stop and display name; multi-camera |
| Overlays | Name tags and alignment, emoji, raised hands, active speaker; get settings |
| Content share | Device share, camera share, stop |
| Room | Room info, participant count, meeting status, camera preset, pair/unpair, rename participant, set active speaker |
| Companion rooms | List, camera list, camera display name, camera on/off |
| Module | Refresh all now |

### Feedbacks

Room is paired · In meeting · Mic unmuted · Camera on · Gallery has "not joined" seats · Gallery distribution mode is · HWIO channel active · HWIO channel selection matches

### Variables

Global: `added_rooms_count`, `paired_rooms_count`, `added_rooms_list`, `paired_rooms_list`.

Per room, prefixed `room_1_` … `room_10_` (in CAVZRC's list order):

| Group | Variables |
| ----- | --------- |
| Room | `id`, `cavzrc_index`, `name` |
| Meeting | `meeting_status`, `meeting_id`, `participant_count`, `virtual_participant_count` (7.2.5+), `mute`, `camera` |
| Gallery | `gallery_mode`, `gallery_seats`, `gallery_names`, `gallery_ghosts`, `hosts_excluded`, `grid_size`, `exclude_self`, `exclude_hosts`, `exclude_no_video` |
| Outputs | `ndi_count`, `hwio_count`, `dante_count`, `screen_map` |

Per output: `room_N_hwio_<name>_{active,mode,content,selection,resolution_fps,audio_mix,channel}`, and `room_N_ndi_<index>_*`, `room_N_dante_<index>_*`.

### Fixes compared with upstream

- Room index is 1-based, as in CAVZRC (upstream added 1 twice).
- `room_1_*` … `room_10_*` follow CAVZRC's room list order; `room_N_cavzrc_index` holds CAVZRC's own index.
- A new room list replaces the previous one; both spellings used by CAVZRC are accepted.
- **In meeting** is false while the room is still connecting.
- Variables in action fields are resolved before sending.
- After the configured silence the connection is marked as failing and a probe is sent; it recovers when data arrives.

## Troubleshooting

**Join attempts are ignored.** Zoom Rooms caches a wrong passcode, and repeated attempts can lock the room out of the meeting. The module therefore drops a second **Join meeting** for the same room within 10 s and logs a warning. The limit resets when the room enters a meeting or with **Reset join attempt limit**. To clear a cached passcode on macOS, move `/Library/Application Support/zoom.us/data` to the Trash and restart Zoom Rooms.

**No variables or feedbacks.** Check that the Transmission Port is not `0`, that it matches CAVZRC, and that CAVZRC's Transmission IP points to the Companion computer.

**An action by channel name does nothing.** The log shows that the name was not found. Run **HWIO: Map screens** and compare the name with Desktop Video Setup.

## Development

Requires Node.js 22 and Yarn 4 (via Corepack).

```sh
corepack enable
yarn install
yarn build      # compile TypeScript to dist/
yarn dev        # rebuild on change
yarn test       # run the Jest tests
yarn lint       # ESLint
yarn format     # Prettier
yarn package    # build zoom-cavzrc-<version>.tgz
```

| Path | Contents |
| ---- | -------- |
| `src/index.ts` | Module entry point |
| `src/config.ts` | Connection settings |
| `src/osc.ts` | OSC transport, reply parsing, polling |
| `src/actions/`, `src/feedbacks/`, `src/variables/`, `src/presets/` | Companion definitions |
| `src/upgrades.ts` | Upgrade scripts for older settings and buttons |
| `companion/` | Module manifest and in-app help (`HELP.md`) |
| `tests/` | Jest tests |

To test a local build, run `yarn package` and import the resulting `.tgz` as described in [Installation](#installation).

Issues and pull requests are welcome.

## License

[MIT](LICENSE)
