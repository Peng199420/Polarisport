<script setup>
defineProps({ name: String })
</script>
<template>
    <span class="material-symbols-outlined icon" aria-hidden="true">{{
        name
    }}</span>
</template>
