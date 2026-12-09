<template>
    <div class="flex items-end flex-col">
        <div class="text-xs mb-1" v-if="settings.map.type === 'shindo'">震度 Int.</div>
        <div class="text-xs mb-1" v-if="settings.map.type === 'pga'">峰值加速度 PGA</div>

        <div v-if="settings.map.type === 'shindo'"
            class="mb-1 relative w-3 h-48 border border-[#485053] rounded-lg background mr-4">
            <div v-for="index in 9" :key="index"
                :style="{ top: `${12 / 10 * index}rem` }"
                class="absolute w-full h-[1px] bg-[gray]"></div>

            <div :style="{ bottom: maxMaxCalcShindoBottom, backgroundColor: `${calcShindoColor(maxMaxCalcShindo, maxMaxCalcShindo - Math.floor(maxMaxCalcShindo))}` }"
                class="opacity-60 absolute -ml-[0.3125rem] w-5 h-2 rounded-md border border-[#485053]"></div>
            <div :style="{ bottom: maxCalcShindoBottom, backgroundColor: `${calcShindoColor(maxCalcShindo, maxCalcShindo - Math.floor(maxCalcShindo))}` }"
                class="absolute -ml-[0.3125rem] w-5 h-2 rounded-md border border-[#485053]"></div>
        </div>

        <template v-if="settings.map.type === 'shindo'">
            <div style="line-height: 0;"
                v-for="(item, index) in ['-3', '-2', '-1', '0&nbsp;', '1&nbsp;', '2&nbsp;', '3&nbsp;','4&nbsp;','5&nbsp;','6&nbsp;','7&nbsp;']"
                :key="item" :style="{ bottom: `${12 / 10 * index}rem` }" class="absolute text-xs right-0">
                <div style="line-height: 1rem;">&nbsp;</div>
                <div class="mb-7">{{ item }}</div>
            </div>
        </template>

        <div v-if="settings.map.type === 'pga'"
            class="mb-1 relative w-3 h-48 border border-[#485053] rounded-lg background mr-9">
            <div v-for="index in 14" :key="index"
                :style="{ top: `${12 / 15 * index}rem` }"
                class="absolute w-full h-[1px] bg-[gray]"></div>

            <div :style="{ bottom: maxMaxPgaBottom, backgroundColor: `${calcPgaColor(maxMaxPga)}` }"
                class="opacity-60 absolute -ml-[0.3125rem] w-5 h-2 rounded-md border border-[#485053]"></div>
            <div :style="{ bottom: maxPgaBottom, backgroundColor: `${calcPgaColor(maxPga)}` }"
                class="absolute -ml-[0.3125rem] w-5 h-2 rounded-md border border-[#485053]"></div>
        </div>

        <template v-if="settings.map.type === 'pga'">
            <div style="line-height: 0;"
                v-for="(item, index) in ['0.01&nbsp;', '0.02&nbsp;', '0.05&nbsp;', '0.1&nbsp;&nbsp;&nbsp;', '0.2&nbsp;&nbsp;&nbsp;', '0.5&nbsp;&nbsp;&nbsp;', '1&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;','2&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;','5&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;','10&nbsp;&nbsp;&nbsp;&nbsp;','20&nbsp;&nbsp;&nbsp;&nbsp;','50&nbsp;&nbsp;&nbsp;&nbsp;','100&nbsp;&nbsp;','200&nbsp;&nbsp;','500&nbsp;&nbsp;','1000']"
                :key="item" :style="{ bottom: `${12 / 15 * index}rem` }" class="absolute text-xs right-0">
                <div style="line-height: 1rem;">&nbsp;</div>
                <div class="mb-7">{{ item }}</div>
            </div>
        </template>
    </div>
</template>

<script setup lang="ts">
import { DATA, settings, type Station } from '../../utils/store'
import { calcShindoColor, calcPgaColor } from '../../utils/function'

const maxCalcShindoBottom = computed(() => {
    if (maxCalcShindo.value === -Infinity) return '0rem'

    const level = 12 / 11
    const value = maxCalcShindo.value + 3

    return `${value * level - 0.25}rem`
})

const maxMaxCalcShindoBottom = computed(() => {
    if (maxMaxCalcShindo.value === -Infinity) return '0rem'

    const level = 12 / 11
    const value = maxMaxCalcShindo.value + 3

    return `${value * level - 0.25}rem`
})

const maxPgaBottom = computed(() => {
    if (maxPga.value === -Infinity) return '0rem'

    if (maxPga.value < -3) return '0rem'

    const level = 12 / 16
    let value = 0

    if (maxPga.value >= 0.01 && maxPga.value < 0.02) value = 0 + (1 / (0.02 - 0.01) * (maxPga.value - 0.01))
    else if (maxPga.value >= 0.02 && maxPga.value < 0.05) value = 1 + (1 / (0.05 - 0.02) * (maxPga.value - 0.02))
    else if (maxPga.value >= 0.05 && maxPga.value < 0.1) value = 2 + (1 / (0.1 - 0.05) * (maxPga.value - 0.05))
    else if (maxPga.value >= 0.1 && maxPga.value < 0.2) value = 3 + (1 / (0.2 - 0.1) * (maxPga.value - 0.1))
    else if (maxPga.value >= 0.2 && maxPga.value < 0.5) value = 4 + (1 / (0.5 - 0.2) * (maxPga.value - 0.2))
    else if (maxPga.value >= 0.5 && maxPga.value < 1) value = 5 + (1 / (1 - 0.5) * (maxPga.value - 0.5))
    else if (maxPga.value >= 1 && maxPga.value < 2) value = 6 + (1 / (2 - 1) * (maxPga.value - 1))
    else if (maxPga.value >= 2 && maxPga.value < 5) value = 7 + (1 / (5 - 2) * (maxPga.value - 2))
    else if (maxPga.value >= 5 && maxPga.value < 10) value = 8 + (1 / (10 - 5) * (maxPga.value - 5))
    else if (maxPga.value >= 10 && maxPga.value < 20) value = 9 + (1 / (20 - 10) * (maxPga.value - 10))
    else if (maxPga.value >= 20 && maxPga.value < 50) value = 10 + (1 / (50 - 20) * (maxPga.value - 20))
    else if (maxPga.value >= 50 && maxPga.value < 100) value = 11 + (1 / (100 - 50) * (maxPga.value - 50))
    else if (maxPga.value >= 100 && maxPga.value < 200) value = 12 + (1 / (200 - 100) * (maxPga.value - 100))
    else if (maxPga.value >= 200 && maxPga.value < 500) value = 13 + (1 / (500 - 200) * (maxPga.value - 200))
    else if (maxPga.value >= 500 && maxPga.value < 1000) value = 14 + (1 / (1000 - 500) * (maxPga.value - 500))
    else if (maxPga.value >= 1000) value = 15 + (1 / (2000 - 1000) * (maxPga.value - 1000))

    return `${value * level - 0.25}rem`
})

const maxMaxPgaBottom = computed(() => {
    if (maxMaxPga.value === -Infinity) return '0rem'

    if (maxMaxPga.value < -3) return '0rem'

    const level = 12 / 16
    let value = 0

    if (maxMaxPga.value >= 0.01 && maxMaxPga.value < 0.02) value = 0 + (1 / (0.02 - 0.01) * (maxMaxPga.value - 0.01))
    else if (maxMaxPga.value >= 0.02 && maxMaxPga.value < 0.05) value = 1 + (1 / (0.05 - 0.02) * (maxMaxPga.value - 0.02))
    else if (maxMaxPga.value >= 0.05 && maxMaxPga.value < 0.1) value = 2 + (1 / (0.1 - 0.05) * (maxMaxPga.value - 0.05))
    else if (maxMaxPga.value >= 0.1 && maxMaxPga.value < 0.2) value = 3 + (1 / (0.2 - 0.1) * (maxMaxPga.value - 0.1))
    else if (maxMaxPga.value >= 0.2 && maxMaxPga.value < 0.5) value = 4 + (1 / (0.5 - 0.2) * (maxMaxPga.value - 0.2))
    else if (maxMaxPga.value >= 0.5 && maxMaxPga.value < 1) value = 5 + (1 / (1 - 0.5) * (maxMaxPga.value - 0.5))
    else if (maxMaxPga.value >= 1 && maxMaxPga.value < 2) value = 6 + (1 / (2 - 1) * (maxMaxPga.value - 1))
    else if (maxMaxPga.value >= 2 && maxMaxPga.value < 5) value = 7 + (1 / (5 - 2) * (maxMaxPga.value - 2))
    else if (maxMaxPga.value >= 5 && maxMaxPga.value < 10) value = 8 + (1 / (10 - 5) * (maxMaxPga.value - 5))
    else if (maxMaxPga.value >= 10 && maxMaxPga.value < 20) value = 9 + (1 / (20 - 10) * (maxMaxPga.value - 10))
    else if (maxMaxPga.value >= 20 && maxMaxPga.value < 50) value = 10 + (1 / (50 - 20) * (maxMaxPga.value - 20))
    else if (maxMaxPga.value >= 50 && maxMaxPga.value < 100) value = 11 + (1 / (100 - 50) * (maxMaxPga.value - 50))
    else if (maxMaxPga.value >= 100 && maxMaxPga.value < 200) value = 12 + (1 / (200 - 100) * (maxMaxPga.value - 100))
    else if (maxMaxPga.value >= 200 && maxMaxPga.value < 500) value = 13 + (1 / (500 - 200) * (maxMaxPga.value - 200))
    else if (maxMaxPga.value >= 500 && maxMaxPga.value < 1000) value = 14 + (1 / (1000 - 500) * (maxMaxPga.value - 500))
    else if (maxMaxPga.value >= 1000) value = 15 + (1 / (2000 - 1000) * (maxMaxPga.value - 1000))

    return `${value * level - 0.25}rem`
})

function maxObservation(field: keyof Station['observation']) {
    let max = -Infinity
    for (const station of Object.values(DATA.stations)) {
        const value = station.observation[field]
        if (value !== undefined) max = Math.max(max, value)
    }
    return max
}

const maxCalcShindo = computed(() => maxObservation('shindo'))
const maxMaxCalcShindo = computed(() => maxObservation('maxShindo'))
const maxPga = computed(() => maxObservation('pga'))
const maxMaxPga = computed(() => maxObservation('maxPga'))
</script>

<style scoped>
.background {
    background: linear-gradient(to bottom,
            rgb(170, 0, 0),
            rgb(177, 0, 0),
            rgb(246, 6, 0),
            rgb(255, 75, 0),
            rgb(255, 151, 0),
            rgb(255, 224, 0),
            rgb(248, 255, 1),
            rgb(176, 254, 16),
            rgb(56, 245, 62),
            rgb(0, 194, 150),
            rgb(0, 64, 245),
            rgb(0, 0, 205));
}
</style>