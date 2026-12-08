import { reactive } from 'vue'
import type { ECharts } from 'echarts'

interface Station {
    enable: boolean
    longitude: number
    latitude: number
    location: string
}

interface ChartList {
    [key: string]: {
        isFirst: boolean
        chart: ECharts
        value: (number | null)[]
        rawValue: (number | null)[]
    }
}

export const DATA = reactive({
    rinet: {} as any,
    wolfx: {
        list: {} as Record<string, Station>,
        data: {} as any,
        chartList: {} as ChartList
    },
    time: '0000/00/00 00:00:00'
})

export const settings = reactive({
    map: {
        enabled: true,
        type: 'shindo' as 'shindo' | 'pga'
    }
})
