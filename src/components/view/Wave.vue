<template>
    <div class="rounded-md relative border border-[#485053] my-1" v-for="(_, name) in DATA.wolfx.list" :key="name">
        <div class="wave" :id="`wolfx-${name}-wave`"></div>
        <div v-if="DATA.wolfx.chartList[name]" class="cursor-default absolute top-0.5 left-0.5 text-xs">{{
            DATA.wolfx.list[name].location }} {{ String(name).split('_')[2] }}</div>
    </div>
</template>

<script setup lang="ts">
import * as echarts from 'echarts'
import 'echarts/theme/v5.js'
import { DATA } from '../../utils/store'

let observer: ResizeObserver | undefined

onMounted(() => {
    observer = new ResizeObserver(entries => {
        for (const { target } of entries) {
            echarts.getInstanceByDom(target as HTMLDivElement)?.resize()
        }
    })

    for (const name in DATA.wolfx.list) {
        const element = document.getElementById(`wolfx-${name}-wave`) as HTMLDivElement
        DATA.wolfx.chartList[name] = {
            isFirst: true,
            chart: markRaw(echarts.init(element, 'v5')),
            value: new Array(60).fill(null),
            rawValue: new Array(60).fill(null)
        }
        observer.observe(element)
    }
})

onBeforeUnmount(() => {
    observer?.disconnect()
    for (const name in DATA.wolfx.chartList) {
        DATA.wolfx.chartList[name].chart.dispose()
        delete DATA.wolfx.chartList[name]
    }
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