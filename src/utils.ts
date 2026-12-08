import type { InstanceBase } from '@companion-module/base'
import type { ZoomRoomsConfig } from './config.js'
import type { OSC } from './osc.js'

export type TargetType = 'roomID' | 'roomName' | 'roomIndex' | 'allRooms'

export interface RoomInfo {
	roomID: string
	roomName: string
	roomIndex: number
}

export interface NdiChannelConfig {
	status: number
	content: string
	selection: string
}

export interface HwioChannelConfig {
	isActive: boolean
	channelName: string
	mode: number
	content: number
	selection: string
	resolutionFps: string
	audioMix: number
}

export interface DanteChannelConfig {
	status: number
	content: string
	selection: string
	signal: string
}

export interface RoomState {
	roomID: string
	roomName: string
	roomIndex: number
	meetingStatus?: string
	participantCount?: number
	muteStatus?: boolean
	cameraStatus?: boolean
	selectedPrimaryCamera?: string
	selectedMic?: string
	selectedSpeaker?: string
	ndiChannelCount?: number
	hwioChannelCount?: number
	danteChannelCount?: number
	ndiChannels?: Record<number, NdiChannelConfig>
	hwioChannels?: Record<string, HwioChannelConfig>
	danteChannels?: Record<number, DanteChannelConfig>
	/** Virtual participants (CAVZRC 7.2.5+ second participantCount value). */
	virtualParticipantCount?: number
	/** Meeting ID reported by CAVZRC 7.2.5+, or last sent with "Join meeting" / "Gallery: Set meeting ID"; cleared when the meeting ends. */
	meetingId?: string
	/** True once CAVZRC 7.2.5+ has reported the meeting ID for the current meeting; polling for it then stops. */
	meetingIdFromCavzrc?: boolean
	galleryMode?: string
	/** Seat names in seat order (seat 1 is usually the room itself), ghosts included. */
	gallerySeats?: string[]
	galleryGridRows?: number
	galleryGridCols?: number
	excludeSelf?: boolean
	excludeHostCoHost?: boolean
	excludeNonVideo?: boolean
	/** HWIO channel number each channel name was last read from (filled by the routing refresh). */
	hwioChannelNumbers?: Record<string, number>
	/** Hosts excluded from the gallery for this call, set by "Gallery: Hosts excluded"; undefined = connection default. Reset when the meeting ends. */
	hostsExcluded?: number
	/** Result of the last "Map screens" run, for the screen_map variable. */
	screenMapStatus?: string
	overlayConfig?: {
		namePosition: number
		showNametag: boolean
		showEmoji: boolean
		showHand: boolean
		showBorder: boolean
	}
}

/** CAVZRC meeting status strings vary in case and spacing ("In Meeting", "in_meeting"). */
export function isInMeetingStatus(status: string | undefined): boolean {
	return (status ?? '').toLowerCase().replace(/[\s_-]/g, '') === 'inmeeting'
}

/** Idle states. "connecting" is neither in nor out of a meeting. */
export function isOutOfMeetingStatus(status: string | undefined): boolean {
	const s = (status ?? '').toLowerCase().replace(/[\s_-]/g, '')
	return s === 'idle' || s === 'notinmeeting'
}

/**
 * Ghost ("not joined") seats: named seats beyond the participants plus the room's own seat.
 * Participants excluded from the gallery (hosts) have no seat, so they are taken off first.
 */
export function ghostSeatCount(room: RoomState | undefined, hostsExcluded = 0): number | undefined {
	if (!room?.gallerySeats || room.participantCount === undefined) return undefined
	return Math.max(0, room.gallerySeats.length - (room.participantCount - hostsExcluded) - 1)
}

/** Hosts excluded from the gallery: the per-call number if set, else the connection default. */
export function effectiveHostsExcluded(
	config: { hostsExcluded?: number } | undefined,
	room: RoomState | undefined,
): number {
	const n = room?.hostsExcluded ?? Number(config?.hostsExcluded ?? 0)
	return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0
}

export interface CavzrcState {
	addedRooms: RoomInfo[]
	pairedRooms: RoomInfo[]
	addedRoomsCount: number
	pairedRoomsCount: number
	rooms: Record<string, RoomState>
}

export function createDefaultState(): CavzrcState {
	return {
		addedRooms: [],
		pairedRooms: [],
		addedRoomsCount: 0,
		pairedRoomsCount: 0,
		rooms: {},
	}
}

export interface ZoomRoomsInstance extends InstanceBase<ZoomRoomsConfig> {
	config: ZoomRoomsConfig
	state: CavzrcState
	OSC: OSC | null
	updateVariableValues: () => void
	refreshVariableDefinitions: () => void
}
