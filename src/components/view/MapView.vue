<template></template>

<script setup lang="ts">
import axios from 'axios'
import { Map, Marker, setWorkerUrl, type LngLatBoundsLike } from 'maplibre-gl'
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'
import { DATA } from '../../utils/store'

const mapFrames: { container: string; bounds: LngLatBoundsLike }[] = [
    { container: 'map', bounds: [[72.4951, 15.58], [136.0765, 55.33]] },
    { container: 'map2', bounds: [[107.15, 2.68], [122.56, 23.74]] },
]

const maps: Map[] = []
const controller = new AbortController()
let observer: ResizeObserver | undefined
let stopWatchingStations: (() => void) | undefined

onMounted(async () => {
    const response = await axios.get('./resources/geojson/china.json', { signal: controller.signal })
        .catch(error => {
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

    for (const { container, bounds } of mapFrames) {
        const map = new Map({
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

    stopWatchingStations = watch(() => DATA.wolfx.list, (stations, _, onCleanup) => {
        const markers: Marker[] = []
        for (const [name, station] of Object.entries(stations)) {
            if (!station.enable) continue

            maps.forEach((map, index) => {
                const element = document.createElement('div')
                element.id = index === 0 ? `wolfx-${name}` : `wolfx-${name}-2`
                element.className = 'station'
                markers.push(new Marker({ element })
                    .setLngLat([station.longitude, station.latitude])
                    .addTo(map))
            })
        }
        onCleanup(() => markers.forEach(marker => marker.remove()))
    }, { immediate: true })
})

onBeforeUnmount(() => {
    controller.abort()
    stopWatchingStations?.()
    observer?.disconnect()
    maps.forEach(map => map.remove())
})
</script>
