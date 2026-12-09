<script setup>
import { ref, computed, onBeforeUnmount, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import QRCode from 'qrcode'
import OrderList from '../components/OrderList.vue'
import {
    request,
    usePage,
    money,
    date,
    periods,
    orderStatus,
    orderTone,
    refreshAccount,
    notify,
} from '../api'

const route = useRoute()
const router = useRouter()
const orders = ref([])
const detail = ref(null)
const payments = ref([])
const method = ref('')
const filter = ref('all')
const pending = ref(false)
const actionError = ref('')
const qr = ref('')
const { loading, error, reload } = usePage(load)
const filtered = computed(() =>
    orders.value.filter(
        (order) =>
            filter.value === 'all' || order.status === Number(filter.value),
    ),
)
let timer
async function load() {
    if (route.params.tradeNo) {
        const [order, methods] = await Promise.all([
            request(
                `user/order/detail?trade_no=${encodeURIComponent(route.params.tradeNo)}`,
            ),
            request('user/order/getPaymentMethod'),
        ])
        detail.value = order.data
        payments.value = methods.data
        method.value = payments.value[0]?.id || ''
    } else {
        orders.value = (await request('user/order/fetch')).data
    }
}
async function checkStatus() {
    if (!detail.value || ![0, 1].includes(detail.value.status)) return
    const status = (
        await request(
            `user/order/check?trade_no=${encodeURIComponent(detail.value.trade_no)}`,
        )
    ).data
    if (status !== detail.value.status) {
        await load()
        if (status === 3) {
            qr.value = ''
            await refreshAccount()
            notify('支付成功，套餐已开通')
        }
    }
}
async function pay() {
    pending.value = true
    actionError.value = ''
    try {
        const result = await request('user/order/checkout', {
            trade_no: detail.value.trade_no,
            method: method.value || undefined,
        })
        if (result.type === -1) {
            await load()
            await refreshAccount()
            notify('套餐已开通')
        } else if (result.type === 0) {
            qr.value = await QRCode.toDataURL(String(result.data), {
                width: 256,
                margin: 2,
            })
        } else if (result.type === 1) {
            const url = new URL(result.data, location.origin)
            if (!['http:', 'https:'].includes(url.protocol))
                throw new Error('支付链接格式不受支持')
            location.assign(url.href)
        } else {
            throw new Error(
                '该支付方式需要额外的支付客户端，请选择其他方式或联系支持',
            )
        }
    } catch (failure) {
        actionError.value = failure.message
    } finally {
        pending.value = false
    }
}
async function cancel() {
    pending.value = true
    actionError.value = ''
    try {
        await request('user/order/cancel', { trade_no: detail.value.trade_no })
        qr.value = ''
        await load()
        await refreshAccount()
        notify('订单已取消')
    } catch (failure) {
        actionError.value = failure.message
    } finally {
        pending.value = false
    }
}
onMounted(() => {
    timer = setInterval(() => {
        if (!document.hidden) checkStatus().catch(() => {})
    }, 5000)
})
onBeforeUnmount(() => clearInterval(timer))
</script>
<template>
    <div class="page-stack">
        <header class="page-header">
            <div>
                <h1>
                    {{ route.params.tradeNo ? '订单详情与支付' : '账单与订单' }}
                </h1>
                <p>查看套餐购买记录、订单状态与支付详情</p>
            </div>
            <RouterLink
                :to="route.params.tradeNo ? '/order' : '/plan'"
                class="button secondary"
                ><Icon :name="route.params.tradeNo ? 'arrow_back' : 'add'" />{{
                    route.params.tradeNo ? '返回订单' : '选购套餐'
                }}</RouterLink
            >
        </header>
        <PageState :loading="loading" :error="error" @retry="reload">
            <template v-if="detail">
                <section class="surface order-detail">
                    <div class="row between">
                        <div>
                            <p class="muted">订单号</p>
                            <span class="mono break-word">{{
                                detail.trade_no
                            }}</span>
                        </div>
                        <span class="badge" :class="orderTone(detail.status)">{{
                            orderStatus(detail.status)
                        }}</span>
                    </div>
                    <h2>
                        {{ detail.plan?.name }} · {{ periods[detail.period] }}
                    </h2>
                    <dl class="summary-list">
                        <div>
                            <dt>创建日期</dt>
                            <dd>{{ date(detail.created_at) }}</dd>
                        </div>
                        <div>
                            <dt>账户余额抵扣</dt>
                            <dd>{{ money(detail.balance_amount) }}</dd>
                        </div>
                        <div v-if="detail.discount_amount">
                            <dt>优惠金额</dt>
                            <dd>{{ money(detail.discount_amount) }}</dd>
                        </div>
                        <div v-if="detail.surplus_amount">
                            <dt>原套餐折抵</dt>
                            <dd>{{ money(detail.surplus_amount) }}</dd>
                        </div>
                        <div v-if="detail.handling_amount">
                            <dt>支付手续费</dt>
                            <dd>{{ money(detail.handling_amount) }}</dd>
                        </div>
                        <div class="total">
                            <dt>
                                {{
                                    detail.status === 3
                                        ? '支付金额'
                                        : '应付金额'
                                }}
                            </dt>
                            <dd>
                                {{
                                    money(
                                        Number(detail.total_amount) +
                                            Number(detail.handling_amount || 0),
                                    )
                                }}
                            </dd>
                        </div>
                    </dl>
                    <template v-if="detail.status === 0">
                        <label v-if="detail.total_amount > 0 && payments.length"
                            >支付方式<select v-model="method">
                                <option
                                    v-for="payment in payments"
                                    :key="payment.id"
                                    :value="payment.id"
                                >
                                    {{ payment.name
                                    }}{{
                                        payment.handling_fee_percent
                                            ? `（手续费 ${payment.handling_fee_percent}%）`
                                            : ''
                                    }}
                                </option>
                            </select></label
                        >
                        <p
                            v-if="detail.total_amount > 0 && !payments.length"
                            class="banner warning"
                        >
                            <Icon
                                name="info"
                            />站点暂未启用支付方式，请联系技术支持。
                        </p>
                        <p v-if="actionError" class="form-error" role="alert">
                            {{ actionError }}
                        </p>
                        <div class="actions">
                            <button
                                class="button primary"
                                :disabled="
                                    pending ||
                                    (detail.total_amount > 0 && !method)
                                "
                                @click="pay"
                            >
                                {{
                                    pending
                                        ? '处理中…'
                                        : detail.total_amount > 0
                                          ? '前往支付'
                                          : '确认开通'
                                }}</button><button
                                class="button outline"
                                :disabled="pending"
                                @click="cancel"
                            >
                                取消订单
                            </button>
                        </div>
                        <div v-if="qr" class="qr-content">
                            <img
                                :src="qr"
                                width="256"
                                height="256"
                                alt="支付二维码"
                            />
                            <p>请扫码支付，支付状态将自动更新</p>
                            <button
                                class="button secondary"
                                @click="
                                    checkStatus().catch((failure) =>
                                        notify(failure.message, true),
                                    )
                                "
                            >
                                我已完成支付
                            </button>
                        </div>
                    </template>
                    <div v-if="detail.status === 3" class="banner success">
                        <Icon
                            name="check_circle"
                        />套餐已开通，可返回控制台导入订阅。<RouterLink
                            to="/dashboard"
                            class="text-link"
                            >前往控制台</RouterLink
                        >
                    </div>
                    <button
                        v-if="detail.status === 1"
                        class="button secondary"
                        @click="
                            checkStatus().catch((failure) =>
                                notify(failure.message, true),
                            )
                        "
                    >
                        <Icon name="refresh" />刷新开通状态
                    </button>
                </section>
            </template>
            <template v-else>
                <div class="filter-pills">
                    <button
                        v-for="option in [
                            { value: 'all', label: '全部订单' },
                            { value: '0', label: '待支付' },
                            { value: '3', label: '已完成' },
                            { value: '2', label: '已取消' },
                        ]"
                        :key="option.value"
                        :class="{ active: filter === option.value }"
                        @click="filter = option.value"
                    >
                        {{ option.label }}
                    </button>
                </div>
                <section class="panel">
                    <PageState
                        :empty="filtered.length === 0"
                        title="暂无订单记录"
                        description="符合当前筛选条件的订单会显示在这里。"
                        icon="receipt_long"
                        ><OrderList :orders="filtered"
                    /></PageState>
                </section>
            </template>
        </PageState>
    </div>
</template>
