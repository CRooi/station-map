import { onBeforeUnmount, onMounted } from 'vue'
import { readMessage } from './seisjs'
import { DATA, expireStations, receiveStation } from './store'

const endpoint = 'wss://seisjs.wolfx.jp/all_seis'
const connectTimeout = 15_000
const silenceTimeout = 135_000 // Two documented one-minute heartbeats plus a grace period.
const maximumRetryDelay = 30_000

export function useSeisJs() {
    let socket: WebSocket | undefined
    let retry: ReturnType<typeof setTimeout> | undefined
    let sweep: ReturnType<typeof setInterval> | undefined
    let retryDelay = 1_000
    let lastActivity = 0

    function scheduleReconnect() {
        retry = setTimeout(connect, retryDelay)
        retryDelay = Math.min(retryDelay * 2, maximumRetryDelay)
    }

    function connect() {
        lastActivity = performance.now()
        let connectedAt = lastActivity
        let connection: WebSocket
        try {
            connection = new WebSocket(endpoint)
        } catch {
            scheduleReconnect()
            return
        }
        socket = connection
        connection.onopen = () => {
            connectedAt = performance.now()
            lastActivity = connectedAt
        }
        connection.onmessage = (event: MessageEvent<unknown>) => {
            const message = readMessage(event.data)
            if (!message) return

            const now = performance.now()
            if (message.type !== 'station' || message.observation) {
                lastActivity = now
                retryDelay = 1_000
            }
            if (message.type === 'heartbeat' && connection.readyState === WebSocket.OPEN) {
                connection.send('ping')
            }
            if (message.type === 'station') receiveStation(message, now, connectedAt)
        }
        connection.onclose = () => {
            socket = undefined
            scheduleReconnect()
        }
    }

    onMounted(() => {
        connect()
        sweep = setInterval(() => {
            const now = performance.now()
            expireStations(now)
            if (socket?.readyState === WebSocket.CONNECTING && now - lastActivity >= connectTimeout) {
                socket.close()
            } else if (socket?.readyState === WebSocket.OPEN && now - lastActivity >= silenceTimeout) {
                socket.close()
            }
        }, 1_000)
    })

    onBeforeUnmount(() => {
        clearTimeout(retry)
        clearInterval(sweep)
        DATA.stations = {}
        if (socket) {
            socket.onmessage = null
            socket.onopen = null
            socket.onclose = null
            socket.close()
        }
    })
}
