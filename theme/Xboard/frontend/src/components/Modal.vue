<script setup>
import { nextTick, onMounted, onBeforeUnmount, ref } from 'vue'
defineProps({ title: String, wide: Boolean })
const emit = defineEmits(['close'])
const dialog = ref(null)
const previous = document.activeElement
function keys(event) {
    if (event.key === 'Escape') emit('close')
    if (event.key !== 'Tab') return
    const items = [
        ...dialog.value.querySelectorAll(
            'a[href],button,input,select,textarea,[tabindex="0"]',
        ),
    ].filter((el) => !el.disabled)
    const first = items[0]
    const last = items.at(-1)
    if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last?.focus()
    }
    if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first?.focus()
    }
}
onMounted(async () => {
    document.body.style.overflow = 'hidden'
    document.addEventListener('keydown', keys)
    await nextTick()
    dialog.value.querySelector('input,textarea,button')?.focus()
})
onBeforeUnmount(() => {
    document.body.style.overflow = ''
    document.removeEventListener('keydown', keys)
    previous?.focus()
})
</script>
<template>
    <Teleport to="body">
        <div class="modal-backdrop" @click.self="emit('close')">
            <section
                ref="dialog"
                class="modal"
                :class="{ wide }"
                role="dialog"
                aria-modal="true"
                aria-labelledby="modal-title"
            >
                <header class="modal-header">
                    <h2 id="modal-title">{{ title }}</h2>
                    <button
                        class="icon-button"
                        title="关闭"
                        aria-label="关闭"
                        @click="emit('close')"
                    >
                        <Icon name="close" />
                    </button>
                </header>
                <slot />
            </section>
        </div>
    </Teleport>
</template>
