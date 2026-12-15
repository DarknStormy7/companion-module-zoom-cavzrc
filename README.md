# CAVZRC Companion module

Bitfocus Companion module for **Custom AV for Zoom Rooms Controller (CAVZRC)**. Control Zoom Rooms via OSC from Companion: join/leave meetings, mute, NDI/HWIO/Dante outputs, device settings, overlays, content share, and more. Feedbacks and variables update when CAVZRC sends OSC back to Companion.

**Requirements:** Zoom Rooms 6.5.0+, CAVZRC 1.2.0+ (7.1.0+ for the gallery grid size and exclude options, 7.2.5+ for the meeting ID). The CAVZRC OSC API is in Beta.

> **This is a fork** of [bitfocus/companion-module-zoom-cavzrc](https://github.com/bitfocus/companion-module-zoom-cavzrc), built for rooms that drive many SDI/HDMI outputs from CAVZRC. The module in the Companion store is the upstream one and does not have these changes. To use this fork, see [Install this fork](#install-this-fork-in-companion).

---

## What this fork adds

### Overview

| Feature | In short | Status |
| ------- | -------- | ------ |
| [Polling](#polling-one-setting-per-query) | Variables fill themselves; per query: ask on connect, then every N seconds (typed, recommended value by default) | ✅ |
| [Channels by name](#channels-by-name) | Put `$(cavzrc:room_1_hwio_<name>_channel)` in a Channel field, so a button follows a screen even if its number changes | ✅ |
| [Map screens with one button](#map-screens-with-one-button) | One button finds every screen's channel number by name and puts the right content on it | ✅ |
| [Several channels](#several-channels-in-one-action) | Every HWIO, NDI and Dante channel action can target a list of channels, one after the other | ✅ |
| [Gallery seats](#gallery-not-joined-seats-cavzrc-71) | Clear `<name> not joined` seats (set how many hosts have no seat), exclude options, assign and swap seats (CAVZRC 7.1) | ✅ / ⚠️ |
| [Meeting ID](#the-meeting-id) | Read from CAVZRC 7.2.5+ automatically, so ghost clearing works for tablet joins | ✅ |
| [HWIO layout](#hwio-layout) | Gallery grid size and tile aspect ratio per output, applied one channel at a time | ✅ |
| [Automation with triggers](#automation-with-companion-triggers) | Clear "not joined" seats and change the layout by participant count, with no operator | ✅ |
| [Fixes](#fixes) | Room index, room lists, "In meeting" feedback, variables in action fields, connection health | ✅ |

✅ tested on a live room (CAVZRC 7.1.0, and 7.2.5 for the meeting ID) · ⚠️ not tested live yet

### Install this fork in Companion

1. Download the module package (`zoom-cavzrc-<version>.tgz`) built from this repository, or build it: `npm install`, `npx tsc -p tsconfig.build.json`, `npx companion-module-build`.
2. Extract it and copy the contents of its `pkg` folder into Companion's developer modules folder, e.g. `%AppData%\companion\dev\zoom-cavzrc\` on Windows.
3. Quit Companion from the tray and start it again. The connection shows the new version number.

Existing buttons keep working: settings and channel numbers from an older version are converted automatically.

### Polling, one setting per query

Upstream never asked CAVZRC for status, so variables stayed empty until a button asked. Each query now has two settings in the connection. A new connection starts with the recommended values, shown in each label; type your own to change them:

- **Ask on connect**: asks once when the connection starts, and again when CAVZRC answers after a silence (for example after Zoom Rooms or CAVZRC restarted).
- **Then every (seconds)**: type any number, e.g. `2.5` or `45`. `0` = never repeat. Minimum 0.5 s.

| Query | Default | Note |
| ----- | ------- | ---- |
| Meeting status | on connect, every 5 s | keeps running while idle, to notice the next call |
| Participant count | on connect, every 2.5 s | only during a meeting, and asked when a call starts; CAVZRC 7.2.5+ also gives `room_N_virtual_participant_count` |
| Gallery seats and "not joined" count | on connect, every 30 s | only during a meeting; also read 1 s after the participant count changes, so a leave or rename is seen at once; asks for the meeting ID until it is known (CAVZRC 7.2.5+) |
| Gallery mode, grid size, exclude options | on connect, every 30 s | **Repeat only during a meeting** (on by default) stops it while idle and reads it when a call starts |
| HWIO channel routing | on connect | fills the channel number of each screen name; **Map screens** reads it when needed |
| Room lists | always on connect | then every N seconds, 0 by default; also asked again when a reply comes from an unknown room |

Settings from an older version are converted automatically, so nothing changes until you edit them. Mute and camera status need no polling: CAVZRC sends them when they change. The **Refresh all now** action asks for everything once.

### Channels by name

CAVZRC commands only take a channel number. With **HWIO channel routing** polling on, the module reads every HWIO channel and creates one variable per channel name, holding its number:

- `$(cavzrc:room_N_hwio_<name>_channel)`: the name is lowercased and anything other than a letter or digit becomes `_`. Example: a channel named "Screen A-1" on channel 3 gives `$(cavzrc:room_1_hwio_screen_a_1_channel)` = `3`.

The **Channel** field of every HWIO, NDI and Dante action accepts a number or a variable. Put the variable there and the button follows the screen even if channel numbers change after a restart. If the name is unknown, the variable is empty and the action sends nothing (an error is logged); it never falls back to channel 1.

### Map screens with one button

The DeckLink channel numbers can change when the computer the SDI interfaces are connected to (e.g. over Thunderbolt) restarts. It does not happen every time, but when it does, buttons that use a channel number send content to the wrong screen. Two actions find each screen again by its Desktop Video Setup channel name and re-apply its content, from one Companion button:

1. **HWIO: Map screens (find channel numbers by name)**: asks CAVZRC for the HWIO channel count, then the name of each channel, one at a time (each question waits up to 400 ms for its answer, so a channel that stays silent never shifts the others). Only enabled channels with a name count. The `room_N_hwio_<name>_channel` variables are updated with the new numbers.
2. **HWIO: Show on screen (by channel name)**, one per screen: the **Screen** name as typed in Desktop Video Setup (case, spaces and punctuation are ignored), and what to **Show**: Gallery page (1 = first page), Active speaker, Screen share or Off. A gallery screen gets "Content gallery", then 200 ms later "Gallery selection". **Wait before the next screen** defaults to 150 ms.

Put "Map screens" first on the button and the screens after it. The screens wait for the scan to finish and then go one after the other, so the button works whether Companion runs its actions at the same time or in sequence. A screen name that is not found is skipped and listed.

`$(cavzrc:room_N_screen_map)` shows the result: `Scanning…`, `13 OK`, `12 OK, missing: SCREEN_7`, or `Failed: CAVZRC did not answer`. Put it in the button text.

**Preset:** Presets → HWIO → **Map screens (example, edit the screen names)** has "Map screens" plus four example screens (`SCREEN_1` … `SCREEN_4`). Drag it onto a page, set the room, replace the names with your own Desktop Video Setup channel names, and add one "Show on screen" per screen.

Buttons that already use a channel number variable can use `$(cavzrc:room_N_hwio_<name>_channel)`, which "Map screens" keeps up to date.

To run it by itself after a restart, add a Companion trigger (e.g. on startup, or when `$(cavzrc:room_1_meeting_status)` changes) that presses the button.

### Several channels in one action

Every HWIO, NDI and Dante channel action (content off, test signal, participant, active speaker, gallery, screenshare, spotlight, pin group, the selections, mode, input, resolution, audio mix, channel reads) has an optional **Several channels** box. It is off by default.

- **Channels**: a list of numbers and/or variables, e.g. `1,3,$(cavzrc:room_1_hwio_screen_b_channel)`.
- **Wait between channels (ms)**: default 250, editable. The first channel is sent at once, the others one after the other, so CAVZRC is not hit with everything at the same time.

An entry that is not a number (such as an unknown name) is skipped with a warning; the other channels still get the command.

### Gallery ("not joined" seats), CAVZRC 7.1

In **Assigned** distribution mode a seat keeps a person's name after they leave or rename, shown as `<name> not joined`. New actions:

- ✅ **Gallery: Clear all seats of the meeting**: removes every seat; people still in the call are seated again, "not joined" seats are not. ✅ Tested live: the "not joined" seats disappear and the people in the call stay on their screens.
- ✅ **Gallery: Delete seat**: removes one seat, like the X in the CAVZRC Gallery Assignments window.
- ✅ **Gallery: Set distribution mode**.
- ⚠️ **Gallery: Assign participant to seat**, **Swap two seats**, **Reload assignments from CSV**.
- ✅ **Gallery: Exclude self / hosts / no-video**.
- ⚠️ **Gallery: Exclude participant by name**.

New feedbacks: **Gallery has "not joined" seats** and **Gallery distribution mode is**.

✅ Clearing "not joined" seats automatically works in real calls, including someone leaving or renaming, once the module knows how many participants have no seat (hosts excluded from the gallery): see [Automation with Companion triggers](#automation-with-companion-triggers).

### The meeting ID

The seat actions above need the meeting ID. Leave their Meeting ID field blank to use `room_N_meeting_id`.

- **CAVZRC 7.2.5 or newer:** the module asks for it (`getMeetingId`) when a meeting starts and then with each gallery seat poll until CAVZRC answers, also for meetings started from the tablet. After that it is not asked again until the next meeting. ✅ Tested live on CAVZRC 7.2.5.
- **Older CAVZRC:** CAVZRC does not send it. It is kept from this module's **Join meeting** action, or stored by hand with **Gallery: Set meeting ID** (the ID is shown in the CAVZRC Gallery Assignments dropdown).

The stored ID is cleared when the room goes back to an idle status.

### HWIO layout

- **HWIO: Set gallery grid size**: the "Hardware output gallery size", optionally with the matching tile aspect ratio.
- **HWIO: Set tile aspect ratio**: one or more channels (`1,3,4,5`), with the ratio that matches the current gallery grid (recommended), a preset per layout, or a custom value.
- **HWIO: Get layout settings**.

Tile aspect ratios that fill a 1920x1080 output: 1x1, 2x2, 3x3, 4x4 = 1.778 · 1x2 = 0.889 · 2x1 = 3.556 · 2x3 = 1.185 · 3x4 = 1.333.

To avoid freezing CAVZRC, the grid is changed first, then the module waits (**Wait after the grid change**, default 500 ms) and changes the channels one at a time (**Wait between channels**, default 250 ms). Both are editable.

⚠️ Each grid change makes Zoom Rooms use more memory, until the Zoom Rooms app is restarted. Change the grid only when it is wrong (see the triggers below).

### Automation with Companion triggers

No module setting is needed: build these in Companion under **Triggers**. Variables are shown for room 1 with the connection labelled `cavzrc`.

**Clear "not joined" seats**

1. In the connection settings, set **Hosts without a gallery seat, not counting the room** to the number of participants who have no seat (hosts and co-hosts when "exclude hosts" is on). Don't count the room itself: its seat is already taken into account. To find it: in a call with no "not joined" seat, pick the number that makes `$(cavzrc:room_1_gallery_ghosts)` show 0.
2. For calls with more or fewer hosts, give staff buttons with **Gallery: Hosts excluded** (+1, -1, set, back to default) and show `$(cavzrc:room_1_hosts_excluded)` on them. The number goes back to the default when the call ends.
3. Trigger: event **Time interval** 30 s (also gives people time to rejoin); conditions **In meeting** and **Gallery has "not joined" seats**; action **Gallery: Clear all seats of the meeting**, Meeting ID blank. People still in the call keep their seats.

This catches someone leaving, renaming or rejoining under another name. Needs `room_1_meeting_id` (read from CAVZRC 7.2.5+, otherwise from **Join meeting** or **Gallery: Set meeting ID**) and **Gallery seats** and **Participant count** polling on. "Not joined" seats are worked out from counts (CAVZRC does not mark them), so a wrong hosts number either misses a ghost or clears once for nothing.

**Gallery layout by participant count**

One trigger per layout, each with two events: **On condition becoming true** (reacts at once) and **Time interval** 30 s (fixes a grid changed by hand). Conditions: **In meeting**, the participant count range, and `$(cavzrc:room_1_grid_size)` ≠ the trigger's own grid, so the grid is only sent when it is wrong. Action: **HWIO: Set gallery grid size** with **Also set the matching tile aspect ratio** and the list of gallery channels.

Example for 11 gallery screens and 3 hosts who should not count (room, whiteboard, coordinator):

| Grid | `room_1_participant_count` |
| ---- | -------------------------- |
| 1x1 | < 15 |
| 1x2 | > 15 and < 26 |
| 2x2 | > 26 and < 48 |
| 2x3 | > 48 and < 70 |
| 3x3 | > 70 |

The counts left out (15, 26, 48, 70) are dead zones where nothing changes, so a 4th host or someone leaving and rejoining at a boundary does not flip the layout. Use the participant count rather than `gallery_seats`: seats include "not joined" ghosts.

CAVZRC does not report who is host or co-host, so hosts are left out by shifting the numbers.

### Fixes

- **Room index is 1-based.** CAVZRC numbers rooms from 1; upstream added 1 again, so "room index" targets driven from variables hit the wrong room.
- **Room variables by position.** `room_1_*` … `room_10_*` are filled in CAVZRC list order even when replies arrive out of order or with gaps. `room_N_cavzrc_index` shows CAVZRC's own index.
- **Room lists stay current.** A resent list replaces the old one, so removed rooms drop out. Both `pairedRoomList` (what CAVZRC sends) and `pairedRoomsList` (what the API document says) are accepted, same for the added list.
- **"In meeting" means in a meeting.** The feedback is only true for "In Meeting", not while the room is still connecting.
- **Variables in action fields work.** Fields that accept variables (room ID, name, index, channels…) used to be sent with `$(...)` still in them; they are now resolved first.
- **Connection health.** When nothing arrives from CAVZRC for the chosen time, the connection turns red and a probe is sent; it recovers by itself when data comes back.

**Repository (upstream):** [github.com/bitfocus/companion-module-zoom-cavzrc](https://github.com/bitfocus/companion-module-zoom-cavzrc)

---

## Configuration

Add a connection in Companion: **Connections** → **Add connection** → **Zoom** → **CAVZRC Companion module** (or **CAVZRC**). Then set:

| Field | Meaning |
| ------- | -------- |
| **CAVZRC host (IP)** | IP of the machine running CAVZRC (use `127.0.0.1` if Companion and CAVZRC are on the same machine). |
| **CAVZRC Receiving Port** | Must match CAVZRC’s **Receiving Port** (Companion sends commands here). |
| **Companion listen port** | Must match CAVZRC’s **Transmission Port** (CAVZRC sends status/feedback here). Use **0** to disable feedback and variables. |
| **OSC output header** | Must match CAVZRC’s **OSC Output Header** (default `/roomosc`). |

**In CAVZRC:** Set **Transmission IP** to the machine running Companion (e.g. `127.0.0.1` for same machine), and **Transmission Port** to the same value as **Companion listen port** above. Set **Receiving Port** to the same value as **CAVZRC Receiving Port** above.

**Room targeting:** Most actions can target a single room by **Room ID**, **Room name**, or **Room index** (1-based), or **All rooms**.

---

## What the module can do

The module exposes CAVZRC’s OSC controls so you can drive Zoom Rooms from Companion buttons, feedbacks, and variables.

### Join / leave

- **Join meeting** — Join by meeting ID (and optional password, user name). Target one room or all rooms. A 10-second cooldown is enforced between join attempts for the same room target to prevent Zoom from locking the room out after repeated wrong-passcode attempts (see [Join attempt rate limiting](#join-attempt-rate-limiting) below).
- **Start meeting** — Start an instant meeting. Target one room or all rooms.
- **Leave meeting** — Leave the current meeting. Target one room or all rooms.
- **Reset join attempt limit** — Immediately clear the join cooldown for a specific room target or all rooms, allowing a new attempt without waiting.

### Room list (global)

- **Get added room list** — Request the list of added rooms from CAVZRC.
- **Get paired room list** — Request the list of paired rooms.
- **Get added room count** / **Get paired room count** — Request counts.

### NDI

- Set NDI channel **content**: Off, Participant, Active Speaker, Gallery, Screenshare, Spotlight, Pin Group.
- Set **participant**, **gallery**, **screenshare**, or **pin group** selection (with index) for a channel.
- **Get NDI channel config** / **Get NDI channel count** — Query NDI setup.

### HWIO (hardware I/O)

- Set **mode** (e.g. pass-through, mix).
- Set **input selection** and **content**: Off, Test Signal, Participant, Active Speaker, Gallery, Screenshare, Spotlight, Pin Group.
- Set **resolution/frame rate**, **audio mix**, and participant/gallery/screenshare/pin selection per channel.
- **Get HWIO channel config** / **channel count** / **supported resolution and frame rate**.
- **Map screens** and **Show on screen (by channel name)**: see [Map screens with one button](#map-screens-with-one-button).

### Dante

- Set Dante channel **content**: Off, Participant, Mix, Screenshare; set **participant selection** (with index).
- **Get Dante channel config** / **channel count**.

### Device (per room)

- **Mic:** Set room mic (by name), get mic list, **mute** / **unmute** mic, get selected mic.
- **Camera:** Set **main camera**, set **multi-camera on/off** (by name), **start** / **stop** camera, get camera list, get selected primary/multi cameras, **set camera display name**.
- **Speaker:** Set room speaker (by name), get speaker list, get selected speaker.

### Overlays (per room)

- **Name tag:** Enable/disable name tag overlay; **set name tag alignment** (left/center/right).
- **Emoji**, **hand raise**, **active speaker** overlays — enable/disable each.
- **Get overlay settings** — Query current overlay state.

### Content share (per room)

- **Start device share** / **Start camera share** (with optional camera name) / **Stop share**.

### Room / meeting (per room)

- **Get room info**, **participant count**, **meeting status**.
- **Activate camera preset** (by preset index).
- **Pair room** / **Unpair room**.
- **Rename participant** (current name → new name).
- **Set active speaker** — self or a participant by name.

### Companion rooms (Companion Room feature)

- **Get companion room list** — List Companion rooms.
- **Get companion room camera list** (by companion room ID).
- **Set companion room camera display name** / **camera off** / **camera on** (by companion room ID and camera device name).

---

## Feedbacks

- **Room is paired** — True when the chosen room is in the paired list.
- **In meeting** — True when the chosen room is in a meeting ("In Meeting", not "connecting").
- **Gallery has "not joined" seats** — True when the gallery has more named seats than participants plus the room.
- **Gallery distribution mode is** — True when the room uses the chosen mode.
- **HWIO channel active** / **HWIO channel selection matches** — React to routing changes.
- **Mic unmuted** — True when the room mic is unmuted.
- **Camera on** — True when the room camera is on.

Room options for feedbacks are filled from the list of paired/added rooms reported by CAVZRC.

---

## Variables

Updated from CAVZRC when the **Companion listen port** is set (non-zero):

- **added_rooms_count**, **paired_rooms_count** — Counts of added and paired rooms.
- **added_rooms_list**, **paired_rooms_list** — Comma-separated room names.
- **room_1** … **room_10** — Per-room: **id**, **cavzrc_index**, **name**, **meeting_status**, **participant_count**, **mute** (Muted/Unmuted), **camera** (On/Off), **ndi_count** / **hwio_count** / **dante_count**.
- Gallery, per room: **meeting_id** (from CAVZRC 7.2.5+, Join meeting or Set meeting ID), **virtual_participant_count** (CAVZRC 7.2.5+), **gallery_mode**, **gallery_seats**, **gallery_ghosts** (estimated "not joined" seats, after taking off **hosts_excluded**), **hosts_excluded**, **gallery_names**, **grid_size** (e.g. `1x2`), **exclude_self**, **exclude_hosts**, **exclude_no_video**, **screen_map** (result of the last Map screens).
- Channels, per room: `room_N_hwio_<name>_active/mode/content/selection/resolution_fps/audio_mix/channel`, `room_N_ndi_<index>_*`, `room_N_dante_<index>_*`. `_channel` is the HWIO channel number, useful when channels move after a restart.

Use these in button labels, stream deck text, or conditional logic.

---

## Join attempt rate limiting

When a **Join meeting** action is triggered with an incorrect passcode, Zoom Rooms caches the bad passcode and CAVZRC may retry the join internally. If this happens too many times, Zoom locks the room out of that meeting entirely — even blocking subsequent manual join attempts from the room controller.

To prevent this, the module enforces a **10-second cooldown per room target** after each join attempt. If a second join command arrives for the same target within 10 seconds (e.g. from a held button, a rapid trigger, or an automation), it is silently dropped and a warning is logged in Companion.

The cooldown resets automatically when the room successfully enters a meeting. It can also be cleared immediately using the **Reset join attempt limit** action, which is useful when you have corrected a wrong passcode and want to retry without waiting.

> **Note:** The cooldown prevents Companion from spamming join commands, but it cannot prevent CAVZRC from retrying internally after receiving a single command. If you enter a wrong passcode, Zoom Rooms will cache it. Clearing that cached passcode requires action on the machine running Zoom Rooms — it is not something the Companion module can control.

### Clearing a cached wrong passcode

If a bad passcode has been cached and manual join attempts fail before you can enter a new passcode, clear the Zoom app cache on the machine running Zoom Rooms:

1. Click the **Finder** icon in the Dock (or press **⌘ + Space** and search for Finder).
2. In the menu bar, click **Go** → **Go to Folder**.
3. Enter `/Library/Application Support/zoom.us` and press Return.
4. Right-click the **data** folder and select **Move to Trash**.
5. Restart Zoom Rooms.

This removes the locally cached meeting credentials and allows a clean join attempt.

---

## License

MIT. See [LICENSE](LICENSE) in this repository.
