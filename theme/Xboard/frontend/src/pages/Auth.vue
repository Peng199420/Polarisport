<script setup>
import { computed, ref, watch, onMounted, onBeforeUnmount } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import Captcha from '../components/Captcha.vue'
import LanguageSelect from '../components/LanguageSelect.vue'
import { state, request, setToken, notify } from '../api'
import { locale, t } from '../i18n'

const route = useRoute()
const router = useRouter()
const mode = computed(() => route.params.mode || 'login')
const siteName = window.settings?.title || 'Xboard'
const title = computed(
    () =>
        t(
            {
                login: '登录 {site} 控制台',
                register: '创建您的 {site} 账号',
                forget: '重置登录密码',
            }[mode.value],
            { site: siteName },
        ),
)
const email = ref('')
const password = ref('')
const emailCode = ref('')
const inviteCode = ref(route.query.code || '')
const showPassword = ref(false)
const agreed = ref(false)
const pending = ref(false)
const error = ref('')
const loading = ref(true)
const configError = ref('')
const sending = ref(false)
const countdown = ref(0)
const captcha = ref(null)
let interval
const version = window.settings?.version
watch(locale, () => {
    error.value = ''
})
async function load() {
    loading.value = true
    configError.value = ''
    try {
        state.guest = (await request('guest/comm/config')).data
        if (route.query.verify) {
            const result = await request(
                `passport/auth/token2Login?verify=${encodeURIComponent(route.query.verify)}`,
            )
            setToken(result.data.auth_data)
            router.replace(safeRedirect())
        }
    } catch (failure) {
        configError.value = failure.message
    } finally {
        loading.value = false
    }
}
function safeRedirect() {
    const redirect = String(route.query.redirect || '/dashboard')
    return redirect.startsWith('/') &&
        !redirect.startsWith('//') &&
        !/^\/(login|register|forget)/.test(redirect)
        ? redirect
        : '/dashboard'
}
async function submit() {
    pending.value = true
    error.value = ''
    try {
        const captchaData = await captcha.value?.getData()
        const payload = {
            email: email.value.trim(),
            password: password.value,
            ...captchaData,
        }
        if (mode.value !== 'login') payload.email_code = emailCode.value
        if (mode.value === 'register') payload.invite_code = inviteCode.value
        const result = await request(`passport/auth/${mode.value}`, payload)
        if (mode.value === 'forget') {
            notify(t('密码已更新，请使用新密码登录'))
            router.push('/login')
        } else {
            setToken(result.data.auth_data)
            router.replace(safeRedirect())
        }
    } catch (failure) {
        error.value = failure.message
        captcha.value?.reset()
    } finally {
        pending.value = false
    }
}
async function sendCode() {
    if (!email.value || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value)) {
        error.value = t('请先填写有效的邮箱地址')
        return
    }
    sending.value = true
    error.value = ''
    try {
        const captchaData = await captcha.value?.getData()
        await request('passport/comm/sendEmailVerify', {
            email: email.value.trim(),
            ...captchaData,
        })
        notify(t('验证码已发送，请检查邮箱'))
        captcha.value?.reset()
        countdown.value = 60
        clearInterval(interval)
        interval = setInterval(() => {
            countdown.value--
            if (!countdown.value) clearInterval(interval)
        }, 1000)
    } catch (failure) {
        error.value = failure.message
        captcha.value?.reset()
    } finally {
        sending.value = false
    }
}
onMounted(load)
onBeforeUnmount(() => clearInterval(interval))
</script>
<template>
    <div class="auth-page">
        <header class="auth-top">
            <Brand /><LanguageSelect />
        </header>
        <main class="auth-panel">
            <div class="auth-intro">
                <div class="auth-symbol"><Icon name="shield_lock" /></div>
                <h1>{{ title }}</h1>
                <p class="desktop-label">
                    {{
                        t(mode === 'forget'
                            ? '通过注册邮箱验证身份，重新设置您的登录密码。'
                            : '在一个简洁控制台中管理您的订阅配额、多区域高速节点、订单账单与团队返佣。')
                    }}
                </p>
                <p class="mobile-label">{{ t('管理订阅配额、高速节点与账单') }}</p>
                <div v-if="!loading && !configError" class="auth-assurance">
                    <Icon name="check_circle" /><span>{{ t('账户服务已连接') }}</span>
                </div>
            </div>
            <section class="auth-form">
                <nav class="segmented auth-tabs" :aria-label="t('账户操作')">
                    <RouterLink
                        :to="{
                            path: '/login',
                            query: route.query.redirect
                                ? { redirect: route.query.redirect }
                                : {},
                        }"
                        :class="{ active: mode === 'login' }"
                        >{{ t('账号登录') }}</RouterLink
                    >
                    <RouterLink
                        to="/register"
                        :class="{ active: mode === 'register' }"
                        >{{ t('注册账号') }}</RouterLink
                    >
                    <RouterLink
                        to="/forget"
                        :class="{ active: mode === 'forget' }"
                        >{{ t('找回密码') }}</RouterLink
                    >
                </nav>
                <PageState
                    :loading="loading"
                    :error="configError"
                    @retry="load"
                >
                    <form class="form-stack" @submit.prevent="submit">
                        <label
                            >{{ t('邮箱地址') }}<input
                                v-model="email"
                                type="email"
                                name="email"
                                placeholder="name@example.com"
                                autocomplete="email"
                                required
                                maxlength="64"
                        /></label>
                        <label v-if="mode === 'register' || mode === 'forget'">
                            <span class="field-label">{{
                                t(mode === 'forget' ? '设置新密码' : '登录密码')
                            }}</span>
                            <div class="password-input">
                                <input
                                    v-model="password"
                                    :type="showPassword ? 'text' : 'password'"
                                    :placeholder="t('至少 8 位字符')"
                                    autocomplete="new-password"
                                    required
                                    minlength="8"
                                /><button
                                    type="button"
                                    class="icon-button"
                                    :aria-label="
                                        t(showPassword ? '隐藏密码' : '显示密码')
                                    "
                                    @click="showPassword = !showPassword"
                                >
                                    <Icon
                                        :name="
                                            showPassword
                                                ? 'visibility_off'
                                                : 'visibility'
                                        "
                                    />
                                </button>
                            </div>
                        </label>
                        <label v-else>
                            <span class="field-label"
                                >{{ t('登录密码') }}<RouterLink
                                    to="/forget"
                                    class="text-link"
                                    >{{ t('忘记密码？') }}</RouterLink
                                ></span
                            >
                            <div class="password-input">
                                <input
                                    v-model="password"
                                    :type="showPassword ? 'text' : 'password'"
                                    name="password"
                                    :placeholder="t('请输入登录密码')"
                                    autocomplete="current-password"
                                    required
                                /><button
                                    type="button"
                                    class="icon-button"
                                    :aria-label="
                                        t(showPassword ? '隐藏密码' : '显示密码')
                                    "
                                    @click="showPassword = !showPassword"
                                >
                                    <Icon
                                        :name="
                                            showPassword
                                                ? 'visibility_off'
                                                : 'visibility'
                                        "
                                    />
                                </button>
                            </div>
                        </label>
                        <Captcha ref="captcha" />
                        <label
                            v-if="
                                mode === 'forget' ||
                                (mode === 'register' &&
                                    state.guest.is_email_verify)
                            "
                            >{{ t('邮箱验证码') }}
                            <div class="input-action">
                                <input
                                    v-model="emailCode"
                                    inputmode="numeric"
                                    autocomplete="one-time-code"
                                    :placeholder="t('6 位验证码')"
                                    required
                                /><button
                                    type="button"
                                    class="button secondary"
                                    :disabled="sending || countdown > 0"
                                    @click="sendCode"
                                >
                                    {{
                                        countdown
                                            ? t('{seconds} 秒后重发', { seconds: countdown })
                                            : sending
                                              ? t('发送中…')
                                              : t('发送验证码')
                                    }}
                                </button>
                            </div></label
                        >
                        <label v-if="mode === 'register'"
                            >{{ t('邀请码') }}{{
                                state.guest.is_invite_force ? '' : t('（选填）')
                            }}<input
                                v-model="inviteCode"
                                :placeholder="t('输入邀请码')"
                                :required="!!state.guest.is_invite_force"
                        /></label>
                        <label
                            v-if="mode === 'register' && state.guest.tos_url"
                            class="checkbox-label"
                            ><input
                                v-model="agreed"
                                type="checkbox"
                                required
                            /><span
                                >{{ t('我已阅读并同意') }}
                                <a
                                    :href="state.guest.tos_url"
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    >{{ t('服务条款') }}</a
                                ></span
                            ></label
                        >
                        <p v-if="error" class="form-error" role="alert">
                            <Icon name="error" />{{ error }}
                        </p>
                        <button class="button primary full" :disabled="pending">
                            {{
                                t(pending
                                    ? '正在处理…'
                                    : mode === 'login'
                                      ? '登录控制台'
                                      : mode === 'register'
                                        ? '创建账号'
                                        : '确认重置密码')
                            }}
                        </button>
                    </form>
                </PageState>
            </section>
        </main>
        <footer class="auth-footer">
            © {{ new Date().getFullYear() }} {{ siteName }}<span v-if="version"
                >· {{ version }}</span
            >
        </footer>
    </div>
</template>
