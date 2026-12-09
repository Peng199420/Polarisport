import { ref, watch } from 'vue'

const storageKey = 'xboard-locale'
export const languages = [
    { value: 'zh-CN', label: '简体中文' },
    { value: 'en-US', label: 'English' },
]

const english = {
    语言: 'Language',
    '{site} 首页': '{site} home',
    '登录 {site} 控制台': 'Sign in to {site}',
    '创建您的 {site} 账号': 'Create your {site} account',
    重置登录密码: 'Reset your password',
    '通过注册邮箱验证身份，重新设置您的登录密码。':
        'Verify your email address to reset your password.',
    '在一个简洁控制台中管理您的订阅配额、多区域高速节点、订单账单与团队返佣。':
        'Manage your subscription, global nodes, billing and referral rewards in one place.',
    '管理订阅配额、高速节点与账单':
        'Manage your subscription, nodes and billing',
    账户服务已连接: 'Account service connected',
    账户操作: 'Account access',
    账号登录: 'Sign in',
    注册账号: 'Sign up',
    找回密码: 'Reset password',
    邮箱地址: 'Email address',
    登录密码: 'Password',
    设置新密码: 'New password',
    '至少 8 位字符': 'At least 8 characters',
    请输入登录密码: 'Enter your password',
    显示密码: 'Show password',
    隐藏密码: 'Hide password',
    '忘记密码？': 'Forgot password?',
    邮箱验证码: 'Email verification code',
    '6 位验证码': '6-digit code',
    '{seconds} 秒后重发': 'Resend in {seconds}s',
    '发送中…': 'Sending…',
    发送验证码: 'Send code',
    邀请码: 'Invitation code',
    '（选填）': ' (optional)',
    输入邀请码: 'Enter an invitation code',
    我已阅读并同意: 'I have read and agree to the',
    服务条款: 'Terms of Service',
    '正在处理…': 'Please wait…',
    登录控制台: 'Sign in',
    创建账号: 'Create account',
    确认重置密码: 'Reset password',
    '密码已更新，请使用新密码登录':
        'Your password has been updated. Sign in with your new password.',
    请先填写有效的邮箱地址: 'Enter a valid email address first',
    '验证码已发送，请检查邮箱': 'Verification code sent. Check your inbox.',
    '正在加载…': 'Loading…',
    暂时无法加载: 'Unable to load',
    重新加载: 'Try again',
    '服务返回异常（HTTP {status}），请稍后重试':
        'The service returned an unexpected response (HTTP {status}). Try again later.',
    '请求失败，请重试': 'The request failed. Try again.',
    '请求超时，请检查连接后重试':
        'The request timed out. Check your connection and try again.',
    '无法连接服务，请检查网络后重试':
        'Unable to connect. Check your network and try again.',
    '人机验证加载失败，请刷新后重试':
        'Unable to load verification. Refresh the page and try again.',
    人机验证尚未就绪: 'Verification is not ready yet',
    请先完成人机验证: 'Complete verification first',
}

function savedLocale() {
    try {
        const value = localStorage.getItem(storageKey)
        return languages.some((language) => language.value === value)
            ? value
            : 'zh-CN'
    } catch {
        return 'zh-CN'
    }
}

export const locale = ref(savedLocale())

watch(
    locale,
    (value) => {
        document.documentElement.lang = value
        try {
            localStorage.setItem(storageKey, value)
        } catch {
            // The current selection still works when browser storage is unavailable.
        }
    },
    { immediate: true },
)

export function t(message, parameters = {}) {
    const translated = locale.value === 'en-US' ? english[message] || message : message
    return translated.replace(
        /\{(\w+)\}/g,
        (placeholder, key) => parameters[key] ?? placeholder,
    )
}
