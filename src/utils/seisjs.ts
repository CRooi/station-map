const stationIdPattern = /^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i
const observationTimePattern = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/
const utc8OffsetMs = 8 * 60 * 60 * 1000
const maxFutureSkewMs = 5 * 60 * 1000

interface Observation {
    pga: number
    maxPga: number | undefined
    shindo: number | undefined
    maxShindo: number | undefined
}

export interface StationReport {
    type: 'station'
    id: string
    region: string | undefined
    position: [longitude: number, latitude: number] | undefined
    updateAt: string | undefined
    observation: Observation | undefined
}

type Message = StationReport | { type: 'heartbeat' | 'pong' }

const finiteNumber = (value: unknown) =>
    typeof value === 'number' && Number.isFinite(value) ? value : undefined

const acceleration = (value: unknown) => {
    const number = finiteNumber(value)
    return number !== undefined && number >= 0 ? number : undefined
}

function readObservationTime(value: unknown): string | undefined {
    if (typeof value !== 'string' || !observationTimePattern.test(value)) return

    const isoTime = value.replace(' ', 'T')
    const timestamp = Date.parse(`${isoTime}+08:00`)
    // The server uses the Unix epoch for missing times. A far-future value would pin the display clock.
    if (!Number.isFinite(timestamp) || timestamp <= 0 || timestamp > Date.now() + maxFutureSkewMs) return

    // Round-trip in UTC+8 to reject calendar values that Date.parse normalizes.
    if (new Date(timestamp + utc8OffsetMs).toISOString().slice(0, 19) === isoTime) return value
}

export function readMessage(data: unknown): Message | undefined {
    if (typeof data !== 'string') return
    let value: unknown
    try {
        value = JSON.parse(data)
    } catch {
        return
    }

    if (!value || typeof value !== 'object' || Array.isArray(value)) return
    const message = value as Record<string, unknown>
    const { type } = message

    if (type === 'heartbeat') {
        if (finiteNumber(message.timestamp) !== undefined && finiteNumber(message.ver) !== undefined &&
            typeof message.id === 'string' && message.id.length > 0) return { type }
        return
    }
    if (type === 'pong') {
        if (finiteNumber(message.timestamp) !== undefined) return { type }
        return
    }
    if (typeof type !== 'string' || !stationIdPattern.test(type)) return

    const latitude = finiteNumber(message.latitude)
    const longitude = finiteNumber(message.longitude)
    const position: StationReport['position'] =
        message.private === false && latitude !== undefined && longitude !== undefined &&
        Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180 && (latitude !== 0 || longitude !== 0)
            ? [longitude, latitude]
            : undefined
    const pga = acceleration(message.PGA)

    return {
        type: 'station',
        id: type.toLowerCase(),
        region: typeof message.region === 'string' && message.region.trim() ? message.region : undefined,
        position,
        updateAt: readObservationTime(message.update_at),
        observation: pga === undefined ? undefined : {
            pga,
            maxPga: acceleration(message.Max_PGA),
            shindo: finiteNumber(message.CalcShindo),
            maxShindo: finiteNumber(message.Max_CalcShindo),
        },
    }
}
