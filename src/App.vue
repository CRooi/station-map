<template>
    <MapView v-if="isSettingsLoaded && settings.map.enabled" />

    <div v-if="isSettingsLoaded"
        :class="`select-none cursor-default float-left max-h-screen ${settings.map.enabled ? 'w-[35%]' : 'w-full'} p-1 overflow-hidden overflow-y-auto`">
        <Wave v-for="(station, id) in DATA.stations" :key="id" :id="id" :station="station" />
    </div>

    <div class="p-2 absolute w-full min-h-screen max-h-screen bg-[#242424]" style="z-index: 999;" v-if="isShowSettings">
        <div class="p-4">
            <div class="text-xl font-bold mb-4 select-none cursor-default">设置</div>

            <div class="space-y-4">
                <!-- 地图设置部分 -->
                <div>
                    <div class="text-base font-medium select-none cursor-default mb-2 flex items-center">
                        <t-icon name="map" class="mr-2" />
                        地图显示
                    </div>

                    <div class="ml-2 space-y-2">
                        <div
                            class="flex justify-between items-center p-1.5 rounded-lg hover:bg-[#2a2a2a] transition-colors">
                            <div class="text-gray-300">启用地图</div>
                            <t-switch v-model="settingsInput.map.enabled" />
                        </div>

                        <div
                            class="flex justify-between items-center p-1.5 rounded-lg hover:bg-[#2a2a2a] transition-colors">
                            <div class="text-gray-300">展示数据类型</div>
                            <t-select size="small" v-model="settingsInput.map.type" class="max-w-48">
                                <t-option key="shindo" label="震度 (JMA)" value="shindo" />
                                <t-option key="pga" label="峰值加速度 (PGA)" value="pga" />
                            </t-select>
                        </div>
                    </div>
                </div>
            </div>

            <div class="absolute bottom-4 left-4 text-sm text-gray-400">v{{ version }}</div>
            <div class="absolute bottom-4 right-4 flex space-x-2">
                <t-button theme="primary" @click="saveSettings()">保存并退出</t-button>
                <t-button theme="default" variant="outline" @click="cancelSettings()">取消</t-button>
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
import { version } from '../package.json'
import { isTauri } from '@tauri-apps/api/core'
import { LogicalPosition, LogicalSize } from '@tauri-apps/api/dpi'
import { Menu } from '@tauri-apps/api/menu'
import { getCurrentWindow } from '@tauri-apps/api/window'

import { DATA, settings } from './utils/store'

import MapView from './components/view/MapView.vue'
import Wave from './components/view/Wave.vue'
import { useSeisJs } from './utils/seisjsConnection'

const isShowSettings = ref(false)
const isSettingsLoaded = ref(false)

const appWindow = isTauri() ? getCurrentWindow() : undefined

const settingsInput = reactive<typeof settings>({
    map: {
        enabled: true,
        type: 'shindo'
    }
})

useSeisJs()

const saveSettings = async () => {
    await changeWindowSize(settingsInput.map.enabled)

    settings.map.enabled = settingsInput.map.enabled
    settings.map.type = settingsInput.map.type

    localStorage.setItem('settings', JSON.stringify(settings))

    isShowSettings.value = false
}

const cancelSettings = () => {
    isShowSettings.value = false

    settingsInput.map.enabled = settings.map.enabled
    settingsInput.map.type = settings.map.type
}

const initSettings = () => {
    try {
        const stored = localStorage.getItem('settings')
        if (stored === null) localStorage.setItem('settings', JSON.stringify(settings))
        const saved: unknown = JSON.parse(stored ?? 'null')
        if (saved && typeof saved === 'object' && 'map' in saved) {
            const { map } = saved
            if (map && typeof map === 'object') {
                if ('enabled' in map && typeof map.enabled === 'boolean') settings.map.enabled = map.enabled
                if ('type' in map && (map.type === 'shindo' || map.type === 'pga')) settings.map.type = map.type
            }
        }
    } catch {
        // A damaged preferences entry must not prevent the app from opening.
    }

    isSettingsLoaded.value = true
}

const changeWindowSize = async (showMap: boolean) => {
    if (!appWindow) return

    const size = new LogicalSize(showMap ? 900 : 315, 540)
    await appWindow.setMinSize(size)
    await appWindow.setSize(size)
}

const reloadItem = {
    text: '重载',
    accelerator: 'CmdOrCtrl+R',
    action: async () => {
        await Promise.allSettled([mainMenu?.close(), settingsMenu?.close()])
        location.reload()
    },
}

let mainMenu: Menu | undefined
let settingsMenu: Menu | undefined

const showContextMenu = (event: MouseEvent) => {
    const menu = isShowSettings.value ? settingsMenu : mainMenu
    if (!menu) return

    event.preventDefault()
    void menu.popup(new LogicalPosition(event.clientX, event.clientY), appWindow)
        .catch(error => console.error('Unable to show the context menu', error))
}

onMounted(async () => {
    initSettings()
    settingsInput.map.enabled = settings.map.enabled
    settingsInput.map.type = settings.map.type

    if (!appWindow) return

    if (!settings.map.enabled) {
        await changeWindowSize(false)
    }

    mainMenu = await Menu.new({
        items: [
            { text: '设置', action: () => { isShowSettings.value = true } },
            { item: 'Separator' },
            reloadItem,
        ],
    })
    settingsMenu = await Menu.new({ items: [reloadItem] })
    document.addEventListener('contextmenu', showContextMenu)
})

onBeforeUnmount(() => {
    document.removeEventListener('contextmenu', showContextMenu)
    void mainMenu?.close()
    void settingsMenu?.close()
})
</script>
