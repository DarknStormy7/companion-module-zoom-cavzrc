import type { CompanionActionDefinition } from '@companion-module/base'
import type { ZoomRoomsInstance } from '../utils.js'
import type { ScreenContent } from '../osc.js'
import {
	ROOM_TARGET_OPTIONS,
	MULTI_CHANNEL_OPTIONS,
	channelCommand,
	roomCommand,
	getRoomTarget,
	resolveRoomIDs,
} from './action-room-utils.js'

export enum ActionIdHWIO {
	setHWIOMode = 'setHWIOMode',
	setHWIOInputSelection = 'setHWIOInputSelection',
	setHWIOContentOff = 'setHWIOContentOff',
	setHWIOContentTestSignal = 'setHWIOContentTestSignal',
	setHWIOContentParticipant = 'setHWIOContentParticipant',
	setHWIOContentActiveSpeaker = 'setHWIOContentActiveSpeaker',
	setHWIOContentGallery = 'setHWIOContentGallery',
	setHWIOContentScreenshare = 'setHWIOContentScreenshare',
	setHWIOContentSpotlight = 'setHWIOContentSpotlight',
	setHWIOContentPinGroup = 'setHWIOContentPinGroup',
	setHWIOResolutionFrameRate = 'setHWIOResolutionFrameRate',
	setHWIOAudioMix = 'setHWIOAudioMix',
	setHWIOParticipantSelection = 'setHWIOParticipantSelection',
	setHWIOGallerySelection = 'setHWIOGallerySelection',
	setHWIOScreenshareSelection = 'setHWIOScreenshareSelection',
	setHWIOPinGroupSelection = 'setHWIOPinGroupSelection',
	getHWIOChannelConfig = 'getHWIOChannelConfig',
	getHWIOChannelCount = 'getHWIOChannelCount',
	getHWIOSupportedResolutionFrameRate = 'getHWIOSupportedResolutionFrameRate',
	hwioMapScreens = 'hwioMapScreens',
	hwioShowOnScreen = 'hwioShowOnScreen',
}

/** Paired rooms an action targets; logs when none is paired yet. */
function targetRoomIDs(instance: ZoomRoomsInstance, opt: Record<string, unknown>, what: string): string[] {
	try {
		const { targetType, roomArg } = getRoomTarget(opt)
		const ids = resolveRoomIDs(instance, targetType, roomArg)
		if (ids.length === 0) instance.log('error', `${what}: the room is not paired in CAVZRC (yet).`)
		return ids
	} catch (e) {
		instance.log('error', `${what}: ${e instanceof Error ? e.message : String(e)}`)
		return []
	}
}

export function screenContentFromOptions(opt: Record<string, unknown>): ScreenContent | undefined {
	switch (opt.content) {
		case 'gallery': {
			const page = Number(typeof opt.page === 'string' ? opt.page.trim() : opt.page)
			return Number.isInteger(page) && page >= 1 && page <= 99 ? { kind: 'gallery', page } : undefined
		}
		case 'activeSpeaker':
			return { kind: 'activeSpeaker' }
		case 'screenshare':
			return { kind: 'screenshare' }
		case 'off':
			return { kind: 'off' }
		default:
			return undefined
	}
}

export function GetActionsHWIO(instance: ZoomRoomsInstance): {
	[id in ActionIdHWIO]: CompanionActionDefinition | undefined
} {
	const actions: { [id in ActionIdHWIO]: CompanionActionDefinition | undefined } = {
		[ActionIdHWIO.setHWIOMode]: {
			name: 'HWIO: Set mode',
			options: [
				...ROOM_TARGET_OPTIONS,
				...MULTI_CHANNEL_OPTIONS,
				{ type: 'number', label: 'Mode index', id: 'mode_index', default: 0, min: 0, max: 99 },
			],
			callback: channelCommand(instance, 'setHWIOMode', (o) => [Number(o.mode_index) || 0]),
		},

		[ActionIdHWIO.setHWIOInputSelection]: {
			name: 'HWIO: Set input selection',
			options: [
				...ROOM_TARGET_OPTIONS,
				...MULTI_CHANNEL_OPTIONS,
				{ type: 'number', label: 'Video index', id: 'video_index', default: 0, min: 0, max: 99 },
			],
			callback: channelCommand(instance, 'setHWIOInputSelection', (o) => [Number(o.video_index) || 0]),
		},

		[ActionIdHWIO.setHWIOContentOff]: {
			name: 'HWIO: Content off',
			options: [...ROOM_TARGET_OPTIONS, ...MULTI_CHANNEL_OPTIONS],
			callback: channelCommand(instance, 'setHWIOContentOff'),
		},

		[ActionIdHWIO.setHWIOContentTestSignal]: {
			name: 'HWIO: Content test signal',
			options: [...ROOM_TARGET_OPTIONS, ...MULTI_CHANNEL_OPTIONS],
			callback: channelCommand(instance, 'setHWIOContentTestSignal'),
		},

		[ActionIdHWIO.setHWIOContentParticipant]: {
			name: 'HWIO: Content participant',
			options: [...ROOM_TARGET_OPTIONS, ...MULTI_CHANNEL_OPTIONS],
			callback: channelCommand(instance, 'setHWIOContentParticipant'),
		},

		[ActionIdHWIO.setHWIOContentActiveSpeaker]: {
			name: 'HWIO: Content active speaker',
			options: [...ROOM_TARGET_OPTIONS, ...MULTI_CHANNEL_OPTIONS],
			callback: channelCommand(instance, 'setHWIOContentActiveSpeaker'),
		},

		[ActionIdHWIO.setHWIOContentGallery]: {
			name: 'HWIO: Content gallery',
			options: [...ROOM_TARGET_OPTIONS, ...MULTI_CHANNEL_OPTIONS],
			callback: channelCommand(instance, 'setHWIOContentGallery'),
		},

		[ActionIdHWIO.setHWIOContentScreenshare]: {
			name: 'HWIO: Content screenshare',
			options: [...ROOM_TARGET_OPTIONS, ...MULTI_CHANNEL_OPTIONS],
			callback: channelCommand(instance, 'setHWIOContentScreenshare'),
		},

		[ActionIdHWIO.setHWIOContentSpotlight]: {
			name: 'HWIO: Content spotlight',
			options: [...ROOM_TARGET_OPTIONS, ...MULTI_CHANNEL_OPTIONS],
			callback: channelCommand(instance, 'setHWIOContentSpotlight'),
		},

		[ActionIdHWIO.setHWIOContentPinGroup]: {
			name: 'HWIO: Content pin group',
			options: [...ROOM_TARGET_OPTIONS, ...MULTI_CHANNEL_OPTIONS],
			callback: channelCommand(instance, 'setHWIOContentPinGroup'),
		},

		[ActionIdHWIO.setHWIOResolutionFrameRate]: {
			name: 'HWIO: Set resolution/framerate',
			options: [
				...ROOM_TARGET_OPTIONS,
				...MULTI_CHANNEL_OPTIONS,
				{ type: 'textinput', label: 'Resolution/framerate', id: 'resolution_framerate', default: '' },
			],
			callback: channelCommand(instance, 'setHWIOResolutionFrameRate', (o) => [
				typeof o.resolution_framerate === 'string' ? o.resolution_framerate : '',
			]),
		},

		[ActionIdHWIO.setHWIOAudioMix]: {
			name: 'HWIO: Set audio mix',
			options: [
				...ROOM_TARGET_OPTIONS,
				...MULTI_CHANNEL_OPTIONS,
				{ type: 'number', label: 'Setting index', id: 'setting_index', default: 0, min: 0, max: 99 },
			],
			callback: channelCommand(instance, 'setHWIOAudioMix', (o) => [Number(o.setting_index) || 0]),
		},

		[ActionIdHWIO.setHWIOParticipantSelection]: {
			name: 'HWIO: Select participant',
			options: [
				...ROOM_TARGET_OPTIONS,
				...MULTI_CHANNEL_OPTIONS,
				{ type: 'textinput', label: 'Zoom username', id: 'zoom_username', default: '' },
			],
			callback: channelCommand(instance, 'setHWIOParticipantSelection', (o) => [
				typeof o.zoom_username === 'string' ? o.zoom_username : '',
			]),
		},

		[ActionIdHWIO.setHWIOGallerySelection]: {
			name: 'HWIO: Select gallery',
			options: [
				...ROOM_TARGET_OPTIONS,
				...MULTI_CHANNEL_OPTIONS,
				{ type: 'number', label: 'Gallery index', id: 'gallery_index', default: 0, min: 0, max: 99 },
			],
			callback: channelCommand(instance, 'setHWIOGallerySelection', (o) => [Number(o.gallery_index) || 0]),
		},

		[ActionIdHWIO.setHWIOScreenshareSelection]: {
			name: 'HWIO: Select screenshare',
			options: [
				...ROOM_TARGET_OPTIONS,
				...MULTI_CHANNEL_OPTIONS,
				{ type: 'number', label: 'Screenshare index', id: 'screenshare_index', default: 0, min: 0, max: 99 },
			],
			callback: channelCommand(instance, 'setHWIOScreenshareSelection', (o) => [Number(o.screenshare_index) || 0]),
		},

		[ActionIdHWIO.setHWIOPinGroupSelection]: {
			name: 'HWIO: Select pin group',
			options: [
				...ROOM_TARGET_OPTIONS,
				...MULTI_CHANNEL_OPTIONS,
				{ type: 'number', label: 'Pin group index', id: 'pin_group_index', default: 0, min: 0, max: 99 },
			],
			callback: channelCommand(instance, 'setHWIOPinGroupSelection', (o) => [Number(o.pin_group_index) || 0]),
		},

		[ActionIdHWIO.getHWIOChannelConfig]: {
			name: 'HWIO: Get channel config',
			options: [...ROOM_TARGET_OPTIONS, ...MULTI_CHANNEL_OPTIONS],
			callback: channelCommand(instance, 'getHWIOChannelConfig'),
		},

		[ActionIdHWIO.getHWIOChannelCount]: {
			name: 'HWIO: Get channel count',
			options: [...ROOM_TARGET_OPTIONS],
			callback: roomCommand(instance, 'getHWIOChannelCount'),
		},

		[ActionIdHWIO.hwioMapScreens]: {
			name: 'HWIO: Map screens (find channel numbers by name)',
			description:
				'Put this first on the button, then one "HWIO: Show on screen" per screen. Asks CAVZRC which channel number each Desktop Video Setup name is on now (they can move when the computer with the SDI interfaces restarts).',
			options: [...ROOM_TARGET_OPTIONS],
			callback: async (action) => {
				const ids = targetRoomIDs(instance, action.options, 'Map screens')
				await Promise.all(ids.map(async (id) => instance.OSC?.scanScreens(id)))
			},
		},

		[ActionIdHWIO.hwioShowOnScreen]: {
			name: 'HWIO: Show on screen (by channel name)',
			description:
				'Finds the HWIO channel by its Desktop Video Setup name, e.g. SCREEN_1, and sets what it shows. Waits for "Map screens" when that runs on the same button.',
			options: [
				...ROOM_TARGET_OPTIONS,
				{
					type: 'textinput',
					label: 'Screen (channel name in Desktop Video Setup)',
					id: 'screen',
					default: '',
					useVariables: true,
				},
				{
					type: 'dropdown',
					label: 'Show',
					id: 'content',
					default: 'gallery',
					choices: [
						{ id: 'gallery', label: 'Gallery page' },
						{ id: 'activeSpeaker', label: 'Active speaker' },
						{ id: 'screenshare', label: 'Screen share' },
						{ id: 'off', label: 'Off' },
					],
				},
				{
					type: 'textinput',
					label: 'Gallery page (1 = first page)',
					id: 'page',
					default: '1',
					useVariables: true,
					isVisible: (o) => o.content === 'gallery',
				},
				{
					type: 'number',
					label: 'Wait before the next screen (ms)',
					id: 'gapMs',
					default: 150,
					min: 0,
					max: 10000,
				},
			],
			callback: async (action) => {
				const opt = action.options
				const screen = typeof opt.screen === 'string' ? opt.screen.trim() : ''
				if (!screen) {
					instance.log('error', 'Show on screen: no screen name given.')
					return
				}
				const content = screenContentFromOptions(opt)
				if (!content) {
					instance.log('error', `Show on screen (${screen}): gallery page must be a number from 1 to 99.`)
					return
				}
				const gap = Number(opt.gapMs)
				const gapMs = Number.isFinite(gap) && gap >= 0 ? gap : 150
				const ids = targetRoomIDs(instance, opt, `Show on screen (${screen})`)
				await Promise.all(ids.map(async (id) => instance.OSC?.showOnScreen(id, screen, content, gapMs)))
			},
		},

		[ActionIdHWIO.getHWIOSupportedResolutionFrameRate]: {
			name: 'HWIO: Get supported resolution/framerate',
			options: [...ROOM_TARGET_OPTIONS, ...MULTI_CHANNEL_OPTIONS],
			callback: channelCommand(instance, 'getHWIOSupportedResolutionFrameRate'),
		},
	}

	return actions
}
