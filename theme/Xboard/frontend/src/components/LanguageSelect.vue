<script setup>
import { languages, locale, t } from '../i18n'
</script>

<template>
    <label class="locale locale-select">
        <select v-model="locale" :aria-label="t('语言')">
            <option
                v-for="language in languages"
                :key="language.value"
                :value="language.value"
                :lang="language.value"
            >
                {{ language.label }}
            </option>
        </select>
    </label>
</template>
