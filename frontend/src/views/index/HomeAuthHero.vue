<script setup>
import { computed } from 'vue'

import { useGlobalState } from '../../store'
import UserLogin from '../user/UserLogin.vue'

const emit = defineEmits(['login-success', 'register-success'])

const { openSettings } = useGlobalState()

const featuredDomains = computed(() => {
    return (openSettings.value.domains || []).slice(0, 2)
})

const featureCards = [
    {
        key: 'ownership',
        title: '永久归属',
        description: '邮箱绑定账号，请至少每 30 天登录一次，否则账号和名下永久邮箱会自动清理。',
    },
    {
        key: 'verification',
        title: '临时验证',
        description: '为注册、测试、隔离收件快速生成地址，先登录账号后再继续创建邮箱。',
    },
    {
        key: 'alias',
        title: '邮箱别名',
        description: '例如前缀 bbb 可接收 example.bbb@域名；别名只是在前缀前面加个“.”，且无需提前创建。',
    },
    {
        key: 'clients',
        title: '客户端收发',
        description: '可像 QQ 邮箱、Outlook、Apple Mail 一样添加你的永久邮箱。',
    },
]
</script>

<template>
    <div class="hero-page">
        <section class="hero-copy">
            <div class="hero-title-row">
                <div class="hero-icon">
                    <span>✉</span>
                </div>
                <h1>登录后管理你的邮箱</h1>
            </div>
            <p class="hero-description">
                创建临时邮箱或永久邮箱，集中查看收件记录，换设备也能继续管理。
            </p>

            <div v-if="featuredDomains.length" class="domain-strip">
                <span class="domain-label">支持域名邮箱</span>
                <div class="domain-tags">
                    <span v-for="item in featuredDomains" :key="item.value" class="domain-chip">
                        {{ item.label }}
                    </span>
                </div>
            </div>

            <div class="feature-grid">
                <div v-for="item in featureCards" :key="item.key" class="feature-card">
                    <h3>{{ item.title }}</h3>
                    <p>{{ item.description }}</p>
                </div>
            </div>
        </section>

        <section class="auth-panel">
            <UserLogin variant="landing" @login-success="emit('login-success')"
                @register-success="emit('register-success')" />
        </section>
    </div>
</template>

<style scoped>
.hero-page {
    width: min(1240px, calc(100vw - 120px));
    margin: 58px auto 0;
    display: grid;
    grid-template-columns: minmax(0, 1fr) 420px;
    gap: 54px;
    align-items: start;
    min-height: calc(100vh - 150px);
    text-align: left;
}

.hero-page :deep(*) {
    box-sizing: border-box;
}

.hero-copy {
    min-width: 0;
    padding-top: 76px;
    padding-right: 8px;
}

.hero-title-row {
    display: flex;
    align-items: center;
    gap: 18px;
}

.hero-icon {
    width: 58px;
    height: 58px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    border-radius: 16px;
    color: #fff;
    font-size: 28px;
    background: linear-gradient(135deg, #2f6cf6 0%, #14b8a6 100%);
    box-shadow: 0 16px 32px rgba(47, 108, 246, 0.18);
    flex: 0 0 auto;
}

.hero-title-row :deep(h1),
.hero-title-row :deep(h2) {
    margin: 0;
    color: #1e293b;
    font-size: clamp(48px, 4.6vw, 72px);
    line-height: 1.08;
    font-weight: 800;
    letter-spacing: -0.035em;
}

.hero-description {
    margin: 24px 0 0;
    max-width: 720px;
    color: #64748b;
    font-size: 16px;
    line-height: 1.8;
}

.domain-strip {
    margin-top: 42px;
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 12px;
    padding: 14px 16px;
    border: 1px solid #dbe5f0;
    border-radius: 14px;
    background: rgba(255, 255, 255, 0.9);
}

.domain-label {
    color: #0f172a;
    font-size: 15px;
    font-weight: 700;
}

.domain-tags {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
}

.domain-chip {
    display: inline-flex;
    align-items: center;
    padding: 4px 12px;
    border-radius: 7px;
    background: #edf4ff;
    color: var(--muted);
    font-size: 13px;
    font-weight: 700;
    border: 1px solid rgba(37, 99, 235, .2);
}

.feature-grid {
    margin-top: 12px;
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 12px;
}

.feature-card {
    min-height: 112px;
    padding: 16px 16px;
    border: 1px solid #dbe5f0;
    border-radius: 14px;
    background: rgba(255, 255, 255, 0.96);
}

.feature-card h3 {
    margin: 0 0 10px;
    color: #0f172a;
    font-size: 17px;
    font-weight: 700;
}

.feature-card p {
    margin: 0;
    color: #475569;
    font-size: 14px;
    line-height: 1.8;
}

.auth-panel {
    width: 100%;
    padding-top: 64px;
    display: flex;
    justify-content: flex-end;
}

@media (max-width: 1200px) {
    .hero-page {
        width: min(100%, calc(100vw - 40px));
        grid-template-columns: minmax(0, 1fr) 400px;
        gap: 40px;
    }
}

@media (max-width: 960px) {
    .hero-page {
        width: calc(100vw - 32px);
        margin-top: 18px;
        grid-template-columns: 1fr;
        gap: 28px;
        min-height: auto;
    }

    .hero-copy {
        padding-top: 0;
    }

    .auth-panel {
        padding-top: 0;
    }

    .hero-copy,
    .auth-panel {
        padding-top: 0;
    }

    .hero-title-row :deep(h1),
    .hero-title-row :deep(h2) {
        font-size: clamp(38px, 10vw, 56px);
    }

    .hero-description {
        font-size: 17px;
        line-height: 1.75;
    }

    .feature-grid {
        grid-template-columns: 1fr;
    }
}

@media (max-width: 640px) {
    .hero-page {
        width: calc(100vw - 24px);
        margin-top: 14px;
    }

    .hero-title-row {
        align-items: flex-start;
        gap: 12px;
    }

    .hero-icon {
        width: 48px;
        height: 48px;
        font-size: 22px;
        border-radius: 14px;
    }

    .hero-description {
        margin-top: 18px;
        font-size: 16px;
    }

    .domain-strip {
        margin-top: 28px;
        padding: 14px;
    }

    .feature-card {
        min-height: auto;
        padding: 18px 16px;
    }
}
</style>
