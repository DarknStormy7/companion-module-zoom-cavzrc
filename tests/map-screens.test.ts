import { UDPPort } from 'osc'
import { OSC } from '../src/osc.js'
import { GetActions } from '../src/actions.js'
import { GetPresetList } from '../src/presets.js'
import { createMockInstance } from './helpers/mock-instance.js'
import type { ZoomRoomsInstance } from '../src/utils.js'

type MockPort = { send: jest.Mock; on: jest.Mock; open: jest.Mock; close: jest.Mock }

const ROOM = 'room-a'

function arg(type: string, value: unknown) {
	return { type, value }
}

function setup() {
	const { instance } = createMockInstance()
	const inst = instance as unknown as Record<string, unknown>
	inst.config = { host: '127.0.0.1', tx_port: 9090, rx_port: 1234, oscOutputHeader: '/roomosc', pollChannelRouting: 0 }
	inst.setVariableValues = jest.fn()
	const osc = new OSC(instance)
	inst.OSC = osc
	const results = (UDPPort as jest.Mock).mock.results
	const port = results[results.length - 1]?.value as MockPort
	const on = (event: string) =>
		port.on.mock.calls.find((c: unknown[]) => c[0] === event)?.[1] as (...a: unknown[]) => void
	on('ready')()
	const send = (address: string, args: ReturnType<typeof arg>[]) => on('message')({ address, args })
	const roomMsg = (path: string, ...args: ReturnType<typeof arg>[]) =>
		send(`/roomosc/${path}`, [arg('s', ROOM), arg('s', 'Studio 1'), arg('i', 1), ...args])
	send('/roomosc/pairedRoomList', [arg('i', 1), arg('i', 1), arg('s', ROOM), arg('s', 'Studio 1')])
	const sent = () =>
		port.send.mock.calls.map((c: unknown[]) => {
			const m = c[0] as { address: string; args: { value: unknown }[] }
			return [m.address.replace('/zoomRooms/', ''), ...m.args.map((a) => a.value)].join(' ')
		})
	port.send.mockClear()
	const actions = GetActions(instance as ZoomRoomsInstance)
	const run = async (id: string, options: Record<string, unknown>) =>
		(actions[id] as unknown as { callback: (e: { options: Record<string, unknown> }) => Promise<void> }).callback({
			options: { targetType: 'roomIndex', roomIndex: '1', ...options },
		})
	return { osc, port, instance, roomMsg, sent, run }
}

/** CAVZRC stand-in: answers count and channel config questions from a table. */
function answer(t: ReturnType<typeof setup>, channels: Record<number, string | null>, count: number) {
	t.port.send.mockImplementation((m: { address: string; args: { value: unknown }[] }) => {
		const cmd = m.address.replace('/zoomRooms/roomID/', '')
		if (cmd === 'getHWIOChannelCount') void Promise.resolve().then(() => t.roomMsg('channelCountHWIO', arg('i', count)))
		if (cmd === 'getHWIOChannelConfig') {
			const ch = m.args[1].value as number
			const name = channels[ch]
			if (name === null) return // this channel never answers
			void Promise.resolve().then(() =>
				t.roomMsg('channelConfigHWIO', arg('T', !!name), arg('s', name ?? ''), arg('i', 1), arg('i', 0)),
			)
		}
	})
}

describe('Map screens', () => {
	beforeEach(() => {
		jest.useFakeTimers()
		;(UDPPort as jest.Mock).mockClear()
	})
	afterEach(() => jest.useRealTimers())

	it('finds channels by name, then sets each screen in order, waiting for the scan', async () => {
		const t = setup()
		// Channel 2 never answers: it must not shift the names after it.
		answer(t, { 1: 'SCREEN_B', 2: null, 3: 'SCREEN_A', 4: 'SCREEN_C' }, 4)
		const done = Promise.all([
			t.run('hwioMapScreens', {}),
			t.run('hwioShowOnScreen', { screen: 'SCREEN_A', content: 'gallery', page: '9', gapMs: 150 }),
			t.run('hwioShowOnScreen', { screen: 'screen b', content: 'activeSpeaker', gapMs: 150 }),
			t.run('hwioShowOnScreen', { screen: 'SCREEN_C', content: 'screenshare', gapMs: 150 }),
			t.run('hwioShowOnScreen', { screen: 'SCREEN_D', content: 'gallery', page: '5', gapMs: 150 }),
		])
		await jest.advanceTimersByTimeAsync(5000)
		await done
		expect(t.instance.state.rooms[ROOM].hwioChannelNumbers).toEqual({
			SCREEN_B: 1,
			SCREEN_A: 3,
			SCREEN_C: 4,
		})
		expect(t.sent().filter((c) => c.includes('roomID/set'))).toEqual([
			`roomID/setHWIOContentGallery ${ROOM} 3`,
			`roomID/setHWIOGallerySelection ${ROOM} 3 9`,
			`roomID/setHWIOContentActiveSpeaker ${ROOM} 1`,
			`roomID/setHWIOContentScreenshare ${ROOM} 4`,
		])
		expect(t.instance.state.rooms[ROOM].screenMapStatus).toBe('3 OK, missing: SCREEN_D')
	})

	it('a channel number moved since the last press is picked up', async () => {
		const t = setup()
		answer(t, { 1: 'SCREEN_A', 2: 'SCREEN_E' }, 2)
		let p: Promise<unknown> = t.run('hwioMapScreens', {})
		await jest.advanceTimersByTimeAsync(2000)
		await p
		answer(t, { 1: 'SCREEN_E', 2: 'SCREEN_A' }, 2)
		t.port.send.mockClear()
		p = Promise.all([
			t.run('hwioMapScreens', {}),
			t.run('hwioShowOnScreen', { screen: 'SCREEN_A', content: 'off', gapMs: 0 }),
		])
		await jest.advanceTimersByTimeAsync(2000)
		await p
		expect(t.sent().filter((c) => c.includes('roomID/set'))).toEqual([`roomID/setHWIOContentOff ${ROOM} 2`])
	})

	it('reports when CAVZRC does not answer', async () => {
		const t = setup()
		const p = t.run('hwioMapScreens', {})
		await jest.advanceTimersByTimeAsync(2000)
		await p
		expect(t.instance.state.rooms[ROOM].screenMapStatus).toBe('Failed: CAVZRC did not answer')
	})

	it('ships an example Map screens preset', () => {
		const presets = GetPresetList(setup().instance as ZoomRoomsInstance) as Record<
			string,
			{ steps: { down: { actionId: string; options: Record<string, unknown> }[] }[] }
		>
		const down = presets.hwio_map_screens.steps[0].down
		expect(down[0].actionId).toBe('hwioMapScreens')
		expect(down).toHaveLength(5)
		expect(down[1].options).toMatchObject({ screen: 'SCREEN_1', content: 'gallery', page: '1' })
		expect(down[4].options).toMatchObject({ screen: 'SCREEN_4', content: 'screenshare' })
	})
})
