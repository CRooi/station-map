<template>
    <div class="relative w-[65%] float-left">
        <div class="w-full min-h-screen max-h-screen" id="map">
        </div>

        <div class="shadow-lg bg-[#242424] border border-[#485053] rounded-lg absolute bottom-2 left-2 w-[20%] h-[25%]">
            <div class="w-full h-full" id="map2"></div>
            <div class="absolute bottom-0 right-1 text-sm select-none cursor-default">南海诸岛</div>
        </div>

        <BottomRightContainer class="absolute bottom-1 right-0 select-none cursor-default" />
    </div>
</template>

<script setup lang="ts">
import axios from 'axios'
import { Map as MapLibreMap, Marker, setWorkerUrl, type GeoJSONSourceSpecification, type LngLatBoundsLike } from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'
import BottomRightContainer from './BottomRightContainer.vue'
import { DATA, settings } from '../../utils/store'
import { calcPgaColor, calcShindoColor } from '../../utils/function'

const mapFrames: { container: string; bounds: LngLatBoundsLike }[] = [
    { container: 'map', bounds: [[72.4951, 15.58], [136.0765, 55.33]] },
    { container: 'map2', bounds: [[107.15, 2.68], [122.56, 23.74]] },
]

const maps: MapLibreMap[] = []
const stationWatchers = new Map<string, () => void>()
const controller = new AbortController()
let observer: ResizeObserver | undefined
let stopWatchingStations: (() => void) | undefined

onMounted(async () => {
    const response = await axios.get<GeoJSONSourceSpecification['data']>('./resources/geojson/china.json', { signal: controller.signal })
        .catch((error: unknown) => {
            if (!axios.isCancel(error)) console.error('Unable to load the map geometry', error)
        })
    if (!response || controller.signal.aborted) return

    setWorkerUrl(workerUrl)
    observer = new ResizeObserver(() => {
        maps.forEach((map, index) => {
            map.resize()
            map.fitBounds(mapFrames[index].bounds, { animate: false })
        })
    })

    try {
        for (const { container, bounds } of mapFrames) {
            const map = new MapLibreMap({
                container,
                bounds,
                style: {
                    version: 8,
                    sources: {
                        china: { type: 'geojson', data: response.data },
                    },
                    layers: [
                        { id: 'china-fill', type: 'fill', source: 'china', paint: { 'fill-color': '#222' } },
                        { id: 'china-line', type: 'line', source: 'china', paint: { 'line-color': '#ADB8C0', 'line-width': 0.8 } },
                    ],
                },
                attributionControl: false,
                dragPan: false,
                dragRotate: false,
                scrollZoom: false,
                boxZoom: false,
                touchZoomRotate: false,
                doubleClickZoom: false,
                pitchWithRotate: false,
                trackResize: false,
            })

            maps.push(map)
            observer.observe(map.getContainer())
        }
    } catch (error) {
        observer.disconnect()
        maps.forEach(map => map.remove())
        maps.length = 0
        console.error('Unable to initialize the maps', error)
        return
    }

    stopWatchingStations = watch(() => Object.keys(DATA.stations), (ids, previousIds) => {
        const currentIds = new Set(ids)
        for (const id of previousIds ?? []) {
            if (currentIds.has(id)) continue
            stationWatchers.get(id)?.()
            stationWatchers.delete(id)
        }
        for (const id of ids) {
            if (!stationWatchers.has(id)) stationWatchers.set(id, watchStation(id))
        }
    }, { immediate: true })
})

function watchStation(id: string) {
    let markers: Marker[] = []
    let placedAt: [number, number] | undefined

    function removeMarkers() {
        markers.forEach(marker => marker.remove())
        markers = []
        placedAt = undefined
    }

    const stop = watchEffect(() => {
        const station = DATA.stations[id]
        if (!station?.position) {
            removeMarkers()
            return
        }

        const position = station.position
        if (markers.length === 0) {
            markers = maps.map((map, index) => {
                const element = document.createElement('div')
                element.id = index === 0 ? `wolfx-${id}` : `wolfx-${id}-2`
                element.className = 'station'
                return new Marker({ element }).setLngLat(position).addTo(map)
            })
        } else if (placedAt?.[0] !== position[0] || placedAt[1] !== position[1]) {
            markers.forEach(marker => marker.setLngLat(position))
        }
        placedAt = position

        const { pga, maxShindo } = station.observation
        const usePga = settings.map.type === 'pga'
        const color = usePga ? calcPgaColor(pga)
            : maxShindo === undefined ? undefined : calcShindoColor(maxShindo, maxShindo - Math.floor(maxShindo))
        const zIndex = usePga ? pga * 100 : maxShindo === undefined ? undefined : (maxShindo + 10) * 10
        for (const marker of markers) {
            const { style } = marker.getElement()
            style.backgroundColor = color ?? ''
            style.zIndex = zIndex?.toFixed(0) ?? ''
        }
    })

    return () => {
        stop()
        removeMarkers()
    }
}

onBeforeUnmount(() => {
    controller.abort()
    stopWatchingStations?.()
    stationWatchers.forEach(stop => stop())
    stationWatchers.clear()
    observer?.disconnect()
    maps.forEach(map => map.remove())
})
</script>
