<template></template>

<script setup lang="ts">
import axios from 'axios'
import type { EChartsOption } from 'echarts'

import { DATA, settings } from '../../utils/store'
import { calcShindoColor, calcPgaColor } from '../../utils/function'


const controller = new AbortController()
let wolfxServer: WebSocket | undefined
let reconnectTimer: ReturnType<typeof setTimeout> | undefined

onMounted(async () => {
    const response = await axios.get(`https://api.wolfx.jp/seis_list.json?${Date.now()}`, { signal: controller.signal })
        .catch(error => {
            if (!axios.isCancel(error)) console.error('Unable to load the Wolfx station list', error)
        })
    if (!response || controller.signal.aborted) return

    DATA.wolfx.list = response.data
    await nextTick()
    if (!controller.signal.aborted) setWolfxServer()
})

onBeforeUnmount(() => {
    controller.abort()
    clearTimeout(reconnectTimer)
    if (wolfxServer) {
        wolfxServer.onclose = null
        wolfxServer.close()
    }
})

const option = {
    xAxis: {
        data: new Array(60).fill(0),
        axisLine: {
            show: false
        },
        axisTick: {
            show: false
        },
        axisLabel: {
            show: false
        }
    },
    yAxis: {
        splitLine: {
            show: false
        },
        type: 'value',
        max: 0.3,
        min: -0.3
    },
    series: [
        {
            data: [] as (number | null)[],
            type: 'line',
            lineStyle: {
                color: '#fff',
                width: 1.5
            },
            showSymbol: false
        }
    ],
    grid: {
        top: '0px',
        left: '0px',
        right: '0px',
        bottom: '0px',
        outerBoundsMode: 'none'
    },
    animation: false
} satisfies EChartsOption

const setWolfxServer = () => {
    wolfxServer = new WebSocket('wss://seisjs.wolfx.jp/all_seis')

    wolfxServer.onmessage = e => {
        const message = JSON.parse(e.data)

        if (message.type === '3ac89d51-eace-4a58-b5c1-72162604fe86') {
            DATA.time = message.update_at
        }

        if (!DATA.wolfx.list[message.type]) return

        DATA.wolfx.data[message.type] = message

        if (settings.map.enabled) {
            const { PGA, Max_CalcShindo } = message
            const color = settings.map.type === 'shindo'
                ? calcShindoColor(Max_CalcShindo, Max_CalcShindo - Math.floor(Max_CalcShindo))
                : calcPgaColor(PGA)
            const zIndex = settings.map.type === 'shindo' ? (Max_CalcShindo + 10) * 10 : PGA * 100

            for (const id of [`wolfx-${message.type}`, `wolfx-${message.type}-2`]) {
                const marker = document.getElementById(id)
                if (!marker) continue
                if (color) marker.style.backgroundColor = color
                marker.style.zIndex = zIndex.toFixed(0)
            }
        }

        const chart = DATA.wolfx.chartList[message.type]
        if (!chart) return

        const previousPga = chart.rawValue[chart.rawValue.length - 1]
        chart.rawValue.push(message.PGA)
        if (chart.rawValue.length > 60) chart.rawValue.shift()

        if (chart.isFirst) {
            chart.isFirst = false
            return
        }

        chart.value.push(message.PGA - (previousPga ?? 0))
        option.yAxis.max = Math.max(...chart.value.map(v => Math.abs(v ?? 0))) * 1.1
        option.yAxis.min = -option.yAxis.max

        if (option.yAxis.max < 1) {
            option.yAxis.max = 1
            option.yAxis.min = -1
        }

        if (chart.value.length > 60) chart.value.shift()

        option.series[0].data = chart.value
        chart.chart.setOption(option)
    }

    wolfxServer.onclose = () => {
        reconnectTimer = setTimeout(setWolfxServer, 1000)
    }
}
</script>

<style></style>