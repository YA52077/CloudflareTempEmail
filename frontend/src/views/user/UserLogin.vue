<script setup>
import { computed, ref } from 'vue'
import { useMessage } from 'naive-ui'

import { api } from '../../api'
import { useGlobalState } from '../../store'
import { hashPassword } from '../../utils'

const props = defineProps({
    variant: {
        type: String,
        default: 'default',
    },
})

const emit = defineEmits(['login-success', 'register-success'])

const { userJwt, userOpenSettings, userSettings } = useGlobalState()
const message = useMessage()

const tabValue = ref('signup')
const showModal = ref(false)
const user = ref({
    email: '',
    password: '',
    code: '',
})
const confirmPassword = ref('')
const signupCfToken = ref('')
const resetCfToken = ref('')
const loginCfToken = ref('')
const signupTurnstileRef = ref(null)
const resetTurnstileRef = ref(null)
const loginTurnstileRef = ref(null)

const isLandingVariant = computed(() => props.variant === 'landing')
const allowRegister = computed(() => isLandingVariant.value || userOpenSettings.value.enable)
const cardTitle = computed(() => tabValue.value === 'signin' ? '账号登录' : '创建账户')
const cardDescription = computed(() => tabValue.value === 'signin'
    ? '登录后进入邮箱工作台。'
    : '登录后进入邮箱工作台。')

const resetFormAfterRegister = () => {
    user.value.password = ''
    user.value.code = ''
    confirmPassword.value = ''
}

const validateRegisterForm = () => {
    if (!user.value.email || !user.value.password) {
        message.error('请输入邮箱和密码')
        return false
    }
    if (user.value.password !== confirmPassword.value) {
        message.error('两次输入的密码不一致')
        return false
    }
    if (!user.value.code && userOpenSettings.value.enableMailVerify) {
        message.error('请输入验证码')
        return false
    }
    return true
}

const finishLogin = async (nextUserJwt) => {
    userJwt.value = nextUserJwt
    userSettings.value.fetched = false
    await api.getUserSettings(message)
    emit('login-success')
}

const emailLogin = async () => {
    if (!user.value.email || !user.value.password) {
        message.error('请输入邮箱和密码')
        return
    }
    try {
        const res = await api.fetch('/user_api/login', {
            method: 'POST',
            body: JSON.stringify({
                email: user.value.email,
                password: await hashPassword(user.value.password),
                cf_token: loginCfToken.value,
            }),
        })
        await finishLogin(res.jwt)
    } catch (error) {
        message.error(error.message || 'login failed')
        loginTurnstileRef.value?.refresh?.()
    }
}

const verifyCodeExpire = ref(0)
const verifyCodeTimeout = ref(0)

const getVerifyCodeTimeout = () => {
    if (!verifyCodeExpire.value || verifyCodeExpire.value < new Date().getTime()) return 0
    return Math.round((verifyCodeExpire.value - new Date().getTime()) / 1000)
}

const sendVerificationCode = async () => {
    if (!user.value.email) {
        message.error('请输入邮箱')
        return
    }
    const currentCfToken = showModal.value ? resetCfToken.value : signupCfToken.value
    try {
        const res = await api.fetch('/user_api/verify_code', {
            method: 'POST',
            body: JSON.stringify({
                email: user.value.email,
                cf_token: currentCfToken,
            }),
        })
        if (res && res.expirationTtl) {
            message.success(`验证码已发送, ${res.expirationTtl} 秒后失效`)
            verifyCodeExpire.value = new Date().getTime() + res.expirationTtl * 1000
            const intervalId = setInterval(() => {
                verifyCodeTimeout.value = getVerifyCodeTimeout()
                if (verifyCodeTimeout.value <= 0) {
                    clearInterval(intervalId)
                    verifyCodeTimeout.value = 0
                }
            }, 1000)
        }
    } catch (error) {
        message.error(error.message || 'send verification code failed')
    }
    if (showModal.value) {
        resetTurnstileRef.value?.refresh?.()
    } else {
        signupTurnstileRef.value?.refresh?.()
    }
}

const emailSignup = async () => {
    if (!validateRegisterForm()) return
    try {
        const res = await api.fetch('/user_api/register', {
            method: 'POST',
            body: JSON.stringify({
                email: user.value.email,
                password: await hashPassword(user.value.password),
                code: user.value.code,
                cf_token: showModal.value ? resetCfToken.value : signupCfToken.value,
            }),
            message,
        })
        if (res) {
            tabValue.value = 'signin'
            resetFormAfterRegister()
            showModal.value = false
            message.success('注册成功，请使用新账号登录')
            emit('register-success')
        }
    } catch (error) {
        message.error(error.message || 'register failed')
    }
}
</script>

<template>
    <div class="auth-card-shell" :class="{ 'auth-card-shell--landing': isLandingVariant }">
        <div class="auth-card-brand">邮箱 Mail</div>
        <h2>{{ cardTitle }}</h2>
        <p>{{ cardDescription }}</p>

        <div class="auth-card-tabs">
            <button class="auth-tab" :class="{ 'auth-tab--active': tabValue === 'signin' }" @click="tabValue = 'signin'">
                登录
            </button>
            <button class="auth-tab" :class="{ 'auth-tab--active': tabValue === 'signup' }" @click="tabValue = 'signup'">
                注册
            </button>
        </div>

        <div v-if="tabValue === 'signin'" class="auth-form-block">
            <n-form>
                <n-form-item-row label="用户名">
                    <n-input class="auth-input" v-model:value="user.email" placeholder="请输入用户名" />
                </n-form-item-row>
                <n-form-item-row label="密码">
                    <n-input class="auth-input" v-model:value="user.password" type="password" placeholder="请输入密码"
                        show-password-on="click" @keyup.enter="emailLogin" />
                </n-form-item-row>
                <n-button class="primary-action" @click="emailLogin" color="#88a9f4" block>
                    进入邮箱
                </n-button>
                <n-button text class="tiny-link" @click="showModal = true">
                    忘记密码
                </n-button>
            </n-form>
        </div>

        <div v-else-if="allowRegister" class="auth-form-block">
            <n-form>
                <n-form-item-row label="用户名">
                    <n-input class="auth-input" v-model:value="user.email" placeholder="mail2026" />
                </n-form-item-row>
                <n-form-item-row label="密码">
                    <n-input class="auth-input" v-model:value="user.password" type="password" placeholder="至少 8 位，含两类字符"
                        show-password-on="click" @keyup.enter="emailSignup" />
                </n-form-item-row>
                <n-form-item-row label="确认密码">
                    <n-input class="auth-input" v-model:value="confirmPassword" type="password" placeholder="再次输入密码"
                        show-password-on="click" @keyup.enter="emailSignup" />
                </n-form-item-row>
                <n-form-item-row v-if="userOpenSettings.enableMailVerify" label="验证码">
                    <n-input-group>
                        <n-input class="auth-input" v-model:value="user.code" placeholder="请输入验证码" />
                        <n-button @click="sendVerificationCode" type="primary" ghost :disabled="verifyCodeTimeout > 0">
                            {{ verifyCodeTimeout > 0 ? `等待${verifyCodeTimeout}秒` : '发送验证码' }}
                        </n-button>
                    </n-input-group>
                </n-form-item-row>
                <div class="signup-note">
                    同一 IP 最近 24 小时最多注册 1 次。<br>
                    注册后请先登录，再继续创建邮箱地址。
                </div>
                <n-button class="primary-action" @click="emailSignup" color="#88a9f4" block>
                    注册并进入邮箱
                </n-button>
            </n-form>
        </div>

        <n-modal v-model:show="showModal" style="max-width: 600px;" preset="card" title="忘记密码">
            <n-form v-if="userOpenSettings.enable && userOpenSettings.enableMailVerify">
                <n-form-item-row label="邮箱">
                    <n-input class="auth-input" v-model:value="user.email" placeholder="请输入邮箱" />
                </n-form-item-row>
                <n-form-item-row label="密码">
                    <n-input class="auth-input" v-model:value="user.password" type="password" placeholder="请输入密码"
                        show-password-on="click" @keyup.enter="emailSignup" />
                </n-form-item-row>
                <n-form-item-row label="确认密码">
                    <n-input v-model:value="confirmPassword" type="password" placeholder="再次输入密码"
                        show-password-on="click" @keyup.enter="emailSignup" />
                </n-form-item-row>
                <n-form-item-row label="验证码">
                    <n-input-group>
                        <n-input class="auth-input" v-model:value="user.code" placeholder="请输入验证码" />
                        <n-button @click="sendVerificationCode" type="primary" ghost :disabled="verifyCodeTimeout > 0">
                            {{ verifyCodeTimeout > 0 ? `等待${verifyCodeTimeout}秒` : '发送验证码' }}
                        </n-button>
                    </n-input-group>
                </n-form-item-row>
                <n-button class="primary-action" @click="emailSignup" color="#88a9f4" block>
                    重置密码
                </n-button>
            </n-form>
            <n-alert v-else :show-icon="false" :bordered="false">
                <span>未开启邮箱验证或未开启注册功能，无法重置密码，请联系管理员</span>
            </n-alert>
        </n-modal>
    </div>
</template>

<style scoped>
.auth-card-shell {
    width: 100%;
    padding: 20px 28px 24px;
    border-radius: 18px;
    border: 1px solid rgba(219, 229, 240, 0.9);
    background: rgba(255, 255, 255, 0.98);
    box-shadow: 0 16px 36px rgba(15, 23, 42, 0.07);
}

.auth-card-brand {
    margin-bottom: 10px;
    color: #2563eb;
    font-size: 14px;
    font-weight: 700;
}

.auth-card-shell h2 {
    margin: 0;
    color: #0f172a;
    font-size: 24px;
    line-height: 1.12;
    font-weight: 800;
}

.auth-card-shell p {
    margin: 10px 0 16px;
    color: #475569;
    line-height: 1.65;
}

.auth-card-tabs {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 0;
    padding: 6px;
    border-radius: 12px;
    background: #e8eef7;
    margin-bottom: 18px;
}

.auth-tab {
    height: 40px;
    border: 0;
    border-radius: 9px;
    background: transparent;
    color: #526072;
    font-size: 15px;
    font-weight: 700;
    cursor: pointer;
}

.auth-tab--active {
    background: #2f6cf6;
    color: #fff;
    box-shadow: 0 6px 16px rgba(47, 108, 246, 0.18);
}

.auth-form-block :deep(.n-form-item-label__text) {
    font-weight: 600;
    color: #334155;
}

.auth-input :deep(.n-input-wrapper) {
    min-height: 42px;
    border-radius: 10px;
    box-shadow: none;
    border: 1px solid #d9e3f0;
    background: #ffffff;
}

.auth-input :deep(.n-input__input-el) {
    height: 42px;
}

.auth-input :deep(.n-input__placeholder) {
    color: #a3afbf;
}

.primary-action {
    margin-top: 18px;
    height: 42px;
    border-radius: 10px;
    --n-color: #2f6cf6;
    --n-color-hover: #2f6cf6;
    --n-color-pressed: #2f6cf6;
    --n-text-color: #ffffff;
    --n-border: none;
    box-shadow: none;
}

.primary-action :deep(.n-button__content) {
    font-weight: 700;
}

.tiny-link {
    margin-top: 10px;
    padding-left: 0;
    color: #2f6cf6;
    justify-content: flex-start;
}

.signup-note {
    margin-top: 8px;
    padding: 12px 14px;
    border: 1px solid #d8e4f5;
    border-radius: 10px;
    background: #eef5ff;
    color: #4b5563;
    font-size: 13px;
    line-height: 1.7;
}

@media (max-width: 640px) {
    .auth-card-shell {
        padding: 18px 16px 20px;
        border-radius: 16px;
    }

    .auth-card-shell h2 {
        font-size: 24px;
    }

    .auth-tab {
        height: 40px;
        font-size: 15px;
    }
}
</style>
