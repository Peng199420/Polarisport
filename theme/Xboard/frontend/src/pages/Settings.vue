<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { state, request, date, refreshAccount, notify, clearAuth } from '../api'

const router = useRouter()
const dialog = ref('')
const pending = ref(false)
const saving = ref('')
const error = ref('')
const oldPassword = ref('')
const newPassword = ref('')
const confirmPassword = ref('')
const sessions = ref([])
const sessionLoading = ref(false)
const sessionError = ref('')
function open(name) {
    dialog.value = name
    error.value = ''
}
async function toggle(key, event) {
    const value = event.target.checked
    saving.value = key
    try {
        await request('user/update', { [key]: value ? 1 : 0 })
        state.user[key] = value ? 1 : 0
        notify('通知偏好已保存')
    } catch (failure) {
        event.target.checked = !!state.user[key]
        notify(failure.message, true)
    } finally {
        saving.value = ''
    }
}
async function changePassword() {
    error.value = ''
    if (newPassword.value !== confirmPassword.value) {
        error.value = '两次输入的新密码不一致'
        return
    }
    pending.value = true
    try {
        await request('user/changePassword', {
            old_password: oldPassword.value,
            new_password: newPassword.value,
        })
        oldPassword.value = ''
        newPassword.value = ''
        confirmPassword.value = ''
        dialog.value = ''
        notify('登录密码已更新')
    } catch (failure) {
        error.value = failure.message
    } finally {
        pending.value = false
    }
}
async function resetSecurity() {
    pending.value = true
    error.value = ''
    try {
        await request('user/resetSecurity', undefined, 'GET')
        await refreshAccount()
        dialog.value = ''
        notify('订阅信息已重置，请在客户端重新导入')
    } catch (failure) {
        error.value = failure.message
    } finally {
        pending.value = false
    }
}
async function loadSessions() {
    dialog.value = 'sessions'
    sessionLoading.value = true
    sessionError.value = ''
    try {
        sessions.value = (await request('user/getActiveSession')).data
    } catch (failure) {
        sessionError.value = failure.message
    } finally {
        sessionLoading.value = false
    }
}
async function removeSession(session) {
    pending.value = true
    try {
        await request('user/removeActiveSession', { session_id: session.id })
        await loadSessions()
        notify('登录会话已撤销')
    } catch (failure) {
        notify(failure.message, true)
    } finally {
        pending.value = false
    }
}
function logout() {
    clearAuth()
    router.replace('/login')
}
</script>
<template>
    <div class="page-stack settings-page">
        <header class="page-header">
            <div>
                <h1>
                    <span class="desktop-label">通知偏好与个人设置</span
                    ><span class="mobile-label">个人设置与通知</span>
                </h1>
                <p>管理您的账号安全、消息提醒开关以及订阅链接重置</p>
            </div>
        </header>
        <section class="surface profile-card">
            <div class="row">
                <div class="avatar large">
                    {{ state.user.email.slice(0, 2).toUpperCase() }}
                </div>
                <div class="profile-info">
                    <h2>{{ state.user.email }}</h2>
                    <p>注册于 {{ date(state.user.created_at) }}</p>
                </div>
            </div>
            <button class="button outline" @click="open('password')">
                <span class="desktop-label">修改登录密码</span
                ><span class="mobile-label">改密</span>
            </button>
        </section>
        <section class="panel">
            <header class="panel-header"><h2>通知与提醒</h2></header>
            <label class="preference-row"
                ><span
                    ><strong>套餐到期邮件提醒</strong
                    ><small
                        >订阅即将到期时，通过注册邮箱接收续费通知</small
                    ></span
                ><input
                    type="checkbox"
                    :checked="!!state.user.remind_expire"
                    :disabled="!!saving"
                    @change="toggle('remind_expire', $event)" /></label
            ><label class="preference-row"
                ><span
                    ><strong>流量耗尽预警</strong
                    ><small>接收套餐流量用量预警，及时安排流量补充</small></span
                ><input
                    type="checkbox"
                    :checked="!!state.user.remind_traffic"
                    :disabled="!!saving"
                    @change="toggle('remind_traffic', $event)"
            /></label>
        </section>
        <section class="danger-zone">
            <div>
                <h3>重置订阅链接与安全密钥</h3>
                <p>
                    <span class="desktop-label"
                        >重置后旧订阅地址将立即失效，需在所有客户端内重新导入新链接。</span
                    ><span class="mobile-label"
                        >重置后旧订阅地址将立即失效，需在客户端重新导入。</span
                    >
                </p>
            </div>
            <button class="button danger" @click="open('reset')">
                重置订阅信息
            </button>
        </section>
        <section class="panel mobile-account-links">
            <RouterLink to="/order" class="list-row"
                ><span class="row"><Icon name="receipt_long" />账单与订单</span
                ><Icon name="chevron_right" /></RouterLink
            ><RouterLink to="/invite" class="list-row"
                ><span class="row"><Icon name="group_add" />邀请返佣</span
                ><Icon name="chevron_right"
            /></RouterLink>
        </section>
        <div class="settings-footer">
            <button class="text-link" @click="loadSessions">
                <Icon name="devices" />管理登录会话</button
            ><button class="text-link error-text" @click="logout">
                <Icon name="logout" />退出登录
            </button>
        </div>
    </div>
    <Modal
        v-if="dialog"
        :title="
            {
                password: '修改登录密码',
                reset: '确认重置订阅信息',
                sessions: '管理登录会话',
            }[dialog]
        "
        @close="!pending && (dialog = '')"
    >
        <form
            v-if="dialog === 'password'"
            class="form-stack"
            @submit.prevent="changePassword"
        >
            <label
                >当前密码<input
                    v-model="oldPassword"
                    type="password"
                    autocomplete="current-password"
                    required /></label
            ><label
                >新密码<input
                    v-model="newPassword"
                    type="password"
                    minlength="8"
                    placeholder="至少 8 位字符"
                    autocomplete="new-password"
                    required /></label
            ><label
                >确认新密码<input
                    v-model="confirmPassword"
                    type="password"
                    minlength="8"
                    autocomplete="new-password"
                    required
            /></label>
            <p v-if="error" class="form-error" role="alert">{{ error }}</p>
            <button class="button primary" :disabled="pending">
                {{ pending ? '更新中…' : '更新密码' }}
            </button>
        </form>
        <div v-if="dialog === 'reset'" class="form-stack">
            <div class="banner warning">
                <Icon name="warning" />
                <p>
                    此操作会立即更新订阅链接与安全密钥。所有使用旧链接的客户端都需要重新导入订阅。
                </p>
            </div>
            <p v-if="error" class="form-error" role="alert">{{ error }}</p>
            <div class="actions">
                <button
                    class="button outline"
                    :disabled="pending"
                    @click="dialog = ''"
                >
                    取消</button
                ><button
                    class="button danger"
                    :disabled="pending"
                    @click="resetSecurity"
                >
                    {{ pending ? '正在重置…' : '确认重置' }}
                </button>
            </div>
        </div>
        <PageState
            v-if="dialog === 'sessions'"
            :loading="sessionLoading"
            :error="sessionError"
            :empty="sessions.length === 0"
            title="暂无登录会话"
            @retry="loadSessions"
            ><div
                v-for="session in sessions"
                :key="session.id"
                class="list-row"
            >
                <div>
                    <h3>登录会话 #{{ session.id }}</h3>
                    <p>创建于 {{ date(session.created_at) }}</p>
                    <small class="muted"
                        >最近使用
                        {{
                            session.last_used_at
                                ? date(session.last_used_at)
                                : '尚未使用'
                        }}</small
                    >
                </div>
                <button
                    class="button outline small"
                    :disabled="pending"
                    @click="removeSession(session)"
                >
                    撤销
                </button>
            </div></PageState
        >
    </Modal>
</template>
