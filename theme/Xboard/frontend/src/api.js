import { reactive, ref, onMounted } from 'vue'
import DOMPurify from 'dompurify'
import { marked } from 'marked'
import { locale, t } from './i18n'

const storageKey = 'xboard-auth'

function savedToken() {
    const current = localStorage.getItem(storageKey)
    if (current) return current
    try {
        const legacy = JSON.parse(
            localStorage.getItem('VUE_NAIVE_ACCESS_TOKEN'),
        )
        if (legacy?.expire && legacy.expire < Date.now()) return ''
        return typeof legacy?.value === 'string' ? legacy.value : ''
    } catch {
        return ''
    }
}

export const state = reactive({
    token: savedToken(),
    user: null,
    subscription: null,
    config: {},
    guest: {},
    ready: false,
    toast: '',
    toastError: false,
})

let toastTimer
export function notify(message, error = false) {
    state.toast = message
    state.toastError = error
    clearTimeout(toastTimer)
    toastTimer = setTimeout(() => {
        state.toast = ''
    }, 4500)
}

export function setToken(token) {
    state.ready = false
    state.user = null
    state.subscription = null
    state.token = token
    localStorage.setItem(storageKey, token)
}

export function clearAuth() {
    state.token = ''
    state.user = null
    state.subscription = null
    state.ready = false
    localStorage.removeItem(storageKey)
    localStorage.removeItem('VUE_NAIVE_ACCESS_TOKEN')
}

export async function request(path, data, method = data ? 'POST' : 'GET') {
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 20000)
    try {
        const response = await fetch(`/api/v1/${path}`, {
            method,
            headers: {
                Accept: 'application/json',
                'Content-Type': 'application/json',
                'Content-Language': locale.value,
                ...(state.token ? { Authorization: state.token } : {}),
            },
            ...(data ? { body: JSON.stringify(data) } : {}),
            signal: controller.signal,
        })
        let result
        try {
            result = await response.json()
        } catch {
            throw new Error(
                t('服务返回异常（HTTP {status}），请稍后重试', { status: response.status }),
            )
        }
        if (
            !response.ok ||
            result.status === 'fail' ||
            result.status === 'error'
        ) {
            if (
                [401, 403].includes(response.status) &&
                path.startsWith('user/')
            ) {
                clearAuth()
                window.location.hash = '/login'
            }
            throw new Error(
                Object.values(result.errors || {}).flat()[0] ||
                    result.message ||
                    t('请求失败，请重试'),
            )
        }
        return result
    } catch (error) {
        if (error.name === 'AbortError')
            throw new Error(t('请求超时，请检查连接后重试'))
        if (error instanceof TypeError)
            throw new Error(t('无法连接服务，请检查网络后重试'))
        throw error
    } finally {
        clearTimeout(timeout)
    }
}

export async function refreshAccount() {
    const token = state.token
    const [user, subscription, config] = await Promise.all([
        request('user/info'),
        request('user/getSubscribe'),
        request('user/comm/config'),
    ])
    if (state.token !== token) return
    state.user = user.data
    state.subscription = subscription.data
    state.config = config.data
    state.ready = true
}

export function usePage(loader) {
    const loading = ref(true)
    const error = ref('')
    async function reload() {
        loading.value = true
        error.value = ''
        try {
            await loader()
        } catch (failure) {
            error.value = failure.message
        } finally {
            loading.value = false
        }
    }
    onMounted(reload)
    return { loading, error, reload }
}

export async function copy(text, message = '已复制') {
    try {
        await navigator.clipboard.writeText(text)
        notify(message)
    } catch {
        notify('复制失败，请手动选择并复制链接', true)
    }
}

export const money = (value = 0) =>
    `${state.config.currency_symbol || '¥'} ${((Number(value) || 0) / 100).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
export function date(value) {
    if (!value) return '长期有效'
    const numeric = typeof value === 'number' || /^\d+$/.test(value)
    const timestamp = numeric ? Number(value) : value
    const parsed = new Date(
        numeric && timestamp < 1e12 ? timestamp * 1000 : timestamp,
    )
    if (Number.isNaN(parsed.getTime())) return '—'
    return parsed.toLocaleDateString('zh-CN').replaceAll('/', '-')
}
export function traffic(value = 0) {
    const bytes = Math.max(0, Number(value) || 0)
    if (bytes >= 1024 ** 4) return `${(bytes / 1024 ** 4).toFixed(2)} TB`
    return `${(bytes / 1024 ** 3).toFixed(2)} GB`
}
export const richText = (value = '') =>
    DOMPurify.sanitize(marked.parse(String(value)), {
        ADD_ATTR: ['target'],
        FORBID_TAGS: ['form', 'input', 'style'],
    })
export const periods = {
    month_price: '月付',
    quarter_price: '季付',
    half_year_price: '半年付',
    year_price: '年付',
    two_year_price: '两年付',
    three_year_price: '三年付',
    onetime_price: '一次性',
    reset_price: '重置流量',
}
export const orderStatus = (status) =>
    ['待支付', '开通中', '已取消', '已完成', '已折抵'][status] || '未知状态'
export const orderTone = (status) =>
    status === 3 ? 'success' : status === 0 ? 'warning' : 'neutral'
