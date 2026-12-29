import { reactive } from 'vue'
import type { StationReport } from './seisjs'

const displayOffsetMs = 8 * 60 * 60 * 1000
const minimumStationLifetime = 180_000
const maximumStationLifetime = 900_000
export const waveformLength = 60

export interface Station {
    region: string
    position: StationReport['position']
    observation: NonNullable<StationReport['observation']>
    waveform: (number | null)[]
    lastSeen: number
    reportInterval: number
}

export const DATA = reactive<{ stations: Record<string, Station>; time: string }>({
    stations: {},
    time: '0000/00/00 00:00:00',
})

export const settings = reactive<{ map: { enabled: boolean; type: 'shindo' | 'pga' } }>({
    map: {
        enabled: true,
        type: 'shindo',
    },
})

function isExpired(station: Station, now: number) {
    const lifetime = Math.min(maximumStationLifetime, Math.max(minimumStationLifetime, 3 * station.reportInterval))
    return now - station.lastSeen >= lifetime
}

export function expireStations(now: number) {
    for (const [id, station] of Object.entries(DATA.stations)) {
        if (isExpired(station, now)) delete DATA.stations[id]
    }
}

export function receiveStation(report: StationReport, now: number, connectedAt: number) {
    const { id, region, position, updateAt, observation } = report

    const station = DATA.stations[id]
    if (!observation) {
        if (station && !position) station.position = undefined
        return
    }

    if (updateAt !== undefined) {
        const time = new Date(updateAt + displayOffsetMs).toISOString().slice(0, 19).replace('T', ' ')
        if (time > DATA.time) DATA.time = time
    }

    if (!station || isExpired(station, now)) {
        DATA.stations[id] = {
            region: region ?? id,
            position,
            observation,
            waveform: Array<number | null>(waveformLength).fill(null),
            lastSeen: now,
            reportInterval: 0,
        }
        return
    }

    // Learn a slower cadence promptly while tolerating short bursts. Reconnect gaps are not cadence samples.
    if (station.lastSeen >= connectedAt) {
        const gap = now - station.lastSeen
        station.reportInterval = Math.max(gap, (3 * station.reportInterval + gap) / 4)
    }
    station.lastSeen = now
    station.region = region ?? station.region
    station.position = position
    const delta = observation.pga - station.observation.pga
    station.observation = observation
    station.waveform = [...station.waveform.slice(1), delta]
}
