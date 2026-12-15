# CAVZRC (Custom AV for Zoom Rooms Controller)

Controls Zoom Rooms through CAVZRC's OSC API. Commands go to CAVZRC, not to the Zoom Room itself. Needs Zoom Rooms 6.5.0+ and CAVZRC 1.2.0+ (7.1.0+ for gallery grid and exclude options, 7.2.5+ for the meeting ID).

## Setup

- **CAVZRC host (IP)**: the machine running CAVZRC.
- **Receiving Port**: same as CAVZRC's Receiving Port.
- **Transmission Port**: same as CAVZRC's Transmission Port; set CAVZRC's Transmission IP to this Companion machine. 0 = no feedbacks or variables.
- **OSC output header**: same as CAVZRC's (default `/roomosc`).

Room actions target a room by ID, name, index (1-based) or all rooms.

## Polling

Each query: **Ask on connect** (also re-asked when CAVZRC answers after a silence) and **Then every (seconds)** (type the value, 0 = never, minimum 0.5). Recommended values are shown in the labels. Participant count and gallery seats are only asked during a meeting; seats are also read 1 s after the participant count changes.

## Screens by name

`room_N_hwio_<name>_channel` holds each HWIO channel's number; use it in any Channel field. **HWIO: Map screens** re-reads the numbers (they can change when the computer with the SDI interfaces restarts), then **HWIO: Show on screen (by channel name)** sets each screen. See the preset **HWIO → Map screens (example)**. Every channel action also has **Several channels** with a wait between channels.

## Gallery "not joined" seats

**Gallery: Clear all seats of the meeting** removes ghosts; people in the call keep their seats. Leave Meeting ID blank to use `room_N_meeting_id`.

`gallery_ghosts = seats − (participants − hosts without a seat) − 1`. Set **Hosts without a gallery seat, not counting the room** so that `gallery_ghosts` is 0 when there is no ghost; change it per call with **Gallery: Hosts excluded**. A trigger every 30 s with **In meeting** + **Gallery has "not joined" seats** → **Clear all seats** clears them automatically.

## Layout

**HWIO: Set gallery grid size** (optionally with the matching tile aspect ratio) and **HWIO: Set tile aspect ratio** change channels one at a time. Each grid change uses more Zoom Rooms memory until the app restarts: only change it when `grid_size` is wrong.

## Join attempt limit

A second **Join meeting** for the same room within 10 s is dropped, so a wrong passcode cannot lock the room out. **Reset join attempt limit** clears it.

Full documentation: the module's README on GitHub.
