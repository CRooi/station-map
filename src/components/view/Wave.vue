<template>
    <div class="rounded-md relative border border-[#485053] my-1">
        <div ref="plot" class="wave" :id="`wolfx-${id}-wave`"></div>
        <div class="cursor-default absolute top-0.5 left-0.5 text-xs">{{ station.region }}</div>
    </div>
</template>

<script setup lang="ts">
import * as echarts from 'echarts'
import 'echarts/theme/v5.js'
import { waveformLength, type Station } from '../../utils/store'

const props = defineProps<{ id: string; station: Station }>()
const plot = useTemplateRef<HTMLDivElement>('plot')
let chart: echarts.ECharts | undefined
let observer: ResizeObserver | undefined

function updateWaveform() {
    const data = props.station.waveform
    const limit = Math.max(1, 1.1 * Math.max(...data.map(value => Math.abs(value ?? 0))))
    chart?.setOption({ yAxis: { min: -limit, max: limit }, series: [{ data }] })
}

onMounted(() => {
    const element = plot.value
    if (!element) return
    chart = echarts.init(element, 'v5')
    chart.setOption({
        xAxis: {
            type: 'category',
            data: Array<number>(waveformLength).fill(0),
            axisLine: { show: false },
            axisTick: { show: false },
            axisLabel: { show: false },
        },
        yAxis: { type: 'value', splitLine: { show: false } },
        series: [{ type: 'line', lineStyle: { color: '#fff', width: 1.5 }, showSymbol: false }],
        grid: { top: 0, left: 0, right: 0, bottom: 0, outerBoundsMode: 'none' },
        animation: false,
    })
    updateWaveform()
    observer = new ResizeObserver(() => chart?.resize())
    observer.observe(element)
})

watch(() => props.station.waveform, updateWaveform)

onBeforeUnmount(() => {
    observer?.disconnect()
    chart?.dispose()
})
</script>

<style>
.wave {
    height: 80px;
}

.wave div {
    cursor: default !important;
}
</style>
