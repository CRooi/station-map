import assert from 'node:assert/strict'
import { beforeEach, test } from 'node:test'
import { readMessage } from '../src/utils/seisjs.ts'
import { DATA, expireStations, receiveStation, waveformLength } from '../src/utils/store.ts'

const fast = '1b6ec369-78a4-4f12-9678-6babb61e2e14'
const slow = '9abb7d79-ba72-48a3-b92e-3cdaf6979a19'

function report(fields = {}) {
    return readMessage(JSON.stringify({
        type: fast,
        region: 'Test station',
        private: false,
        longitude: 112,
        latitude: 16,
        PGA: 1,
        Max_PGA: 4,
        CalcShindo: 2,
        Max_CalcShindo: 2.5,
        ...fields,
    }))
}

beforeEach(() => {
    for (const id of Object.keys(DATA.stations)) delete DATA.stations[id]
    DATA.time = '0000/00/00 00:00:00'
})

test('control frames and malformed messages cannot become stations', () => {
    assert.deepEqual(readMessage('{"type":"heartbeat","ver":16,"id":"fixture-id","timestamp":123}'), { type: 'heartbeat' })
    assert.deepEqual(readMessage('{"type":"pong","timestamp":123}'), { type: 'pong' })
    for (const data of ['bad JSON', '[]', 'null', '{}', '{"type":"heartbeat"}', '{"type":"pong","timestamp":"123"}',
        '{"type":"__proto__","PGA":30}', '{"type":"unknown","PGA":30}', new Uint8Array()]) {
        assert.equal(readMessage(data), undefined)
    }
})

test('first frame records the measurement before the next adjacent difference', () => {
    receiveStation(report({ type: fast.toUpperCase(), PGA: 3 }), 1000, 0)
    const station = DATA.stations[fast]
    assert.equal(station.region, 'Test station')
    assert.equal(station.observation.pga, 3)
    assert.deepEqual(station.position, [112, 16])
    assert.deepEqual(station.waveform, Array(waveformLength).fill(null))
    receiveStation(report({ PGA: 5, longitude: 116, region: 'Moved station' }), 2000, 0)
    assert.equal(DATA.stations[fast], station)
    assert.equal(station.waveform.at(-1), 2)
    assert.equal(station.region, 'Moved station')
    assert.deepEqual(station.position, [116, 16])
    for (let i = 0; i < 65; i++) receiveStation(report({ PGA: i }), 3000 + i, 0)
    assert.deepEqual(station.waveform, Array(waveformLength).fill(1))
})

test('privacy and incomplete coordinates hide maps without removing valid observations', () => {
    receiveStation(report(), 1000, 0)
    const station = DATA.stations[fast]
    for (const fields of [{ private: true }, { private: undefined }, { latitude: 0, longitude: 0 },
        { latitude: 91 }, { longitude: -181 }, { latitude: '16' }, { longitude: undefined }]) {
        receiveStation(report({ ...fields, PGA: 4 }), 2000, 0)
        assert.equal(station.position, undefined)
        assert.equal(station.observation.pga, 4)
    }
    receiveStation(report({ latitude: 0 }), 3000, 0)
    assert.deepEqual(station.position, [112, 0])
    receiveStation(report({ private: true, PGA: 'invalid' }), 4000, 0)
    assert.equal(station.position, undefined)
    assert.equal(station.lastSeen, 3000)
    assert.equal(station.observation.pga, 1)
})

test('missing values remain unknown and malformed acceleration does not prolong freshness', () => {
    receiveStation(report({ PGA: undefined }), 1000, 0)
    assert.equal(DATA.stations[fast], undefined)
    receiveStation(report({ PGA: 0, Max_PGA: undefined, Max_CalcShindo: undefined, CalcShindo: undefined }), 1000, 0)
    const station = DATA.stations[fast]
    assert.deepEqual(station.observation, { pga: 0, maxPga: undefined, maxShindo: undefined, shindo: undefined })
    receiveStation(report({ PGA: -1 }), 180000, 0)
    expireStations(181000)
    assert.equal(DATA.stations[fast], undefined)
})

test('station expiry uses per-station cadence and reconnect preserves recent histories', () => {
    receiveStation(report(), 0, 0)
    receiveStation(report({ type: slow, PGA: 4 }), 0, 0)
    receiveStation(report(), 1000, 0)
    receiveStation(report({ type: slow, PGA: 9 }), 90_000, 0)
    expireStations(181_000)
    assert.equal(DATA.stations[fast], undefined)
    const station = DATA.stations[slow]
    assert.equal(station.reportInterval, 90_000)
    receiveStation(report({ type: slow, PGA: 7 }), 250_000, 249_000)
    assert.equal(station.reportInterval, 90_000)
    assert.deepEqual(station.waveform.slice(-2), [5, -2])
    expireStations(519_999)
    assert.ok(DATA.stations[slow])
    expireStations(520_000)
    assert.equal(DATA.stations[slow], undefined)
    receiveStation(report({ type: slow, PGA: 100 }), 520_000, 249_000)
    assert.deepEqual(DATA.stations[slow].waveform, Array(waveformLength).fill(null))
})

test('a report after its deadline cannot bridge a missing waveform interval', () => {
    receiveStation(report({ PGA: 4 }), 0, 0)
    receiveStation(report({ PGA: 500 }), 180_000, 0)
    assert.ok(DATA.stations[fast].waveform.every(sample => sample === null))
})

test('the first valid observation from any station sets the display clock', () => {
    const time = '2024-02-29 12:34:56'
    receiveStation(report({ update_at: time, private: true, longitude: 0, latitude: 0 }), 1000, 0)
    assert.equal(DATA.time, time)
})

test('the newest observation time wins across stations and survives expiry', () => {
    receiveStation(report({ update_at: '2024-12-31 23:59:59' }), 1000, 0)
    const latest = '2025-01-01 00:00:00'
    receiveStation(report({ type: slow, update_at: latest }), 2000, 0)
    assert.equal(DATA.time, latest)
    receiveStation(report({ update_at: '2024-12-30 22:00:00' }), 3000, 0)
    assert.equal(DATA.time, latest)
    receiveStation(report({ type: slow, update_at: '2024-12-31 23:59:58' }), 4000, 0)
    assert.equal(DATA.time, latest)
    receiveStation(report({ update_at: latest }), 5000, 0)
    expireStations(500_000)
    assert.equal(DATA.time, latest)
})

test('invalid timestamps, missing observations and the server timestamp do not set the clock', () => {
    for (const update_at of [undefined, 123, '2025-02-29 12:34:56', '2024-04-31 12:34:56',
        '2025-01-01 24:00:00', '2025-01-01 00:60:00', '2025-01-01 00:00:60',
        '2025-01-01T00:00:00Z', '1970-01-01 08:00:00']) {
        receiveStation(report({ update_at, create_at: '2025-01-01 12:30:00' }), 1000, 0)
        assert.equal(DATA.time, '0000/00/00 00:00:00', String(update_at))
    }
    assert.equal(DATA.stations[fast].observation.pga, 1)
    receiveStation(report({ PGA: undefined, update_at: '2025-01-01 00:00:00' }), 2000, 0)
    assert.equal(DATA.time, '0000/00/00 00:00:00')
})

test('UTC+8 observation time is independent of local time zone and rejects far-future frames', t => {
    t.mock.method(Date, 'now', () => Date.parse('2024-02-29T00:00:00Z'))
    const time = '2024-02-29 08:00:00'
    receiveStation(report({ update_at: time }), 1000, 0)
    assert.equal(DATA.time, time)
    receiveStation(report({ type: slow, update_at: '2099-01-01 00:00:00' }), 2000, 0)
    assert.equal(DATA.time, time)
    receiveStation(report({ type: slow, update_at: '2024-02-29 08:05:01' }), 2500, 0)
    assert.equal(DATA.time, time)
    const next = '2024-02-29 08:05:00'
    receiveStation(report({ update_at: next }), 3000, 0)
    assert.equal(DATA.time, next)
})
