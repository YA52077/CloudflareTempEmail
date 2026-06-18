<script setup>
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { DeleteFilled } from '@vicons/material'
import { useMessage } from 'naive-ui'

import { useGlobalState } from '../../store'
import { api } from '../../api'
import { getRouterPathWithLang, hashPassword } from '../../utils'

const props = defineProps({
    inline: {
        type: Boolean,
        default: false,
    },
})

const { userJwt, userSettings } = useGlobalState()
const message = useMessage()
const router = useRouter()

const deleteForm = ref({
    currentPassword: '',
    confirmUsername: (userSettings.value.user_email || '').split('@')[0] || '',
})
const passwordForm = ref({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
})

const currentUsername = computed(() => (userSettings.value.user_email || '').split('@')[0] || '用户')
const roleLabel = computed(() => userSettings.value.is_admin ? '管理员' : '普通用户')

const changePassword = async () => {
    if (!passwordForm.value.currentPassword || !passwordForm.value.newPassword) {
        message.error('请填写完整密码信息')
        return
    }
    if (passwordForm.value.newPassword !== passwordForm.value.confirmPassword) {
        message.error('两次输入的新密码不一致')
        return
    }
    try {
        await api.fetch('/user_api/change_password', {
            method: 'POST',
            body: JSON.stringify({
                current_password: await hashPassword(passwordForm.value.currentPassword),
                new_password: await hashPassword(passwordForm.value.newPassword),
            }),
        })
        passwordForm.value = { currentPassword: '', newPassword: '', confirmPassword: '' }
        message.success('密码修改成功，请重新登录')
        userJwt.value = ''
        await router.push(getRouterPathWithLang('/'))
        location.reload()
    } catch (error) {
        message.error(error.message || '修改密码失败')
    }
}

const deleteAccount = async () => {
    if (!deleteForm.value.currentPassword || !deleteForm.value.confirmUsername) {
        message.error('请先填写确认信息')
        return
    }
    try {
        await api.fetch('/user_api/delete_account', {
            method: 'POST',
            body: JSON.stringify({
                current_password: await hashPassword(deleteForm.value.currentPassword),
                confirm_username: deleteForm.value.confirmUsername,
            }),
        })
        userJwt.value = ''
        message.success('账户已删除')
        await router.push(getRouterPathWithLang('/'))
        location.reload()
    } catch (error) {
        message.error(error.message || '删除账户失败')
    }
}

</script>

<template>
    <div class="settings-page" :class="{ 'settings-page--inline': inline }" v-if="userSettings.user_email">
        

        <n-card :bordered="false" embedded class="hero-card">
            <div class="hero-topline">用户设置</div>
            <div class="hero-role">{{ roleLabel }}</div>
            <h1>管理你的账号资料</h1>
            <p>用户名创建后固定不变。这里可以修改登录密码，或主动删除当前账户。</p>
        </n-card>

        <div class="settings-grid">
            <n-card :bordered="false" embedded class="danger-card">
                <div class="card-title-row">
                    <h2>删除账户</h2>
                    <n-icon :component="DeleteFilled" />
                </div>
                <p class="card-desc">用户名固定为 {{ currentUsername }}，不支持修改。</p>
                <div class="warning-box">
                    删除后会清除账号、名下邮箱、邮件记录、收藏和第三方客户端密码，且不可恢复。请输入当前密码，并输入用户名 {{ currentUsername }} 确认删除。
                </div>
                <div class="field-block">
                    <label>当前密码</label>
                    <n-input v-model:value="deleteForm.currentPassword" type="password" placeholder="输入当前密码" show-password-on="click" />
                </div>
                <div class="field-block">
                    <label>确认用户名</label>
                    <n-input v-model:value="deleteForm.confirmUsername" :placeholder="currentUsername" />
                </div>
                <n-button class="danger-button" block type="error" @click="deleteAccount">
                    <template #icon>
                        <n-icon :component="DeleteFilled" />
                    </template>
                    删除我的账户
                </n-button>
            </n-card>

            <n-card :bordered="false" embedded class="password-card">
                <h2>修改密码</h2>
                <div class="field-block">
                    <label>当前密码</label>
                    <n-input v-model:value="passwordForm.currentPassword" type="password" show-password-on="click" />
                </div>
                <div class="field-block">
                    <label>新密码</label>
                    <n-input v-model:value="passwordForm.newPassword" type="password" placeholder="至少 8 位，建议含标点符号" show-password-on="click" />
                </div>
                <div class="field-block">
                    <label>确认新密码</label>
                    <n-input v-model:value="passwordForm.confirmPassword" type="password" show-password-on="click" />
                </div>
                <n-button class="primary-button" block type="success" @click="changePassword">更新密码</n-button>
            </n-card>
        </div>

    </div>
</template>

<style scoped>
.settings-page {
    width: min(1180px, 100%);
    margin: 0 auto;
    padding: 12px 0 24px;
}

.settings-page--inline {
    width: min(1180px, calc(100vw - 48px));
}

.settings-header-actions {
    display: flex;
    justify-content: flex-end;
    margin-bottom: 12px;
}

.hero-card {
    position: relative;
    padding: 22px 18px 20px;
    border-radius: 16px;
    border: 1px solid #dbe7f4;
}

.hero-topline {
    color: #2563eb;
    font-size: 14px;
    font-weight: 700;
    margin-bottom: 10px;
}

.hero-card h1 {
    margin: 0;
    color: #0f172a;
    font-size: 32px;
    line-height: 1.15;
}

.hero-card p {
    margin: 14px 0 0;
    color: #475569;
    font-size: 14px;
    line-height: 1.8;
}

.hero-role {
    position: absolute;
    top: 18px;
    right: 18px;
    padding: 6px 14px;
    border-radius: 999px;
    background: #dcfce7;
    color: #166534;
    font-size: 13px;
    font-weight: 700;
}

.settings-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 18px;
    margin-top: 18px;
}

.danger-card,
.password-card,
.client-card {
    border: 1px solid #dbe7f4;
    border-radius: 16px;
    padding: 18px 16px;
}

.card-title-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 10px;
}

.card-title-row h2,
.password-card h2,
.client-card h2 {
    margin: 0;
    font-size: 18px;
    color: #0f172a;
}

.card-desc {
    margin: 0 0 12px;
    color: #64748b;
}

.warning-box {
    margin-bottom: 14px;
    padding: 12px 14px;
    border: 1px solid #fecaca;
    border-radius: 12px;
    background: #fff1f2;
    color: #dc2626;
    font-size: 12px;
    line-height: 1.7;
}

.field-block {
    margin-top: 14px;
}

.field-block label {
    display: block;
    margin-bottom: 8px;
    color: #334155;
    font-size: 14px;
    font-weight: 600;
}

.danger-button,
.primary-button {
    margin-top: 18px;
    height: 40px;
    border-radius: 12px;
}

.client-card {
    margin-top: 18px;
}

.client-card p {
    color: #475569;
    line-height: 1.8;
}

.client-empty {
    margin-top: 36px;
}

.passkey-actions {
    display: flex;
    gap: 12px;
    flex-wrap: wrap;
    margin-top: 16px;
}

.passkey-empty {
    color: #64748b;
}

.passkey-list {
    display: grid;
    gap: 12px;
}

.passkey-item {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 12px 14px;
    border: 1px solid #dbe7f4;
    border-radius: 12px;
}

.passkey-name {
    color: #0f172a;
    font-weight: 700;
}

.passkey-meta {
    color: #64748b;
    font-size: 12px;
    margin-top: 6px;
    word-break: break-all;
}

.passkey-buttons {
    display: flex;
    gap: 8px;
}

@media (max-width: 960px) {
    .settings-grid {
        grid-template-columns: 1fr;
    }

    .settings-page--inline {
        width: calc(100vw - 24px);
    }
}
</style>
