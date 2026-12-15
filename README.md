# CAVZRC Companion module

Bitfocus Companion module for **Custom AV for Zoom Rooms Controller (CAVZRC)**. It controls Zoom Rooms over OSC (meetings, NDI/HWIO/Dante outputs, gallery, devices, overlays) and keeps feedbacks and variables up to date from what CAVZRC sends back.

**Requirements:** Zoom Rooms 6.5.0+, CAVZRC 1.2.0+. Gallery grid size and exclude options need CAVZRC 7.1.0+, the meeting ID needs 7.2.5+. The CAVZRC OSC API is in Beta.

> **This is a fork** of [bitfocus/companion-module-zoom-cavzrc](https://github.com/bitfocus/companion-module-zoom-cavzrc), built for rooms that drive many SDI/HDMI outputs. The module in the Companion store is the upstream one and has none of the features below.

## Install

1. Get `zoom-cavzrc-<version>.tgz` (or build it: `yarn install`, then `yarn package`).
2. Copy the contents of its `pkg` folder into Companion's developer modules folder, e.g. `%AppData%\companion\dev\zoom-cavzrc\` on Windows.
3. Quit Companion from the tray and start it again.

Settings and buttons from an older version are converted automatically.

## Setup

| In the Companion connection | Must match in CAVZRC |
| --------------------------- | -------------------- |
| **CAVZRC host (IP)**: the machine running CAVZRC (`127.0.0.1` if the same machine) | |
| **Receiving Port**: where commands are sent | **Receiving Port** |
| **Transmission Port**: where Companion listens (0 = no feedbacks or variables) | **Transmission Port**, with **Transmission IP** = the Companion machine |
| **OSC output header** (default `/roomosc`) | **OSC Output Header** |

Room actions target a room by **ID**, **name**, **index** (1-based, as in CAVZRC's list) or **All rooms**.

## What this fork adds

| Feature | In short | Status |
| ------- | -------- | ------ |
| [Polling](#polling) | Variables fill themselves; each query: ask on connect, then every N seconds | ✅ |
| [Screens by name](#screens-by-name) | Address a screen by its channel name; one button re-maps every screen | ✅ |
| [Several channels](#several-channels) | Any HWIO, NDI or Dante channel action can go to a list of channels | ✅ |
| [Gallery seats](#gallery-seats-and-not-joined-ghosts) | Clear `<name> not joined` seats, exclude options, seat actions; meeting ID read from CAVZRC | ✅ / ⚠️ |
| [HWIO layout](#hwio-layout) | Gallery grid size and tile aspect ratio per output | ✅ |
| [Automation](#automation-with-companion-triggers) | Clear ghosts and change the layout by participant count, with no operator | ✅ |
| [Fixes](#fixes-compared-with-upstream) | Room index, room lists, "In meeting", variables in fields, connection health | ✅ |

✅ tested on a live room · ⚠️ not tested live yet

### Polling

Each query has two settings in the connection. New connections start with the recommended values, shown in each label.

- **Ask on connect**: once when the connection starts, and again when CAVZRC answers after a silence (e.g. after CAVZRC or the computer restarted).
- **Then every (seconds)**: type any number, e.g. `2.5`. `0` = never repeat, minimum 0.5.

| Query | Recommended | Note |
| ----- | ----------- | ---- |
| Meeting status | 5 s | also while idle, to notice the next call |
| Participant count | 2.5 s | only during a meeting |
| Gallery seats and "not joined" count | 30 s | only during a meeting; also read 1 s after the participant count changes |
| Gallery mode, grid size, exclude options | 30 s | **Repeat only during a meeting** (on by default) |
| HWIO channel routing | on connect | **Map screens** reads it again when needed |
| Room lists | always on connect | also when a reply comes from an unknown room |

Participant count, seats and gallery settings are also asked when a call starts. Mute and camera status need no polling: CAVZRC sends them. **Refresh all now** asks for everything once.

### Screens by name

CAVZRC commands take a channel number, and DeckLink channel numbers can change when the computer the SDI interfaces are connected to (e.g. over Thunderbolt) restarts. Not every time, but then buttons send content to the wrong screen.

**Channel variables.** The module creates `$(cavzrc:room_N_hwio_<name>_channel)` for each HWIO channel name (lowercased, anything other than a letter or digit becomes `_`; "Screen A-1" gives `room_1_hwio_screen_a_1_channel`). Put it in the **Channel** field of any HWIO, NDI or Dante action. If the name is unknown the action sends nothing and logs an error; it never falls back to channel 1.

**One button to re-map every screen:**

1. **HWIO: Map screens**: asks CAVZRC each channel's name, one at a time, waiting for each answer, and updates the channel variables.
2. **HWIO: Show on screen (by channel name)**, one per screen: the name from Desktop Video Setup (case and punctuation ignored) and what to show: Gallery page, Active speaker, Screen share or Off.

Put "Map screens" first; the screens wait for it and then run one after the other (**Wait before the next screen**, default 150 ms). `$(cavzrc:room_N_screen_map)` shows the result (`13 OK`, `12 OK, missing: SCREEN_7`, `Failed: CAVZRC did not answer`). The preset **HWIO → Map screens (example)** has four placeholder screens to rename. A Companion trigger can press the button after a restart.

### Several channels

Every HWIO, NDI and Dante channel action has a **Several channels** box (off by default): a list such as `1,3,$(cavzrc:room_1_hwio_screen_b_channel)` and a **Wait between channels** (default 250 ms), so CAVZRC is not hit all at once. An entry that is not a number is skipped with a warning.

### Gallery seats and "not joined" ghosts

In **Assigned** distribution mode a seat keeps a person's name after they leave or rename, shown as `<name> not joined`.

- ✅ **Gallery: Clear all seats of the meeting**: ghosts disappear, people in the call keep their screens.
- ✅ **Gallery: Delete seat** (the X in CAVZRC's Gallery Assignments window), **Set distribution mode**, **Exclude self / hosts / no-video**.
- ⚠️ **Assign participant to seat**, **Swap two seats**, **Reload assignments from CSV**, **Exclude participant by name**.
- Feedbacks: **Gallery has "not joined" seats**, **Gallery distribution mode is**.

**Meeting ID.** Seat actions need it; leave their field blank to use `room_N_meeting_id`. CAVZRC 7.2.5+ reports it (asked when a call starts, until answered), also for calls started from the tablet. Older CAVZRC: it comes from **Join meeting** or **Gallery: Set meeting ID**. It is cleared when the call ends.

**Counting ghosts.** CAVZRC does not mark ghost seats, so the module counts them: `gallery_ghosts = seats − (participants − hosts without a seat) − 1 (the room's seat)`. Set **Hosts without a gallery seat, not counting the room** in the connection; in a call with no ghost, the right number makes `gallery_ghosts` show 0. For calls with more or fewer hosts, **Gallery: Hosts excluded** (+1, −1, set, back to default) changes it until the call ends; `room_N_hosts_excluded` shows the value. A wrong number either misses a ghost or clears once for nothing.

### HWIO layout

- **HWIO: Set gallery grid size**, optionally with the matching tile aspect ratio.
- **HWIO: Set tile aspect ratio** on one or more channels: matching the current grid (recommended), a preset, or a custom value. On 1920x1080: 1x1/2x2/3x3 = 1.778, 1x2 = 0.889, 2x3 = 1.185, 3x4 = 1.333.
- **HWIO: Get layout settings**.

The grid changes first, then after **Wait after the grid change** (500 ms) the channels one at a time (**Wait between channels**, 250 ms).

⚠️ Each grid change makes Zoom Rooms use more memory until the app restarts. Only change the grid when it is wrong.

### Automation with Companion triggers

Variables below are for room 1, with the connection named `cavzrc`.

**Clear "not joined" seats.** Event **Time interval** 30 s. Conditions **In meeting** and **Gallery has "not joined" seats**. Action **Gallery: Clear all seats of the meeting**, Meeting ID blank. Needs the hosts number set (see above), and seats and participant count polling on. Catches leaves, renames and rejoins under another name.

**Layout by participant count.** One trigger per grid, with events **On condition becoming true** and **Time interval** 30 s. Conditions: **In meeting**, a `room_1_participant_count` range, and `$(cavzrc:room_1_grid_size)` ≠ this trigger's grid. Action: **HWIO: Set gallery grid size** with the matching aspect ratio and the gallery channels. Leave a gap between ranges (e.g. `< 15` for 1x1, `> 15 and < 26` for 1x2) so a count at the boundary does not flip the layout back and forth. Use the participant count, not `gallery_seats`, which includes ghosts.

### Fixes compared with upstream

- **Room index is 1-based**, as in CAVZRC (upstream added 1 again).
- **Room variables by position**: `room_1_*` … `room_10_*` follow CAVZRC's list order; `room_N_cavzrc_index` shows CAVZRC's own index.
- **Room lists stay current**: a resent list replaces the old one; both spellings CAVZRC uses are accepted.
- **"In meeting"** is only true in a meeting, not while connecting.
- **Variables in action fields** are resolved before sending.
- **Connection health**: after the chosen silence the connection turns red and a probe is sent; it recovers when data returns.

## All actions

- **Meetings:** join (ID, passcode, name), start instant, leave, reset join attempt limit.
- **Room lists:** get added/paired room list and count.
- **NDI / HWIO / Dante:** content (off, participant, active speaker, gallery, screenshare, spotlight, pin group, test signal, mix), selections, HWIO mode, input, resolution/frame rate, audio mix, get config/count.
- **Gallery and layout:** see above.
- **Devices:** mic, camera and speaker selection; mute/unmute; camera start/stop and display name; multi-camera.
- **Overlays:** name tag (and alignment), emoji, hand raise, active speaker; get settings.
- **Content share:** device share, camera share, stop.
- **Room:** room info, participant count, meeting status, camera preset, pair/unpair, rename participant, set active speaker.
- **Companion rooms:** list, camera list, camera display name, camera on/off.

## Feedbacks

Room is paired · In meeting · Mic unmuted · Camera on · Gallery has "not joined" seats · Gallery distribution mode is · HWIO channel active · HWIO channel selection matches.

## Variables

- **Global:** `added_rooms_count`, `paired_rooms_count`, `added_rooms_list`, `paired_rooms_list`.
- **Per room (`room_1` … `room_10`):** `id`, `cavzrc_index`, `name`, `meeting_status`, `participant_count`, `virtual_participant_count` (7.2.5+), `mute`, `camera`, `ndi_count`, `hwio_count`, `dante_count`, `meeting_id`, `gallery_mode`, `gallery_seats`, `gallery_names`, `gallery_ghosts`, `hosts_excluded`, `grid_size`, `exclude_self`, `exclude_hosts`, `exclude_no_video`, `screen_map`.
- **Per channel:** `room_N_hwio_<name>_active/mode/content/selection/resolution_fps/audio_mix/channel`, `room_N_ndi_<index>_*`, `room_N_dante_<index>_*`.

## Join attempt limit

A wrong passcode is cached by Zoom Rooms, and repeated attempts can lock the room out of that meeting. The module therefore drops a second **Join meeting** for the same room within 10 seconds (logged as a warning). The limit resets when the room enters a meeting, or with **Reset join attempt limit**.

To clear a cached wrong passcode on a Mac running Zoom Rooms: Finder → **Go → Go to Folder** → `/Library/Application Support/zoom.us`, move the **data** folder to the Trash, and restart Zoom Rooms.

## License

MIT. See [LICENSE](LICENSE).
