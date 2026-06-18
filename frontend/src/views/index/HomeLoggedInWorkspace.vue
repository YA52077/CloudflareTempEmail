<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useClipboard } from '@vueuse/core'
import {
    RefreshFilled,
    ContentCopyFilled,
    DeleteFilled,
    EmailOutlined,
} from '@vicons/material'
import { useRouter } from 'vue-router'
import { useMessage } from 'naive-ui'

import { api } from '../../api'
import { useGlobalState } from '../../store'
import { getRouterPathWithLang } from '../../utils'
import { processItem } from '../../utils/email-parser'
import MailContentRenderer from '../../components/MailContentRenderer.vue'
import AddressCredentialModal from '../../components/AddressCredentialModal.vue'
import UserSettings from '../user/UserSettings.vue'

const router = useRouter()
const message = useMessage()
const { copy } = useClipboard()
const {
    userJwt,
    userSettings,
    jwt,
    settings,
    openSettings,
    showAddressCredential,
    addressPassword,
    loading,
    sendMailModel,
    homeWorkspaceActions,
} = useGlobalState()

const emailPrefix = ref('')
const selectedDomain = ref('')
const mailboxItems = ref([])
const mails = ref([])
const currentMail = ref(null)
const currentMailboxKey = ref('')
const currentPanel = ref('workspace')
const showLogoutConfirm = ref(false)
const showAddressManage = ref(false)

const currentUsername = computed(() => {
    return (userSettings.value.user_email || '').split('@')[0] || '用户'
})

const domainOptions = computed(() => {
    return openSettings.value.domains || []
})

const canSendMail = computed(() => !!openSettings.value.enableSendMail)
const currentMailbox = computed(() => {
    return mailboxItems.value.find((item) => item.key === currentMailboxKey.value) || null
})

const getActiveAddress = () => settings.value.address || ''

const buildMailboxItems = async () => {
    const items = []
    if (userJwt.value) {
        try {
            const { results } = await api.fetch('/user_api/bind_address')
            for (const row of results || []) {
                items.push({
                    key: `user:${row.id}`,
                    id: row.id,
                    type: 'permanent',
                    tag: '永久',
                    address: row.name,
                    mailCount: row.mail_count || 0,
                    sendCount: row.send_count || 0,
                    hint: '已绑定到账号',
                })
            }
        } catch (error) {
            message.error(error.message || '加载邮箱列表失败')
        }
    }

    const activeAddress = getActiveAddress()
    mailboxItems.value = items
    if (activeAddress) {
        const activeItem = items.find((item) => item.address === activeAddress)
        if (activeItem) currentMailboxKey.value = activeItem.key
    } else if (items[0]) {
        currentMailboxKey.value = items[0].key
    }
}

const refreshMails = async () => {
    if (!jwt.value) {
        mails.value = []
        currentMail.value = null
        return
    }
    try {
        const { results } = await api.fetch('/api/mails?limit=50&offset=0')
        mails.value = await Promise.all((results || []).map(async (item) => await processItem(item)))
        currentMail.value = mails.value[0] || null
    } catch (error) {
        message.error(error.message || '加载邮件失败')
    }
}

const refreshWorkspace = async () => {
    showAddressCredential.value = false
    await api.getUserSettings(message)
    await api.getSettings()
    if (settings.value.address && jwt.value) {
    }
    await refreshMails()
    await buildMailboxItems()
}

const switchMailbox = async (item) => {
    if (!item) return
    if (item.type === 'temporary') {
        if (item.jwt) {
            jwt.value = item.jwt
        }
        currentMailboxKey.value = item.key
        await refreshWorkspace()
        return
    }
    try {
        const res = await api.fetch(`/user_api/bind_address_jwt/${item.id}`)
        if (!res?.jwt) {
            message.error('切换邮箱失败')
            return
        }
        jwt.value = res.jwt
        currentMailboxKey.value = item.key
        await refreshWorkspace()
    } catch (error) {
        message.error(error.message || '切换邮箱失败')
    }
}

const randomPrefix = () => {
    emailPrefix.value = `mail${Math.random().toString(36).slice(2, 8)}`
}

const createMailbox = async (bindToUser) => {
    if (!selectedDomain.value) {
        message.error('请选择邮箱域名')
        return
    }
    try {
        const res = await api.fetch('/api/new_address', {
            method: 'POST',
            body: JSON.stringify({
                name: emailPrefix.value,
                domain: selectedDomain.value,
                cf_token: '',
                enableRandomSubdomain: false,
            }),
        })
        jwt.value = res.jwt
        addressPassword.value = res.password || ''
        if (userJwt.value) {
            await api.bindUserAddress()
        }
        showAddressCredential.value = true
        await refreshWorkspace()
        message.success(bindToUser ? '永久邮箱创建成功' : '临时邮箱创建成功')
    } catch (error) {
        message.error(error.message || '创建邮箱失败')
    }
}

const copyMailboxAddress = async (address) => {
    await copy(address)
    message.success('已复制邮箱地址')
}

const removeMailbox = async (item) => {
    if (!item) return
    if (item.type === 'temporary') {
        jwt.value = ''
        settings.value = {
            fetched: true,
            send_balance: 0,
            address: '',
            auto_reply: { subject: '', message: '', enabled: false, source_prefix: '', name: '' },
        }
        await buildMailboxItems()
        mails.value = []
        currentMail.value = null
        return
    }
    try {
        await api.fetch(`/user_api/address/${item.id}`, {
            method: 'DELETE',
        })
        if (settings.value.address === item.address) {
            jwt.value = ''
            settings.value.address = ''
        }
        await refreshWorkspace()
        message.success('邮箱已删除')
    } catch (error) {
        message.error(error.message || '移除邮箱失败')
    }
}

const logoutUser = async () => {
    userJwt.value = ''
    jwt.value = ''
    await router.push(getRouterPathWithLang('/'))
    location.reload()
}

const openComposer = () => {
    sendMailModel.value = {
        fromName: '',
        toName: '',
        toMail: '',
        subject: '',
        contentType: 'text',
        content: '',
    }
    showAddressManage.value = true
}

watch(() => openSettings.value.domains, (domains) => {
    if (!selectedDomain.value && domains?.length) {
        selectedDomain.value = domains[0].value
    }
}, { immediate: true })

watch(currentUsername, (name) => {
    homeWorkspaceActions.value = {
        ...homeWorkspaceActions.value,
        username: name,
    }
}, { immediate: true })

watch(currentPanel, (panel) => {
    homeWorkspaceActions.value = {
        ...homeWorkspaceActions.value,
        primaryAction: panel === 'settings' ? () => { currentPanel.value = 'workspace' } : refreshWorkspace,
        primaryLabel: panel === 'settings' ? '返回邮箱' : '刷新',
        userSettingsActive: panel === 'settings',
    }
}, { immediate: true })

onMounted(async () => {
    homeWorkspaceActions.value = {
        primaryAction: refreshWorkspace,
        primaryLabel: '刷新',
        openUserSettings: () => { currentPanel.value = 'settings' },
        openLogout: () => { showLogoutConfirm.value = true },
        username: currentUsername.value,
        userSettingsActive: false,
    }
    if (domainOptions.value.length > 0) {
        selectedDomain.value = domainOptions.value[0].value
    }
    await refreshWorkspace()
})

onBeforeUnmount(() => {
    homeWorkspaceActions.value = {
        primaryAction: null,
        primaryLabel: '刷新',
        openUserSettings: null,
        openLogout: null,
        username: '',
        userSettingsActive: false,
    }
})
</script>

<template>
    <div class="workspace-page">
        <UserSettings v-if="currentPanel === 'settings'" inline :onBack="() => { currentPanel = 'workspace' }" />
        <div v-else class="workspace-grid">
            <aside class="left-column">
                <n-card class="panel-card create-card" :bordered="false" embedded>
                    <div class="panel-title">创建邮箱</div>
                    <div class="panel-subtitle">邮箱前缀</div>
                    <n-input v-model:value="emailPrefix" placeholder="verify2026" class="field-input" />
                    <div class="hint-row">
                        <span style="font-size: 12px;">不知道用什么前缀？</span>
                        <n-button text type="primary" @click="randomPrefix">随机前缀</n-button>
                    </div>
                    <div class="panel-subtitle">邮箱域名</div>
                    <n-select v-model:value="selectedDomain" :options="domainOptions" class="field-input" />
                    <div class="info-box">
                        创建永久邮箱或临时邮箱时，请填写想要使用的邮箱前缀。前缀只能使用英文字母和数字；别名格式为 example.前缀@{{ selectedDomain || 'mail.bo.edu.kg' }}，别名只是在前缀前面加个“.”，且无需提前创建。
                    </div>
                    <div class="create-actions">
                        <!-- <n-button class="secondary-create" @click="createMailbox(false)">
                            <template #icon>
                                <n-icon :component="EmailOutlined" />
                            </template>
                            临时邮箱
                        </n-button> -->
                        <!-- <n-button class="primary-create" type="success" block :disabled="false" @click="createMailbox(true)">
                            <template #icon>
                                <n-icon :component="EmailOutlined" />
                            </template>
                            永久邮箱
                        </n-button> -->
                    </div>
                    <n-button class="write-button" type="success" block :disabled="false" @click="createMailbox(true)">
                        <template #icon>
                                <n-icon :component="EmailOutlined" />
                            </template>
                            创建邮箱
                    </n-button>
                </n-card>

                <n-card class="panel-card send-card" :bordered="false" embedded>
                    <div class="panel-title small-title">
                        发件
                        <n-icon :component="EmailOutlined" />
                    </div>
                    <p class="send-tip">{{ canSendMail ? '可以开始写邮件。' : '当前发件功能关闭' }}</p>
                    <n-button class="write-button" type="success" block :disabled="!canSendMail" @click="openComposer">
                        <template #icon>
                            <n-icon :component="EmailOutlined" />
                        </template>
                        写邮件
                    </n-button>
                </n-card>
            </aside>

            <section class="mailbox-list-column panel-card">
                <div class="column-header">
                    <div>
                        <div class="column-title">选择邮箱</div>
                        <div class="column-subtitle">{{ mailboxItems.length }} 个地址</div>
                    </div>
                    <n-button circle quaternary>
                        <template #icon>
                            <n-icon :component="EmailOutlined" />
                        </template>
                    </n-button>
                </div>
                <div class="mailbox-list">
                    <button v-for="item in mailboxItems" :key="item.key" class="mailbox-item"
                        :class="{ 'mailbox-item--active': item.key === currentMailboxKey }" @click="switchMailbox(item)">
                        <div class="mailbox-item-top">
                            <span class="mailbox-tag">{{ item.tag }}</span>
                            <div class="mailbox-actions">
                                <n-button text type="primary" @click.stop="copyMailboxAddress(item.address)">
                                    <template #icon><n-icon :component="ContentCopyFilled" /></template>
                                </n-button>
                                <n-button text type="error" @click.stop="removeMailbox(item)">
                                    <template #icon><n-icon :component="DeleteFilled" /></template>
                                </n-button>
                            </div>
                        </div>
                        <div class="mailbox-address">{{ item.address }}</div>
                        <div class="mailbox-meta">{{ item.mailCount }} 封 · 未读 0 · {{ item.sendCount }} 收藏</div>
                        <div class="mailbox-hint">{{ item.hint }}</div>
                    </button>
                </div>
            </section>

            <section class="mail-list-column panel-card">
                <div class="column-header compact-header">
                    <!-- <div class="column-title">收件箱</div> -->
                    <div class="mail-toolbar">
                        <n-select class="mail-folder-select" :value="'mailbox'" :options="[{ label: '收件箱', value: 'mailbox' }]" />
                        <n-button quaternary circle @click="refreshMails">
                            <template #icon>
                                <n-icon :component="RefreshFilled" />
                            </template>
                        </n-button>
                    </div>
                </div>
                <div class="column-subtitle">收件箱 · {{ mails.length }} 封邮件 · 未读 0</div>
                <div class="mail-list-body">
                    <button v-for="mail in mails" :key="mail.id" class="mail-row"
                        :class="{ 'mail-row--active': currentMail?.id === mail.id }" @click="currentMail = mail">
                        <div class="mail-row-subject">{{ mail.subject || '(无主题)' }}</div>
                        <div class="mail-row-meta">{{ mail.source || '-' }}</div>
                    </button>
                    <div v-if="mails.length === 0" class="mail-empty">
                        <n-icon :component="EmailOutlined" :size="56" />
                        <div class="mail-empty-title">还没有邮件</div>
                        <div class="mail-empty-desc">把当前邮箱地址填到需要验证的网站，邮件会自动出现在这里。</div>
                    </div>
                </div>
            </section>

            <section class="mail-preview-column panel-card">
                <div v-if="currentMail" class="preview-wrap">
                    <div class="preview-empty-head">{{ currentMail.address }} · {{ currentMailbox?.hint || '' }}</div>
                    <MailContentRenderer :mail="currentMail" :showEMailTo="false"
                        :enableUserDeleteEmail="openSettings.enableUserDeleteEmail" :showReply="false" :showSaveS3="false" />
                </div>
                <div v-else class="preview-empty">
                    <n-icon :component="EmailOutlined" :size="72" />
                    <div class="preview-empty-title">选择一封邮件</div>
                    <div class="preview-empty-desc">{{ settings.address ? `${settings.address}` : '当前没有激活邮箱地址' }}</div>
                </div>
            </section>
        </div>

        <n-modal v-model:show="showLogoutConfirm" preset="dialog" title="退出登录">
            <p>确定要退出当前账号吗？</p>
            <template #action>
                <n-button :loading="loading" type="warning" tertiary @click="logoutUser">退出登录</n-button>
            </template>
        </n-modal>
        <n-modal v-model:show="showAddressManage" preset="card" title="写邮件" style="width: 720px;">
            <div>当前发件功能界面待接入，可先通过左侧入口创建并切换邮箱。</div>
        </n-modal>
        <AddressCredentialModal v-model:show="showAddressCredential" :address="settings.address" :jwt="jwt"
            :address-password="addressPassword" />
    </div>
</template>

<style scoped>
.workspace-page {
    width: 100%;
    max-width: 100%;
    min-width: 0;
    min-height: calc(100vh - 88px);
    margin: 10px auto 0;
}

.workspace-grid {
    display: grid;
    grid-template-columns: 316px 270px 380px minmax(0, 1fr);
    gap: 0;
    min-height: calc(100vh - 88px);
    min-width: 0;
}

.panel-card,
.mailbox-list-column,
.mail-list-column,
.mail-preview-column {
    min-width: 0;
    background: rgba(255, 255, 255, 0.96);
    border: 1px solid #dce6f3;
    border-radius: 14px;
}

.left-column {
    display: grid;
    gap: 12px;
    margin-right: 12px;
}

.mailbox-list-column {
    border-top-right-radius: 0;
    border-bottom-right-radius: 0;
}

.mail-list-column {
    border-radius: 0;
    border-left: 0;
}

.mail-preview-column {
    border-top-left-radius: 0;
    border-bottom-left-radius: 0;
    border-left: 0;
}

.panel-card {
    padding: 16px;
}

.create-card {
    min-height: 460px;
}

.panel-title {
    color: #0f172a;
    font-size: 18px;
    font-weight: 700;
    margin-bottom: 10px;
}

.small-title {
    display: flex;
    align-items: center;
    justify-content: space-between;
}

.panel-subtitle {
    color: #475569;
    font-size: 14px;
    margin-bottom: 8px;
}

.field-input {
    margin-bottom: 12px;
}

.hint-row {
    display: flex;
    justify-content: space-between;
    gap: 10px;
    margin-bottom: 12px;
    padding: 12px 14px;
    border: 1px solid #dce6f3;
    border-radius: 10px;
    color: #475569;
    font-size: 13px;
    line-height: 1.7;
}

.info-box {
    margin-top: 6px;
    padding: 14px;
    border: 1px solid #cde0fb;
    border-radius: 12px;
    background: #eef5ff;
    color: #47607e;
    font-size: 13px;
    line-height: 1.7;
}

.create-actions {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 10px;
    margin-top: 16px;
}

.secondary-create,
.primary-create,
.write-button {
    height: 40px;
    border-radius: 10px;
}

.quota-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 10px;
}

.quota-item {
    padding: 12px 10px;
    border: 1px solid #dce6f3;
    border-radius: 10px;
    background: #f9fbff;
}

.quota-label {
    color: #64748b;
    font-size: 12px;
    margin-bottom: 6px;
}

.quota-value {
    color: #0f172a;
    font-size: 15px;
    font-weight: 700;
}

.quota-note {
    margin-top: 12px;
    padding: 12px 14px;
    border: 1px solid #f3d19c;
    border-radius: 12px;
    background: #fff8ea;
    color: #b45309;
    font-size: 13px;
    line-height: 1.7;
}

.send-tip {
    color: #64748b;
    font-size: 14px;
    margin: 12px 0 18px;
}

.column-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 16px 18px 10px;
    border-bottom: 1px solid #e3ebf6;
}

.compact-header {
    padding-bottom: 12px;
}

.column-title {
    color: #0f172a;
    font-size: 18px;
    font-weight: 700;
}

.column-subtitle {
    padding: 0 18px 12px 0px;
    color: #64748b;
    font-size: 13px;
}

.mailbox-list {
    padding: 0;
}

.mailbox-item {
    width: 100%;
    padding: 14px 18px;
    text-align: left;
    border: 0;
    border-top: 1px solid #e3ebf6;
    background: transparent;
    cursor: pointer;
}

.mailbox-item--active {
    background: #edf4ff;
}

.mailbox-item-top {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 8px;
}

.mailbox-tag {
    color: #2563eb;
    font-size: 13px;
    font-weight: 700;
}

.mailbox-actions {
    display: flex;
    gap: 2px;
}

.mailbox-address {
    color: #0f172a;
    font-size: 12px;
    font-weight: 700;
    line-height: 1.25;
    word-break: break-all;
}

.mailbox-meta,
.mailbox-hint {
    color: #64748b;
    font-size: 13px;
    margin-top: 6px;
}

.mail-toolbar {
    display: flex;
    align-items: center;
    gap: 10px;
}

.mail-folder-select {
    width: 230px;
}

.mail-list-body {
    min-height: calc(100vh - 300px);
    max-height: calc(100vh - 300px);
    overflow: auto;
    scrollbar-width: none;
    -ms-overflow-style: none;
}

.mail-list-body::-webkit-scrollbar {
    display: none;
}

.mail-row {
    width: 100%;
    padding: 14px 18px;
    border: 0;
    border-top: 1px solid #e3ebf6;
    background: transparent;
    text-align: left;
    cursor: pointer;
}

.mail-row--active {
    background: #edf4ff;
}

.mail-row-subject {
    color: #0f172a;
    font-size: 15px;
    font-weight: 700;
}

.mail-row-meta {
    color: #64748b;
    font-size: 13px;
    margin-top: 6px;
}

.mail-empty,
.preview-empty {
    min-height: calc(100vh - 320px);
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    color: #64748b;
    text-align: center;
    padding: 24px;
}

.mail-empty-title,
.preview-empty-title {
    margin-top: 18px;
    color: #0f172a;
    font-size: 20px;
    font-weight: 700;
}

.mail-empty-desc,
.preview-empty-desc {
    margin-top: 12px;
    max-width: 280px;
    line-height: 1.8;
}

.preview-wrap {
    height: 100%;
    overflow: auto;
}

.preview-empty-head {
    padding: 18px 22px 0;
    color: #64748b;
    font-size: 13px;
}

@media (max-width: 1440px) {
    .workspace-grid {
        grid-template-columns: 300px 250px 340px minmax(360px, 1fr);
    }
}

@media (max-width: 1200px) {
    .workspace-grid {
        grid-template-columns: 1fr;
        gap: 12px;
    }

    .left-column {
        margin-right: 0;
    }

    .mailbox-list-column,
    .mail-list-column,
    .mail-preview-column {
        border-radius: 14px;
        border-left: 1px solid #dce6f3;
    }

    .mail-list-body,
    .mail-empty,
    .preview-empty {
        min-height: 320px;
        max-height: none;
    }

    .toolbar-actions {
        flex-wrap: wrap;
    }
}
</style>
