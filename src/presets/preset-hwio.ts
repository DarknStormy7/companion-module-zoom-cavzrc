import { CompanionPresetExt, btn, colorWhite } from './preset-utils.js'
import { ActionIdHWIO } from '../actions/action-hwio.js'

export enum PresetIdHWIO {
	HwioContentOff = 'hwio_content_off',
	HwioContentParticipant = 'hwio_content_participant',
	HwioMapScreens = 'hwio_map_screens',
}

/**
 * Example screens for the "Map screens" preset: replace the names with the
 * channel names from Desktop Video Setup, and add one line per screen.
 */
export const EXAMPLE_SCREENS: [string, 'gallery' | 'activeSpeaker' | 'screenshare', number?][] = [
	['SCREEN_1', 'gallery', 1],
	['SCREEN_2', 'gallery', 2],
	['SCREEN_3', 'activeSpeaker'],
	['SCREEN_4', 'screenshare'],
]

function mapScreensPreset(): CompanionPresetExt {
	const room = { targetType: 'roomIndex', roomIndex: '1' }
	return {
		type: 'button',
		category: 'HWIO',
		name: 'Map screens (example, edit the screen names)',
		style: { text: 'MAP\nSCREENS\n$(cavzrc:room_1_screen_map)', size: '7', color: colorWhite, bgcolor: 0x004080 },
		steps: [
			{
				down: [
					{ actionId: ActionIdHWIO.hwioMapScreens, options: { ...room } },
					...EXAMPLE_SCREENS.map(([screen, content, page]) => ({
						actionId: ActionIdHWIO.hwioShowOnScreen,
						options: { ...room, screen, content, page: String(page ?? 1), gapMs: 150 },
					})),
				],
				up: [],
			},
		],
		feedbacks: [],
	}
}

const defaultOpts = { targetType: 'roomIndex', roomIndex: 1, channel_num: '1' }

export function GetPresetsHWIO(): { [id in PresetIdHWIO]: CompanionPresetExt | undefined } {
	const presets: { [id in PresetIdHWIO]: CompanionPresetExt | undefined } = {
		[PresetIdHWIO.HwioContentOff]: btn('HWIO Off', 'HWIO', ActionIdHWIO.setHWIOContentOff, defaultOpts),

		[PresetIdHWIO.HwioContentParticipant]: btn(
			'HWIO Participant',
			'HWIO',
			ActionIdHWIO.setHWIOContentParticipant,
			defaultOpts,
		),

		[PresetIdHWIO.HwioMapScreens]: mapScreensPreset(),
	}

	return presets
}
