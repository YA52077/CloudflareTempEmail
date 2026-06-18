<script setup>
import { onMounted, ref } from 'vue'
import { User, ExchangeAlt } from '@vicons/fa'

import { useGlobalState } from '../../store'
import { api } from '../../api'
import AddressManagement from '../user/AddressManagement.vue'
import AddressSelect from '../../components/AddressSelect.vue'
import AddressCredentialModal from '../../components/AddressCredentialModal.vue'
import LocalAddress from './LocalAddress.vue'
import TelegramAddress from './TelegramAddress.vue'

const {
    jwt,
    settings,
    showAddressCredential,
    userJwt,
    isTelegram,
    addressPassword,
} = useGlobalState()

const showAddressManage = ref(false)

onMounted(async () => {
    await api.getSettings()
})
</script>

<template>
    <div>
        <n-card :bordered="false" embedded v-if="!settings.fetched">
            <n-skeleton style="height: 50vh" />
        </n-card>
        <div v-else-if="settings.address">
            <n-alert type="info" :show-icon="false" :bordered="false">
                <AddressSelect>
                    <template #actions>
                        <n-button class="address-manage" size="small" tertiary type="primary"
                            @click="showAddressManage = true">
                            <n-icon :component="ExchangeAlt" />
                            地址管理
                        </n-button>
                    </template>
                </AddressSelect>
            </n-alert>
        </div>
        <div v-else-if="isTelegram" class="center">
            <n-card :bordered="false" embedded style="max-width: 900px; width: 100%;">
                <TelegramAddress />
            </n-card>
        </div>
        <div v-else-if="userJwt" class="center">
            <n-card :bordered="false" embedded style="max-width: 900px; width: 100%;">
                <AddressManagement />
            </n-card>
        </div>
        <div v-else class="center">
            <n-card :bordered="false" embedded style="max-width: 720px; width: 100%;">
                <n-alert v-if="jwt" type="warning" :show-icon="false" :bordered="false" closable>
                    <span>邮箱地址凭证无效或邮箱地址不存在，也可能是网络连接异常，请稍后再尝试。</span>
                </n-alert>
                <n-empty description="请先在首页登录账号，再继续管理邮箱地址。">
                    <template #icon>
                        <n-icon :component="User" />
                    </template>
                </n-empty>
            </n-card>
        </div>
        <AddressCredentialModal v-model:show="showAddressCredential" :address="settings.address" :jwt="jwt"
            :address-password="addressPassword" />
        <n-modal v-model:show="showAddressManage" preset="card" title="地址管理" style="width: 720px;">
            <TelegramAddress v-if="isTelegram" />
            <AddressManagement v-else-if="userJwt" />
            <LocalAddress v-else />
        </n-modal>
    </div>
</template>

<style scoped>
.n-alert {
    margin-top: 10px;
    margin-bottom: 10px;
    text-align: center;
}

.n-card {
    margin-top: 10px;
}

.center {
    display: flex;
    text-align: left;
    place-items: center;
    justify-content: center;
    margin: 20px;
}

.address-manage {
    flex: 0 0 auto;
    white-space: nowrap;
}
</style>
