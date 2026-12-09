<script setup>
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
    state,
    request,
    usePage,
    money,
    date,
    copy,
    richText,
    refreshAccount,
    notify,
} from '../api'

const route = useRoute()
const router = useRouter()
const invite = ref({ codes: [], stat: [0, 0, 0, 0, 0] })
const tickets = ref([])
const articles = ref({})
const keyword = ref(String(route.query.keyword || ''))
const searchOpen = ref(Boolean(route.query.keyword))
const category = ref('')
const dialog = ref('')
const ticket = ref(null)
const article = ref(null)
const pending = ref(false)
const actionError = ref('')
const subject = ref('')
const message = ref('')
const level = ref('1')
const transferAmount = ref('')
const withdrawMethod = ref(state.config.withdraw_methods?.[0] || '')
const withdrawAccount = ref('')
const details = ref([])
const detailPage = ref(1)
const detailTotal = ref(0)
const detailLoading = ref(false)
const detailError = ref('')
const title = computed(() =>
    route.path.startsWith('/invite')
        ? '邀请返佣与账户佣金'
        : route.path.startsWith('/knowledge')
          ? '使用文档与知识库'
          : '邀请返佣、工单与使用文档',
)
const inviteLink = computed(() =>
    invite.value.codes[0]
        ? `${location.origin}/#/register?code=${invite.value.codes[0].code}`
        : '',
)
const visibleArticles = computed(() =>
    Object.entries(articles.value)
        .filter(([name]) => !category.value || name === category.value)
        .map(([name, list]) => [
            name,
            list.filter((item) =>
                `${item.title} ${item.body || ''}`
                    .toLowerCase()
                    .includes(keyword.value.toLowerCase()),
            ),
        ])
        .filter(([, list]) => list.length),
)
const { loading, error, reload } = usePage(async () => {
    const results = await Promise.all([
        request('user/invite/fetch'),
        request('user/ticket/fetch'),
        request('user/knowledge/fetch?language=zh-CN'),
    ])
    invite.value = results[0].data
    tickets.value = results[1].data
    articles.value = results[2].data
    if (route.params.id) {
        if (route.path.startsWith('/ticket')) {
            ticket.value = (
                await request(`user/ticket/fetch?id=${route.params.id}`)
            ).data
            dialog.value = 'ticket'
        } else {
            article.value = (
                await request(`user/knowledge/fetch?id=${route.params.id}`)
            ).data
            dialog.value = 'article'
        }
    }
})
function open(name) {
    actionError.value = ''
    message.value = ''
    dialog.value = name
}
function close() {
    if (pending.value) return
    dialog.value = ''
    if (route.params.id)
        router.push(route.path.startsWith('/ticket') ? '/ticket' : '/knowledge')
}
function openTransfer() {
    transferAmount.value = (invite.value.stat[4] / 100).toFixed(2)
    open('transfer')
}
async function action(work) {
    pending.value = true
    actionError.value = ''
    try {
        await work()
    } catch (failure) {
        actionError.value = failure.message
    } finally {
        pending.value = false
    }
}
function generateInvite() {
    action(async () => {
        await request('user/invite/save', undefined, 'GET')
        invite.value = (await request('user/invite/fetch')).data
        notify('邀请链接已生成')
    })
}
function createTicket() {
    action(async () => {
        await request('user/ticket/save', {
            subject: subject.value,
            message: message.value,
            level: Number(level.value),
        })
        tickets.value = (await request('user/ticket/fetch')).data
        subject.value = ''
        message.value = ''
        dialog.value = ''
        notify('工单已提交')
    })
}
function reply() {
    action(async () => {
        await request('user/ticket/reply', {
            id: ticket.value.id,
            message: message.value,
        })
        ticket.value = (
            await request(`user/ticket/fetch?id=${ticket.value.id}`)
        ).data
        message.value = ''
        notify('回复已发送')
    })
}
function closeTicket() {
    action(async () => {
        await request('user/ticket/close', { id: ticket.value.id })
        ticket.value = (
            await request(`user/ticket/fetch?id=${ticket.value.id}`)
        ).data
        tickets.value = (await request('user/ticket/fetch')).data
        notify('工单已关闭')
    })
}
function transfer() {
    action(async () => {
        await request('user/transfer', {
            transfer_amount: Math.round(Number(transferAmount.value) * 100),
        })
        await refreshAccount()
        invite.value = (await request('user/invite/fetch')).data
        dialog.value = ''
        notify('佣金已划转至账户余额')
    })
}
function withdraw() {
    action(async () => {
        await request('user/ticket/withdraw', {
            withdraw_method: withdrawMethod.value,
            withdraw_account: withdrawAccount.value,
        })
        tickets.value = (await request('user/ticket/fetch')).data
        dialog.value = ''
        notify('提现申请已提交，请在工单中查看进度')
    })
}
async function loadDetails(page = 1) {
    dialog.value = 'commission'
    detailLoading.value = true
    detailError.value = ''
    try {
        const result = await request(
            `user/invite/details?current=${page}&page_size=10`,
        )
        details.value = result.data
        detailTotal.value = result.total
        detailPage.value = page
    } catch (failure) {
        detailError.value = failure.message
    } finally {
        detailLoading.value = false
    }
}
</script>
<template>
    <div class="page-stack support-page">
        <header class="page-header">
            <div>
                <h1>
                    <span class="desktop-label">{{ title }}</span>
                    <span class="mobile-label">{{ route.path.startsWith('/knowledge') ? '使用文档与知识库' : '邀请返佣与支持' }}</span>
                </h1>
                <p>管理推广佣金划转、提交技术支持工单或查阅客户端接入指南</p>
            </div>
        </header>
        <PageState :loading="loading" :error="error" @retry="reload">
            <section class="surface invite-card">
                <div>
                    <p>
                        <span class="desktop-label">可划转佣金余额（返佣比例 {{ invite.stat[3] }}%）</span>
                        <span class="mobile-label">可划转佣金（{{ invite.stat[3] }}%）</span>
                    </p>
                    <strong class="display">{{ money(invite.stat[4]) }}</strong>
                    <p class="invite-count">
                        <span class="desktop-label">已成功邀请 {{ invite.stat[0] }} 位用户</span>
                        <span class="mobile-label">已邀 {{ invite.stat[0] }} 人</span>
                    </p>
                    <button class="text-link small-link desktop-label" @click="loadDetails()">
                        查看佣金明细<Icon name="chevron_right" />
                    </button>
                </div>
                <div class="invite-actions">
                    <label
                        >专属邀请链接<input
                            v-if="inviteLink"
                            :value="inviteLink"
                            readonly
                            aria-label="专属邀请链接"
                            class="mono"
                        /><span v-else class="muted"
                            >生成邀请链接，分享给您的好友。</span
                        ></label
                    >
                    <div class="actions">
                        <button
                            class="button primary"
                            :disabled="pending"
                            @click="
                                inviteLink
                                    ? copy(inviteLink, '邀请链接已复制')
                                    : generateInvite()
                            "
                        >
                            {{
                                inviteLink ? '复制链接' : '生成邀请链接'
                            }}</button><button
                            class="button secondary"
                            :disabled="!invite.stat[4]"
                            @click="openTransfer"
                        >
                            划转至余额</button
                        ><button
                            v-if="!state.config.withdraw_close"
                            class="button outline desktop-label"
                            :disabled="!invite.stat[4]"
                            @click="open('withdraw')"
                        >
                            申请提现
                        </button>
                    </div>
                    <p
                        v-if="actionError && !dialog"
                        class="form-error"
                        role="alert"
                    >
                        {{ actionError }}
                    </p>
                </div>
                <details class="mobile-invite-details">
                    <summary>邀请链接与更多操作</summary>
                    <input v-if="inviteLink" :value="inviteLink" readonly aria-label="邀请链接" class="mono" />
                    <div class="actions">
                        <button class="text-link" @click="loadDetails()">佣金明细</button>
                        <button v-if="!state.config.withdraw_close" class="text-link" :disabled="!invite.stat[4]" @click="open('withdraw')">申请提现</button>
                    </div>
                </details>
            </section>
            <div class="support-grid">
                <section class="panel">
                    <header class="panel-header">
                        <h2>我的服务工单</h2>
                        <button
                            class="button primary small"
                            @click="open('new-ticket')"
                        >
                            <Icon name="add" />新建工单
                        </button>
                    </header>
                    <PageState
                        :empty="tickets.length === 0"
                        title="暂无服务工单"
                        description="遇到使用问题时，您可以提交工单联系技术支持。"
                        icon="support_agent"
                        ><RouterLink
                            v-for="item in tickets"
                            :key="item.id"
                            :to="`/ticket/${item.id}`"
                            class="list-row"
                            ><div>
                                <h3>{{ item.subject }}</h3>
                                <p>
                                    工单 #{{ item.id }} · 更新于
                                    {{ date(item.updated_at) }}
                                </p>
                            </div>
                            <span
                                class="badge"
                                :class="item.status ? 'neutral' : 'info'"
                                >{{
                                    item.status
                                        ? '已关闭'
                                        : item.reply_status
                                          ? '等待您的回复'
                                          : '处理中'
                                }}</span
                            ></RouterLink
                        ></PageState
                    >
                </section>
                <section class="panel">
                    <header class="panel-header">
                        <h2>使用文档与知识库</h2>
                        <button class="icon-button mobile-label" title="搜索文档" aria-label="展开文档搜索" :aria-expanded="searchOpen" @click="searchOpen = !searchOpen"><Icon name="search" /></button>
                    </header>
                    <div class="knowledge-search" :class="{ 'search-open': searchOpen }">
                        <div class="search-field">
                            <Icon name="search" /><input
                                v-model="keyword"
                                aria-label="搜索文档"
                                placeholder="搜索使用文档"
                            />
                        </div>
                        <select
                            v-if="Object.keys(articles).length > 1"
                            v-model="category"
                            aria-label="文档分类"
                        >
                            <option value="">全部分类</option>
                            <option
                                v-for="name in Object.keys(articles)"
                                :key="name"
                            >
                                {{ name }}
                            </option>
                        </select>
                    </div>
                    <PageState
                        :empty="visibleArticles.length === 0"
                        :title="keyword ? '未找到相关文档' : '暂无使用文档'"
                        :description="
                            keyword
                                ? '请尝试其他关键词，或新建工单获取帮助。'
                                : '站点发布的客户端配置指南会显示在这里。'
                        "
                        icon="menu_book"
                        ><div
                            v-for="[name, list] in visibleArticles"
                            :key="name"
                        >
                            <h3 class="category-title">{{ name }}</h3>
                            <RouterLink
                                v-for="item in list"
                                :key="item.id"
                                :to="`/knowledge/${item.id}`"
                                class="list-row"
                                ><span>{{ item.title }}</span
                                ><Icon name="chevron_right"
                            /></RouterLink></div
                    ></PageState>
                </section>
            </div>
        </PageState>
    </div>
    <Modal
        v-if="dialog"
        :title="
            {
                'new-ticket': '新建服务工单',
                ticket: ticket?.subject,
                article: article?.title,
                transfer: '划转佣金至余额',
                withdraw: '申请佣金提现',
                commission: '佣金明细',
            }[dialog]
        "
        :wide="['ticket', 'article', 'commission'].includes(dialog)"
        @close="close"
    >
        <form
            v-if="dialog === 'new-ticket'"
            class="form-stack"
            @submit.prevent="createTicket"
        >
            <label
                >工单主题<input
                    v-model="subject"
                    placeholder="简要描述您遇到的问题"
                    required
                    maxlength="255" /></label
            ><label
                >优先级<select v-model="level">
                    <option value="0">低</option>
                    <option value="1">中</option>
                    <option value="2">高</option>
                </select></label
            ><label
                >问题详情<textarea
                    v-model="message"
                    placeholder="请提供设备、客户端版本、问题现象等信息"
                    required
                    rows="5"
                ></textarea>
            </label>
            <p v-if="actionError" class="form-error" role="alert">
                {{ actionError }}
            </p>
            <button class="button primary" :disabled="pending">
                {{ pending ? '正在提交…' : '提交工单' }}
            </button>
        </form>
        <div v-if="dialog === 'ticket' && ticket" class="form-stack">
            <div class="row between">
                <small
                    >工单 #{{ ticket.id }} ·
                    {{ date(ticket.created_at) }}</small
                ><span
                    class="badge"
                    :class="ticket.status ? 'neutral' : 'info'"
                    >{{ ticket.status ? '已关闭' : '处理中' }}</span
                >
            </div>
            <div class="messages">
                <div
                    v-for="item in ticket.message"
                    :key="item.id"
                    class="message"
                    :class="{ mine: item.is_me }"
                >
                    <div class="row between">
                        <strong>{{
                            item.is_me ? '您' : '技术支持'
                        }}</strong><small>{{ date(item.created_at) }}</small>
                    </div>
                    <p>{{ item.message }}</p>
                </div>
            </div>
            <form
                v-if="!ticket.status"
                class="form-stack"
                @submit.prevent="reply"
            >
                <label
                    >回复工单<textarea
                        v-model="message"
                        placeholder="输入您的回复…"
                        required
                        rows="3"
                    ></textarea>
                </label>
                <div class="actions">
                    <button class="button primary" :disabled="pending">
                        {{ pending ? '发送中…' : '发送回复' }}</button><button
                        type="button"
                        class="button outline"
                        :disabled="pending"
                        @click="closeTicket"
                    >
                        关闭工单
                    </button>
                </div>
            </form>
            <p v-if="actionError" class="form-error" role="alert">
                {{ actionError }}
            </p>
        </div>
        <article
            v-if="dialog === 'article' && article"
            class="rich-text knowledge-article"
            v-html="richText(article.body)"
        ></article>
        <form
            v-if="dialog === 'transfer'"
            class="form-stack"
            @submit.prevent="transfer"
        >
            <p>可划转佣金 {{ money(invite.stat[4]) }}</p>
            <label
                >划转金额<input
                    v-model="transferAmount"
                    type="number"
                    min="0.01"
                    :max="invite.stat[4] / 100"
                    step="0.01"
                    required
            /></label>
            <p class="muted">划转后可用于购买或续费套餐。</p>
            <p v-if="actionError" class="form-error" role="alert">
                {{ actionError }}
            </p>
            <button class="button primary" :disabled="pending">
                {{ pending ? '划转中…' : '确认划转' }}
            </button>
        </form>
        <form
            v-if="dialog === 'withdraw'"
            class="form-stack"
            @submit.prevent="withdraw"
        >
            <label
                >提现方式<select v-model="withdrawMethod" required>
                    <option
                        v-for="option in state.config.withdraw_methods"
                        :key="option"
                        :value="option"
                    >
                        {{ option }}
                    </option>
                </select></label
            ><label
                >收款账号<input
                    v-model="withdrawAccount"
                    required
                    placeholder="输入对应方式的收款账号"
            /></label>
            <p class="muted">申请提交后，您可以在服务工单中查看处理进度。</p>
            <p v-if="actionError" class="form-error" role="alert">
                {{ actionError }}
            </p>
            <button class="button primary" :disabled="pending">
                {{ pending ? '提交中…' : '提交提现申请' }}
            </button>
        </form>
        <PageState
            v-if="dialog === 'commission'"
            :loading="detailLoading"
            :error="detailError"
            :empty="details.length === 0"
            title="暂无佣金明细"
            description="好友购买套餐产生的返佣会显示在这里。"
            icon="account_balance_wallet"
            @retry="loadDetails(detailPage)"
            ><div v-for="item in details" :key="item.id" class="list-row">
                <span>{{ date(item.created_at) }}</span><strong class="green">{{
                    money(item.get_amount)
                }}</strong>
            </div>
            <div v-if="detailTotal > 10" class="pagination">
                <button
                    class="button outline"
                    :disabled="detailPage === 1"
                    @click="loadDetails(detailPage - 1)"
                >
                    上一页</button
                ><span>{{ detailPage }}</span
                ><button
                    class="button outline"
                    :disabled="detailPage * 10 >= detailTotal"
                    @click="loadDetails(detailPage + 1)"
                >
                    下一页
                </button>
            </div></PageState
        >
    </Modal>
</template>
