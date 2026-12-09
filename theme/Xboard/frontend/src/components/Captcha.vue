<script setup>
import { onMounted, onBeforeUnmount, ref } from 'vue'
import { state } from '../api'
import { t } from '../i18n'

const container = ref(null)
const error = ref('')
let widget
let provider
let version
async function loadScript(src) {
    await new Promise((resolve, reject) => {
        const script = document.createElement('script')
        script.src = src
        script.async = true
        script.onload = resolve
        script.onerror = () =>
            reject(new Error(t('人机验证加载失败，请刷新后重试')))
        document.head.append(script)
    })
}
async function initialize() {
    error.value = ''
    const config = state.guest
    if (!config.is_captcha) return
    try {
        if (config.captcha_type === 'turnstile') {
            if (!window.turnstile)
                await loadScript(
                    'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit',
                )
            provider = window.turnstile
            widget = provider.render(container.value, {
                sitekey: config.turnstile_site_key,
                theme: 'light',
            })
        } else {
            version = config.captcha_type === 'recaptcha-v3' ? 3 : 2
            if (!window.grecaptcha)
                await loadScript(
                    `https://www.google.com/recaptcha/api.js?render=${version === 3 ? config.recaptcha_v3_site_key : 'explicit'}`,
                )
            provider = window.grecaptcha
            await new Promise((resolve) => provider.ready(resolve))
            if (version === 2)
                widget = provider.render(container.value, {
                    sitekey: config.recaptcha_site_key,
                })
        }
    } catch (failure) {
        error.value = failure.message
    }
}
async function getData() {
    if (!state.guest.is_captcha) return {}
    if (error.value || !provider)
        throw new Error(error.value || t('人机验证尚未就绪'))
    if (version === 3)
        return {
            recaptcha_v3_token: await provider.execute(
                state.guest.recaptcha_v3_site_key,
                { action: 'submit' },
            ),
        }
    const response = provider.getResponse(widget)
    if (!response) throw new Error(t('请先完成人机验证'))
    return {
        [state.guest.captcha_type === 'turnstile'
            ? 'turnstile_token'
            : 'recaptcha_data']: response,
    }
}
function reset() {
    if (provider && version !== 3) provider.reset(widget)
}
onMounted(initialize)
onBeforeUnmount(() => {
    if (state.guest.captcha_type === 'turnstile' && provider)
        provider.remove(widget)
})
defineExpose({ getData, reset })
</script>
<template>
    <div v-if="state.guest.is_captcha" ref="container" class="captcha">
        <p v-if="error" class="form-error">{{ error }}</p>
    </div>
</template>
