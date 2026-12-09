<script setup>
import { ref, computed } from 'vue'
import QRCode from 'qrcode'
import { state, request, usePage, money, date, traffic, copy } from '../api'

const nodes = ref([])
const qr = ref('')
const showQr = ref(false)
const { loading, error, reload } = usePage(async () => {
    nodes.value = (await request('user/server/fetch')).data
})
const subscription = computed(() => state.subscription || {})
const used = computed(
    () => Number(subscription.value.u || 0) + Number(subscription.value.d || 0),
)
const percent = computed(() =>
    subscription.value.transfer_enable
        ? Math.min(100, (used.value / subscription.value.transfer_enable) * 100)
        : 0,
)
const active = computed(
    () =>
        subscription.value.plan_id &&
        (!subscription.value.expired_at ||
            subscription.value.expired_at * 1000 > Date.now()),
)
const days = computed(() =>
    subscription.value.expired_at
        ? Math.max(
              0,
              Math.ceil(
                  (subscription.value.expired_at * 1000 - Date.now()) /
                      86400000,
              ),
          )
        : null,
)
async function openQr() {
    showQr.value = true
    qr.value = await QRCode.toDataURL(subscription.value.subscribe_url, {
        width: 256,
        margin: 2,
        color: { dark: '#041E49', light: '#FFFFFF' },
    })
}
</script>
<template>
    <div class="page-stack dashboard-page">
        <header class="page-header">
            <div>
                <h1>订阅与网络概览</h1>
                <p>管理您的当前套餐配额、订阅链接与常用接入节点</p>
            </div>
            <div class="actions">
                <button
                    v-if="active"
                    class="button secondary"
                    @click="copy(subscription.subscribe_url, '订阅链接已复制')"
                >
                    复制订阅链接</button
                ><RouterLink to="/plan" class="button primary">{{
                    active ? '立即续费' : '选购套餐'
                }}</RouterLink>
            </div>
        </header>
        <div v-if="active && days !== null && days <= 7" class="banner warning">
            <Icon name="schedule" />
            <div>
                <strong>您的订阅将在 {{ days }} 天后到期</strong>
                <p>
                    有效期至
                    {{ date(subscription.expired_at) }}，请及时续费以保持连接。
                </p>
            </div>
            <RouterLink to="/plan" class="button outline">立即续费</RouterLink>
        </div>
        <div v-if="active" class="overview-grid">
            <article class="surface subscription-card">
                <div class="subscription-top">
                    <div class="row">
                        <span class="square-icon"
                            ><Icon name="verified_user"
                        /></span>
                        <div>
                            <h2>{{ subscription.plan?.name || '当前订阅' }}</h2>
                            <p>
                                {{ date(subscription.expired_at)
                                }}{{
                                    days !== null ? `（剩余 ${days} 天）` : ''
                                }}
                            </p>
                        </div>
                    </div>
                    <span class="badge success"
                        ><span class="dot"></span>生效中</span
                    >
                </div>
                <div class="traffic-block">
                    <div class="traffic-label">
                        <div>
                            <strong>{{
                                traffic(used).split(' ')[0]
                            }}</strong><span
                                >/
                                {{ traffic(subscription.transfer_enable) }}
                                本周期已用</span
                            >
                        </div>
                        <span class="mono blue">{{ percent.toFixed(1) }}%</span>
                    </div>
                    <div
                        class="progress"
                        role="progressbar"
                        :aria-valuenow="Math.round(percent)"
                        aria-valuemin="0"
                        aria-valuemax="100"
                        aria-label="流量使用比例"
                    >
                        <span :style="{ width: `${percent}%` }"></span>
                    </div>
                </div>
                <div class="mobile-sub-actions">
                    <button
                        class="button secondary"
                        @click="
                            copy(subscription.subscribe_url, '订阅链接已复制')
                        "
                    >
                        复制订阅</button
                    ><RouterLink to="/plan" class="button primary"
                        >立即续费</RouterLink
                    >
                </div>
                <div class="mobile-sub-tools">
                    <button class="text-link" @click="openQr">
                        <Icon name="qr_code_2" />扫码导入</button
                    ><RouterLink to="/knowledge" class="text-link"
                        ><Icon name="download" />客户端下载</RouterLink
                    >
                </div>
            </article>
            <article class="surface balance-card">
                <div class="row between">
                    <h3>账户余额与设备</h3>
                    <small>{{
                        subscription.device_limit
                            ? `最多 ${subscription.device_limit} 台设备`
                            : '不限设备数量'
                    }}</small>
                </div>
                <strong class="display">{{ money(state.user.balance) }}</strong>
                <div class="actions">
                    <button class="button outline" @click="openQr">
                        扫码导入</button
                    ><RouterLink to="/knowledge" class="button outline"
                        >客户端下载</RouterLink
                    >
                </div>
            </article>
        </div>
        <template v-else>
            <section class="empty-subscription">
                <PageState
                    empty
                    icon="layers_clear"
                    :title="
                        subscription.plan_id
                            ? '您的订阅已到期'
                            : '当前账号暂无有效订阅'
                    "
                    description="选购适合您的流量套餐后，即可获取专属订阅链接与接入节点。"
                    ><template #action
                        ><RouterLink to="/plan" class="button primary"
                            >前往选购套餐<Icon
                                name="arrow_forward" /></RouterLink></template
                ></PageState>
            </section>
            <section class="surface compact-balance">
                <div class="row">
                    <span class="square-icon"
                        ><Icon name="account_balance_wallet"
                    /></span>
                    <div>
                        <p>账户余额</p>
                        <strong class="balance-amount">{{
                            money(state.user.balance)
                        }}</strong>
                    </div>
                </div>
                <RouterLink to="/order" class="text-link"
                    >查看账单<Icon name="chevron_right"
                /></RouterLink>
            </section>
        </template>
        <section class="panel">
            <header class="panel-header">
                <h2>常用接入节点</h2>
                <RouterLink to="/node" class="text-link"
                    >查看全部{{ nodes.length ? ` ${nodes.length} 个节点` : ''
                    }}<Icon name="chevron_right"
                /></RouterLink>
            </header>
            <PageState
                :loading="loading"
                :error="error"
                :empty="nodes.length === 0"
                title="暂无可用节点"
                :description="
                    active
                        ? '当前套餐暂无节点，请联系技术支持。'
                        : '开通有效订阅后，即可查看可用的接入节点。'
                "
                icon="public"
                @retry="reload"
            >
                <div
                    v-for="node in nodes.slice(0, 5)"
                    :key="`${node.type}-${node.id}`"
                    class="node-row"
                >
                    <div class="row">
                        <span class="round-icon"><Icon name="public" /></span>
                        <div>
                            <h3>{{ node.name }}</h3>
                            <p class="mono">
                                {{ node.type?.toUpperCase() }} ·
                                {{ node.rate }}x
                            </p>
                        </div>
                    </div>
                    <span
                        class="badge"
                        :class="node.is_online ? 'success' : 'neutral'"
                        >{{ node.is_online ? '在线' : '离线' }}</span
                    >
                </div>
            </PageState>
        </section>
        <RouterLink to="/traffic" class="text-link">
            <Icon name="monitoring" />查看流量明细
        </RouterLink>
    </div>
    <Modal v-if="showQr" title="扫码导入订阅" @close="showQr = false"
        ><div class="qr-content">
            <img
                v-if="qr"
                :src="qr"
                width="256"
                height="256"
                alt="订阅链接二维码"
            />
            <p>在客户端扫描二维码导入订阅</p>
            <input
                :value="subscription.subscribe_url"
                readonly
                aria-label="订阅链接"
            /><button
                class="button primary"
                @click="copy(subscription.subscribe_url)"
            >
                复制订阅链接
            </button>
        </div></Modal
    >
</template>
