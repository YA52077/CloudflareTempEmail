<script setup>
import { defineAsyncComponent, onMounted, ref, watch } from 'vue'
import { useMessage } from 'naive-ui'
import { useRoute } from 'vue-router'

import { useGlobalState } from '../store'
import { api } from '../api'
import { useIsMobile } from '../utils/composables'
import { FullscreenExitOutlined } from '@vicons/material'

import AddressBar from './index/AddressBar.vue'
import HomeAuthHero from './index/HomeAuthHero.vue'
import HomeLoggedInWorkspace from './index/HomeLoggedInWorkspace.vue'
import MailBox from '../components/MailBox.vue'
import SendBox from '../components/SendBox.vue'
import AutoReply from './index/AutoReply.vue'
import AccountSettings from './index/AccountSettings.vue'
import Appearance from './common/Appearance.vue'
import Webhook from './index/Webhook.vue'
import Attachment from './index/Attachment.vue'
import About from './common/About.vue'
import SimpleIndex from './index/SimpleIndex.vue'

const {
  loading,
  settings,
  openSettings,
  indexTab,
  globalTabplacement,
  useSimpleIndex,
  userJwt,
  userSettings,
  userOpenSettings,
} = useGlobalState()
const message = useMessage()
const route = useRoute()
const isMobile = useIsMobile()

const SendMail = defineAsyncComponent(() => {
  loading.value = true
  return import('./index/SendMail.vue')
    .finally(() => loading.value = false)
})

const fetchMailData = async (limit, offset) => {
  if (mailIdQuery.value > 0) {
    const singleMail = await api.fetch(`/api/mail/${mailIdQuery.value}`)
    if (singleMail) return { results: [singleMail], count: 1 }
    return { results: [], count: 0 }
  }
  return await api.fetch(`/api/mails?limit=${limit}&offset=${offset}`)
}

const deleteMail = async (curMailId) => {
  await api.fetch(`/api/mails/${curMailId}`, { method: 'DELETE' })
}

const deleteSenboxMail = async (curMailId) => {
  await api.fetch(`/api/sendbox/${curMailId}`, { method: 'DELETE' })
}

const fetchSenboxData = async (limit, offset) => {
  return await api.fetch(`/api/sendbox?limit=${limit}&offset=${offset}`)
}

const saveToS3 = async (mail_id, filename, blob) => {
  try {
    const { url } = await api.fetch(`/api/attachment/put_url`, {
      method: 'POST',
      body: JSON.stringify({ key: `${mail_id}/${filename}` }),
    })
    const formData = new FormData()
    formData.append(filename, blob)
    await fetch(url, {
      method: 'PUT',
      body: formData,
    })
    message.success('保存到 s3 成功')
  } catch (error) {
    console.error(error)
    message.error(error.message || 'save to s3 error')
  }
}

const mailBoxKey = ref('')
const mailIdQuery = ref('')
const showMailIdQuery = ref(false)
const registerJustSucceeded = ref(false)

const showLandingHome = () => !userJwt.value
const showMailboxWorkspace = () => !!settings.value.address

const queryMail = () => {
  mailBoxKey.value = Date.now()
}

const refreshUserEntryState = async () => {
  if (!userOpenSettings.value.fetched) {
    await api.getUserOpenSettings(message)
  }
  if (userJwt.value) {
    userSettings.value.fetched = false
    await api.getUserSettings(message)
  }
}

const refreshMailboxState = async () => {
  settings.value.fetched = false
  await api.getSettings()
}

const handleLoginSuccess = async () => {
  registerJustSucceeded.value = false
  await refreshUserEntryState()
  await refreshMailboxState()
}

const handleRegisterSuccess = async () => {
  registerJustSucceeded.value = true
  await refreshUserEntryState()
}

watch(route, () => {
  if (!route.query.mail_id) {
    showMailIdQuery.value = false
    mailIdQuery.value = ''
    queryMail()
  }
})

watch(userJwt, async (nextValue, prevValue) => {
  if (nextValue === prevValue) return
  if (!nextValue) {
    settings.value = {
      fetched: true,
      send_balance: 0,
      address: '',
      auto_reply: {
        subject: '',
        message: '',
        enabled: false,
        source_prefix: '',
        name: '',
      },
    }
    return
  }
  await refreshMailboxState()
})

onMounted(async () => {
  if (route.query.mail_id) {
    showMailIdQuery.value = true
    mailIdQuery.value = route.query.mail_id
    queryMail()
  }

  if (!openSettings.value.fetched) {
    await api.getOpenSettings(message)
  }
  await refreshUserEntryState()
  await refreshMailboxState()
})
</script>

<template>
  <div>
    <div v-if="useSimpleIndex">
      <SimpleIndex />
    </div>
    <div v-else-if="showLandingHome()">
      <HomeAuthHero @login-success="handleLoginSuccess" @register-success="handleRegisterSuccess" />
    </div>
    <div v-else>
      <HomeLoggedInWorkspace v-if="userJwt" />
      <template v-else>
        <AddressBar />
        <n-tabs v-if="showMailboxWorkspace()" type="card" v-model:value="indexTab" :placement="globalTabplacement">
        <template #prefix v-if="!isMobile">
          <n-button @click="useSimpleIndex = true" tertiary size="small">
            <template #icon>
              <n-icon>
                <FullscreenExitOutlined />
              </n-icon>
            </template>
            极简模式
          </n-button>
        </template>
        <n-tab-pane name="mailbox" tab="收件箱">
          <div v-if="showMailIdQuery" style="margin-bottom: 10px;">
            <n-input-group>
              <n-input v-model:value="mailIdQuery" />
              <n-button @click="queryMail" type="primary" tertiary>
                查询
              </n-button>
            </n-input-group>
          </div>
          <MailBox :key="mailBoxKey" :showEMailTo="false" :showReply="openSettings.enableSendMail"
            :showSaveS3="openSettings.isS3Enabled" :saveToS3="saveToS3"
            :enableUserDeleteEmail="openSettings.enableUserDeleteEmail" :fetchMailData="fetchMailData"
            :deleteMail="deleteMail" :showFilterInput="true" />
        </n-tab-pane>
        <n-tab-pane v-if="openSettings.enableSendMail" name="sendbox" tab="发件箱">
          <SendBox :fetchMailData="fetchSenboxData" :enableUserDeleteEmail="openSettings.enableUserDeleteEmail"
            :deleteMail="deleteSenboxMail" />
        </n-tab-pane>
        <n-tab-pane v-if="openSettings.enableSendMail" name="sendmail" tab="发送邮件">
          <SendMail />
        </n-tab-pane>
        <n-tab-pane name="accountSettings" tab="账户">
          <AccountSettings />
        </n-tab-pane>
        <n-tab-pane name="appearance" tab="外观">
          <Appearance :showUseSimpleIndex="true" />
        </n-tab-pane>
        <n-tab-pane v-if="openSettings.enableAutoReply" name="auto_reply" tab="自动回复">
          <AutoReply />
        </n-tab-pane>
        <n-tab-pane v-if="openSettings.enableWebhook" name="webhook" tab="Webhook 设置">
          <Webhook />
        </n-tab-pane>
        <n-tab-pane v-if="openSettings.isS3Enabled" name="s3_attachment" tab="S3附件">
          <Attachment />
        </n-tab-pane>
        <n-tab-pane v-if="openSettings.enableIndexAbout" name="about" tab="关于">
          <About />
        </n-tab-pane>
      </n-tabs>
      </template>
    </div>
  </div>
</template>

<style scoped>
.post-login-setup {
  max-width: 1100px;
  margin: 0 auto;
  padding: 40px 24px 56px;
  display: grid;
  gap: 20px;
}

.setup-card,
.address-management-card {
  width: 100%;
  text-align: left;
}

.setup-eyebrow {
  color: var(--n-color-primary);
  font-size: 14px;
  font-weight: 700;
  margin-bottom: 8px;
}

.setup-card h2 {
  margin: 0;
  font-size: 32px;
  line-height: 1.2;
}

.setup-card p {
  margin: 12px 0 0;
  color: var(--n-text-color-2);
  line-height: 1.75;
}

@media (max-width: 640px) {
  .post-login-setup {
    padding: 24px 16px 40px;
  }

  .setup-card h2 {
    font-size: 26px;
  }
}
</style>
