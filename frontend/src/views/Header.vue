<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useHead } from '@unhead/vue'
import { MenuFilled, RefreshFilled, SettingsFilled, ExitToAppFilled, ArrowBackIosNewFilled } from '@vicons/material'
import { GithubAlt } from '@vicons/fa'
import { useMessage, useNotification } from 'naive-ui'

import { useGlobalState } from '../store'
import { api } from '../api'
import { getRouterPathWithLang } from '../utils'

const message = useMessage()
const notification = useNotification()

const {
    openSettings,
    userSettings,
    userJwt,
    homeWorkspaceActions,
} = useGlobalState()
const route = useRoute()
const router = useRouter()

const showMobileMenu = ref(false)
const isHomePage = computed(() => route.path === '/')
const version = import.meta.env.PACKAGE_VERSION ? `v${import.meta.env.PACKAGE_VERSION}` : ''
const showGithubEntry = computed(() => {
    if (isHomePage.value) return false
    if (!openSettings.value.showGithub) return false
    if (openSettings.value.showGithubForUser) return true
    return !!userSettings.value.is_admin
})

const menuItems = computed(() => [
    // { key: 'home', label: '主页', path: '/' },
    // { key: 'user', label: '用户', path: '/user' },
    // { key: 'admin', label: 'Admin', path: '/admin' },
])

const showHomeWorkspaceActions = computed(() => {
    return isHomePage.value && !!userJwt.value && !!homeWorkspaceActions.value?.primaryAction
})

const homeBrandTitle = computed(() => {
    return openSettings.value.title || '邮箱 Mail'
})

const goTo = async (path) => {
    showMobileMenu.value = false
    await router.push(getRouterPathWithLang(path))
}

useHead({
    title: () => openSettings.value.title || 'Mail 临时邮件',
    meta: [
        { name: 'description', content: openSettings.value.description || 'Mail 临时邮件' },
    ],
})

onMounted(async () => {
    await api.getOpenSettings(message, notification)
    if (!userSettings.value.user_id) await api.getUserSettings(message)
})
</script>

<template>
    <div class="header-shell" :class="{ 'header-shell--home': isHomePage }">
        <div class="brand-block" @click="goTo('/')">
            <n-avatar class="brand-avatar" src="/logo.png" />
            <div class="brand-title">{{ isHomePage ? homeBrandTitle : (openSettings.title || 'Mail 临时邮件') }}</div>
        </div>

        <div v-if="showHomeWorkspaceActions" class="header-nav-wrap">
            <div class="header-actions home-workspace-actions">
                <n-button class="header-action-button" secondary type="primary" @click="homeWorkspaceActions.primaryAction?.()">
                    <template #icon>
                        <n-icon :component="homeWorkspaceActions.userSettingsActive ? ArrowBackIosNewFilled : RefreshFilled" />
                    </template>
                    {{ homeWorkspaceActions.primaryLabel }}
                </n-button>
                <n-button class="header-action-button" secondary type="primary" @click="homeWorkspaceActions.openUserSettings?.()">
                    <template #icon>
                        <n-icon :component="SettingsFilled" />
                    </template>
                    用户设置
                </n-button>
                <n-button class="header-action-button" secondary type="primary" @click="homeWorkspaceActions.openLogout?.()">
                    <template #icon>
                        <n-icon :component="ExitToAppFilled" />
                    </template>
                    退出登录
                    <span class="workspace-user">{{ homeWorkspaceActions.username }}</span>
                </n-button>
            </div>
        </div>

        <div v-else-if="!isHomePage" class="header-nav-wrap">
            <div class="header-actions desktop-only">
                <n-button v-for="item in menuItems" :key="item.key" text @click="goTo(item.path)">
                    {{ item.label }}
                </n-button>
                <n-button v-if="showGithubEntry" text tag="a" target="_blank"
                    href="https://github.com/YA52077/CloudflareTempEmail">
                    <template #icon>
                        <n-icon :component="GithubAlt" />
                    </template>
                    {{ version || 'Github' }}
                </n-button>
            </div>

            <n-button text class="mobile-only" @click="showMobileMenu = true">
                <template #icon>
                    <n-icon :component="MenuFilled" />
                </template>
                菜单
            </n-button>

            <n-drawer v-model:show="showMobileMenu" placement="top" style="height: 100vh;">
                <n-drawer-content title="菜单" closable>
                    <div class="mobile-menu-list">
                        <n-button v-for="item in menuItems" :key="item.key" block tertiary @click="goTo(item.path)">
                            {{ item.label }}
                        </n-button>
                        <n-button v-if="showGithubEntry" block tertiary tag="a" target="_blank"
                            href="https://github.com/YA52077/CloudflareTempEmail">
                            {{ version || 'Github' }}
                        </n-button>
                    </div>
                </n-drawer-content>
            </n-drawer>
        </div>
    </div>
</template>

<style scoped>
.header-shell {
    position: fixed;
    top: 0;
    left: 50%;
    transform: translateX(-50%);
    z-index: 40;
    display: flex;
    align-items: center;
    justify-content: space-between;
    width: calc(100vw - 32px);
    max-width: 100%;
    padding: 18px 24px 12px;
    background: rgba(248, 251, 255, 0.86);
    backdrop-filter: blur(10px);
    border-bottom: 1px solid rgba(219, 229, 240, 0.65);
    box-sizing: border-box;
}

.header-shell--home {
    padding: 18px 24px 12px;
}

.brand-block {
    display: inline-flex;
    align-items: center;
    gap: 14px;
    cursor: pointer;
}

.brand-avatar {
    --n-merged-size: 40px;
    border-radius: 10px;
}

.brand-title {
    font-size: 18px;
    font-weight: 700;
    color: #111827;
}

.header-actions {
    display: inline-flex;
    align-items: center;
    gap: 10px;
}

.home-workspace-actions {
    justify-content: flex-end;
}

.workspace-user {
    margin-left: 8px;
    color: #64748b;
    font-size: 14px;
}

.desktop-only {
    display: inline-flex;
}

.mobile-only {
    display: none;
}

.mobile-menu-list {
    display: grid;
    gap: 12px;
}

@media (max-width: 768px) {
    .header-shell,
    .header-shell--home {
        width: 100%;
        padding: 16px 18px 0;
    }

    .brand-title {
        font-size: 16px;
    }

    .desktop-only {
        display: none;
    }

    .mobile-only {
        display: inline-flex;
    }
}
</style>
