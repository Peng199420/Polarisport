<script setup>
import { t } from '../i18n'

const siteName = window.settings?.title || 'Xboard'
const logo = window.settings?.logo
</script>

<template>
    <RouterLink
        to="/dashboard"
        class="brand"
        :aria-label="t('{site} 首页', { site: siteName })"
    >
        <img v-if="logo" :src="logo" alt="" />
        <svg
            v-else
            width="28"
            height="28"
            viewBox="0 0 28 28"
            fill="none"
            aria-hidden="true"
        >
            <rect width="28" height="28" rx="8" fill="#0B57D0" />
            <path
                d="M8.5 8.5L19.5 19.5M19.5 8.5L8.5 19.5"
                stroke="white"
                stroke-width="2.2"
                stroke-linecap="round"
            />
            <circle cx="19.5" cy="8.5" r="2" fill="#C2E7FF" />
        </svg>
        <span>{{ siteName }}</span>
    </RouterLink>
</template>
