<script setup>
import { ref, watch } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import {
    state,
    refreshAccount,
    request,
    clearAuth,
    notify,
    richText,
    date,
} from './api'

const route = useRoute()
const router = useRouter()
const loading = ref(false)
const error = ref('')
const query = ref('')
const menu = ref(false)
const notices = ref(null)
const noticeLoading = ref(false)
const noticeError = ref('')
const noticePage = ref(1)
const noticeTotal = ref(0)
const version = window.settings?.version
const siteName = window.settings?.title || 'Xboard'
const nav = [
    { path: '/dashboard', label: '控制台概览', short: '概览', icon: 'home' },
    { path: '/plan', label: '订阅与套餐', short: '套餐', icon: 'credit_card' },
    { path: '/node', label: '节点状态', short: '节点', icon: 'dns' },
    { path: '/order', label: '账单与订单', icon: 'receipt_long' },
    { path: '/invite', label: '邀请返佣', icon: 'group_add' },
    {
        path: '/ticket',
        label: '工单与文档',
        short: '工单',
        icon: 'support_agent',
    },
    {
        path: '/profile',
        label: '个人设置',
        short: '我的',
        icon: 'settings',
        mobileIcon: 'person',
    },
]
function selected(item) {
    if (item.path === '/dashboard' && route.path === '/traffic') return true
    if (item.path === '/ticket') return /^\/(ticket|knowledge)/.test(route.path)
    return route.path.startsWith(item.path)
}
async function boot() {
    if (!state.token || route.meta.public || state.ready) return
    loading.value = true
    error.value = ''
    try {
        await refreshAccount()
    } catch (failure) {
        error.value = failure.message
    } finally {
        loading.value = false
    }
}
watch(() => [route.meta.public, state.token], boot, { immediate: true })
watch(
    () => route.fullPath,
    () => {
        menu.value = false
    },
)
function search() {
    if (query.value.trim())
        router.push({
            path: '/knowledge',
            query: { keyword: query.value.trim() },
        })
}
async function showNotices(page = 1) {
    notices.value = []
    noticeLoading.value = true
    noticeError.value = ''
    try {
        const result = await request(`user/notice/fetch?current=${page}`)
        notices.value = result.data
        noticeTotal.value = result.total
        noticePage.value = page
    } catch (failure) {
        noticeError.value = failure.message
    } finally {
        noticeLoading.value = false
    }
}
function logout() {
    clearAuth()
    router.replace('/login')
}
</script>
<template>
    <RouterView v-if="route.meta.public" :key="route.path" />
    <div v-else class="portal">
        <header class="topbar">
            <Brand />
            <form class="global-search" role="search" @submit.prevent="search">
                <Icon name="search" /><input
                    v-model="query"
                    aria-label="搜索使用文档"
                    placeholder="搜索使用文档…"
                /><kbd>↵</kbd>
            </form>
            <div class="top-actions">
                <span class="locale"><Icon name="language" />简体中文</span>
                <button
                    class="icon-button"
                    title="通知公告"
                    aria-label="通知公告"
                    @click="showNotices()"
                >
                    <Icon name="notifications" />
                </button>
                <div class="account-menu">
                    <button
                        class="avatar"
                        aria-label="账户菜单"
                        :aria-expanded="menu"
                        @click="menu = !menu"
                    >
                        {{
                            (state.user?.email || 'X').slice(0, 2).toUpperCase()
                        }}
                    </button>
                    <div v-if="menu" class="dropdown">
                        <span class="menu-email">{{ state.user?.email }}</span>
                        <RouterLink to="/profile"
                            ><Icon name="manage_accounts" />个人设置</RouterLink
                        >
                        <RouterLink to="/invite"
                            ><Icon name="group_add" />邀请返佣</RouterLink
                        >
                        <RouterLink to="/order"
                            ><Icon name="receipt_long" />账单与订单</RouterLink
                        >
                        <button @click="logout">
                            <Icon name="logout" />退出登录
                        </button>
                    </div>
                </div>
            </div>
        </header>
        <div class="app-layout">
            <aside class="sidebar">
                <nav aria-label="主导航">
                    <RouterLink
                        v-for="item in nav"
                        :key="item.path"
                        :to="item.path"
                        class="nav-link"
                        :aria-label="item.label"
                        :title="item.label"
                        :class="{ active: selected(item) }"
                        :aria-current="selected(item) ? 'page' : undefined"
                        ><Icon :name="item.icon" /><span>{{
                            item.label
                        }}</span></RouterLink
                    >
                </nav>
                <div class="sidebar-footer">
                    <span
                        class="connection-dot"
                        :class="{ disconnected: !!error }"
                    ></span
                    >{{ error ? '连接服务异常' : '账户服务已连接'
                    }}<small>{{ siteName }} · {{ version || '本地开发' }}</small>
                </div>
            </aside>
            <main id="main-content" class="workspace">
                <div class="workspace-inner">
                    <PageState :loading="loading" :error="error" @retry="boot">
                        <RouterView v-if="state.ready" :key="route.path" />
                    </PageState>
                </div>
            </main>
        </div>
        <nav class="bottom-nav" aria-label="移动端主导航">
            <RouterLink
                v-for="item in nav.filter((item) => item.short)"
                :key="item.path"
                :to="item.path"
                :class="{ active: selected(item) }"
                :aria-current="selected(item) ? 'page' : undefined"
                ><span><Icon :name="item.mobileIcon || item.icon" /></span
                ><small>{{ item.short }}</small></RouterLink
            >
        </nav>
    </div>
    <div
        v-if="state.toast"
        class="toast"
        :class="{ 'toast-error': state.toastError }"
        role="status"
    >
        <Icon :name="state.toastError ? 'error' : 'check_circle'" />{{
            state.toast
        }}
    </div>
    <Modal
        v-if="notices !== null"
        title="通知公告"
        wide
        @close="notices = null"
    >
        <PageState
            :loading="noticeLoading"
            :error="noticeError"
            :empty="notices.length === 0"
            title="暂无通知"
            description="站点公告会显示在这里"
            icon="notifications_none"
            @retry="showNotices(noticePage)"
        >
            <article v-for="notice in notices" :key="notice.id" class="notice">
                <h3>{{ notice.title }}</h3>
                <small>{{ date(notice.created_at) }}</small>
                <div class="rich-text" v-html="richText(notice.content)"></div>
            </article>
            <div v-if="noticeTotal > 5" class="pagination">
                <button
                    class="button outline"
                    :disabled="noticePage === 1"
                    @click="showNotices(noticePage - 1)"
                >
                    上一页</button
                ><span>{{ noticePage }} / {{ Math.ceil(noticeTotal / 5) }}</span
                ><button
                    class="button outline"
                    :disabled="noticePage * 5 >= noticeTotal"
                    @click="showNotices(noticePage + 1)"
                >
                    下一页
                </button>
            </div>
        </PageState>
    </Modal>
</template>
