<script setup>
import { t } from '../i18n'

defineProps({
    loading: Boolean,
    error: String,
    empty: Boolean,
    title: String,
    description: String,
    icon: { type: String, default: 'inbox' },
})
defineEmits(['retry'])
</script>
<template>
    <div v-if="loading" class="page-state" role="status">
        <span class="spinner"></span>
        <p>{{ t('正在加载…') }}</p>
    </div>
    <div v-else-if="error" class="page-state error-state" role="alert">
        <Icon name="cloud_off" />
        <h2>{{ t('暂时无法加载') }}</h2>
        <p>{{ error }}</p>
        <button class="button secondary" @click="$emit('retry')">
            <Icon name="refresh" />{{ t('重新加载') }}
        </button>
    </div>
    <div v-else-if="empty" class="page-state">
        <div class="state-icon"><Icon :name="icon" /></div>
        <h2>{{ title }}</h2>
        <p v-if="description">{{ description }}</p>
        <slot name="action" />
    </div>
    <slot v-else />
</template>
