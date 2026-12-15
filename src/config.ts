import { Regex, SomeCompanionConfigField } from '@companion-module/base'

export interface ZoomRoomsConfig {
	host: string
	tx_port: number
	rx_port: number
	oscOutputHeader: string
	/** Before v0.14: one dropdown per query in ms (0 off, -1 on connect only). Read only when the new fields are missing. */
	pollMeetingStatus?: number
	pollParticipantCount?: number
	pollGallerySeats?: number
	pollGallerySettings?: number
	pollChannelRouting?: number
	roomListInterval?: number
	meetingStatusOnConnect?: boolean
	meetingStatusSec?: number
	participantCountOnConnect?: boolean
	participantCountSec?: number
	gallerySeatsOnConnect?: boolean
	gallerySeatsSec?: number
	gallerySettingsOnConnect?: boolean
	gallerySettingsSec?: number
	/** Gallery mode, grid size and exclude options: repeat only while the room is in a meeting. */
	gallerySettingsMeetingOnly?: boolean
	channelRoutingOnConnect?: boolean
	channelRoutingSec?: number
	roomListSec?: number
	stalenessTimeoutSec: number
	/** Participants excluded from the gallery at the start of each call (hosts/co-hosts), for the "not joined" estimate. */
	hostsExcluded?: number
}

export function GetConfigFields(): SomeCompanionConfigField[] {
	return [
		{
			type: 'textinput',
			id: 'host',
			label: 'CAVZRC host (IP)',
			width: 6,
			default: '127.0.0.1',
			regex: Regex.IP,
		},
		{
			type: 'number',
			id: 'tx_port',
			label: 'Receiving Port',
			width: 6,
			default: 9090,
			min: 1,
			max: 65535,
			step: 1,
		},
		{
			type: 'number',
			id: 'rx_port',
			label: 'Transmission Port.  Set to 0 = off)',
			width: 6,
			default: 1234,
			min: 0,
			max: 65535,
			step: 1,
		},
		{
			type: 'textinput',
			id: 'oscOutputHeader',
			label: 'OSC output header (must match CAVZRC)',
			width: 6,
			default: '/roomosc',
		},
		{
			type: 'static-text',
			id: 'pollingInfo',
			label: 'Polling',
			width: 12,
			value:
				'Each query: "Ask on connect" asks once when the connection starts, and again when CAVZRC answers after a silence (e.g. after CAVZRC or the computer restarted). "Then every (seconds)" repeats it; 0 = never, minimum 0.5. Mute and camera status need no polling: CAVZRC sends them when they change.',
		},
		...pollFields('meetingStatus', 'Meeting status', 'recommended 5', true, 5),
		...pollFields(
			'participantCount',
			'Participant count, during a meeting',
			'recommended 2.5',
			true,
			2.5,
			'on connect and when a call starts',
		),
		...pollFields(
			'gallerySeats',
			'Gallery seats and "not joined" count, during a meeting',
			'recommended 30; also read right after the participant count changes',
			true,
			30,
			'on connect and when a call starts',
		),
		{
			type: 'number',
			id: 'hostsExcluded',
			label: 'Hosts without a gallery seat, not counting the room (default per call)',
			tooltip:
				'Participants who have no gallery seat, e.g. hosts and co-hosts when "exclude hosts" is on. Do not count the room itself: its seat is already taken into account. Used to work out "not joined" seats. Change it during a call with "Gallery: Hosts excluded"; it goes back to this number when the call ends. Right value: with no "not joined" seat in the call, room_N_gallery_ghosts shows 0.',
			width: 6,
			default: 0,
			min: 0,
			max: 50,
		},
		...pollFields('gallerySettings', 'Gallery mode, grid size and exclude options', 'recommended 30', true, 30),
		{
			type: 'checkbox',
			id: 'gallerySettingsMeetingOnly',
			label: 'Gallery mode, grid size and exclude options: repeat only during a meeting (also read when a call starts)',
			width: 12,
			default: true,
		},
		...pollFields(
			'channelRouting',
			'HWIO channel routing',
			'recommended 0: "Map screens" reads it when needed',
			true,
			0,
		),
		{
			type: 'number',
			id: 'roomListSec',
			label: 'Room lists (always asked on connect), then every (seconds, 0 = never; recommended 0)',
			width: 12,
			default: 0,
			min: 0,
			max: 3600,
			step: 0.5,
		},
		{
			type: 'dropdown',
			id: 'stalenessTimeoutSec',
			label: 'No-data warning: mark CAVZRC unreachable after',
			width: 6,
			default: 60,
			choices: [
				{ id: 0, label: 'Disabled' },
				{ id: 30, label: '30 seconds of silence' },
				{ id: 60, label: '60 seconds of silence' },
				{ id: 120, label: '2 minutes of silence' },
				{ id: 300, label: '5 minutes of silence' },
			],
		},
	]
}

/** Two fields for one query: ask on connect, then every N seconds. */
function pollFields(
	key: string,
	name: string,
	hint: string,
	onConnect: boolean,
	sec: number,
	when = 'on connect',
): SomeCompanionConfigField[] {
	return [
		{ type: 'checkbox', id: `${key}OnConnect`, label: `${name}: ask ${when}`, width: 6, default: onConnect },
		{
			type: 'number',
			id: `${key}Sec`,
			label: `${name}: then every (seconds, 0 = never; ${hint})`,
			width: 6,
			default: sec,
			min: 0,
			max: 3600,
			step: 0.5,
		},
	]
}

export type PollQuery = 'meetingStatus' | 'participantCount' | 'gallerySeats' | 'gallerySettings' | 'channelRouting'

const OLD_KEYS: Record<PollQuery, keyof ZoomRoomsConfig> = {
	meetingStatus: 'pollMeetingStatus',
	participantCount: 'pollParticipantCount',
	gallerySeats: 'pollGallerySeats',
	gallerySettings: 'pollGallerySettings',
	channelRouting: 'pollChannelRouting',
}

/** Shortest repeat, so CAVZRC is never flooded. */
export const MIN_POLL_MS = 500

/** Seconds typed in a field as a repeat in ms: 0 (never) or at least MIN_POLL_MS. */
export function secondsToMs(sec: unknown): number {
	const n = Number(sec)
	if (!Number.isFinite(n) || n <= 0) return 0
	return Math.max(MIN_POLL_MS, Math.round(n * 1000))
}

/**
 * When a query runs. Reads the v0.14 fields; a connection saved before them (old
 * dropdown in ms: 0 off, -1 on connect only, N every N ms) is read the old way.
 */
export function pollPlan(c: ZoomRoomsConfig | undefined, q: PollQuery): { onConnect: boolean; ms: number } {
	const cfg = (c ?? {}) as unknown as Record<string, unknown>
	const sec = cfg[`${q}Sec`]
	const connect = cfg[`${q}OnConnect`]
	if (sec !== undefined || connect !== undefined) return { onConnect: connect === true, ms: secondsToMs(sec) }
	const old = Number(cfg[OLD_KEYS[q]] ?? 0)
	if (old === -1) return { onConnect: true, ms: 0 }
	if (old > 0) return { onConnect: true, ms: Math.max(MIN_POLL_MS, old) }
	return { onConnect: false, ms: 0 }
}

/** Any use of a query at all (on connect or repeating). */
export function pollEnabled(c: ZoomRoomsConfig | undefined, q: PollQuery): boolean {
	const p = pollPlan(c, q)
	return p.onConnect || p.ms > 0
}

export function roomListMs(c: ZoomRoomsConfig | undefined): number {
	if (c?.roomListSec !== undefined) return secondsToMs(c.roomListSec)
	return Number(c?.roomListInterval ?? 0) > 0 ? Number(c?.roomListInterval) : 0
}

export function gallerySettingsMeetingOnly(c: ZoomRoomsConfig | undefined): boolean {
	// Connections saved before v0.14 kept asking while idle.
	if (c?.gallerySettingsMeetingOnly === undefined) return c?.gallerySettingsSec !== undefined
	return c.gallerySettingsMeetingOnly
}
