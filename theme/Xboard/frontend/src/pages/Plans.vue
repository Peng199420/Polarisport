<script setup>
import { computed, ref, watch, nextTick } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import OrderList from '../components/OrderList.vue'
import {
    state,
    request,
    usePage,
    money,
    periods,
    notify,
    richText,
} from '../api'

const router = useRouter()
const route = useRoute()
const plans = ref([])
const orders = ref([])
const selected = ref(null)
const period = ref('year_price')
const defaultPeriod = ref('year_price')
const couponCode = ref('')
const coupon = ref(null)
const checking = ref(false)
const pending = ref(false)
const checkoutError = ref('')
const renewalError = ref('')
const checkoutOpen = ref(false)
const { loading, error, reload } = usePage(async () => {
    const [planResult, orderResult] = await Promise.all([
        request('user/plan/fetch'),
        request('user/order/fetch'),
    ])
    plans.value = planResult.data
    orders.value = orderResult.data
    if (
        state.user.plan_id &&
        !plans.value.some((plan) => plan.id === state.user.plan_id)
    ) {
        try {
            plans.value.push(
                (await request(`user/plan/fetch?id=${state.user.plan_id}`))
                    .data,
            )
        } catch {
            renewalError.value =
                '当前套餐暂不支持续费，您可以选择其他在售套餐。'
        }
    }
    if (plans.value.length)
        choose(
            plans.value.find(
                (plan) =>
                    plan.id === Number(route.params.id || state.user.plan_id),
            ) || plans.value[0],
        )
})
const availablePeriods = computed(() =>
    Object.keys(periods).filter(
        (key) =>
            selected.value?.[key] !== null &&
            selected.value?.[key] !== undefined,
    ),
)
const price = computed(() => Number(selected.value?.[period.value] || 0))
const discount = computed(() => {
    if (!coupon.value) return 0
    return Math.min(
        price.value,
        coupon.value.type === 1
            ? Number(coupon.value.value)
            : Math.round((price.value * Number(coupon.value.value)) / 100),
    )
})
const accountDiscount = computed(() =>
    Math.min(
        price.value - discount.value,
        Math.round((price.value * Number(state.user?.discount || 0)) / 100),
    ),
)
const due = computed(() =>
    Math.max(
        0,
        price.value -
            discount.value -
            accountDiscount.value -
            Number(state.user.balance || 0),
    ),
)
function firstPeriod(plan) {
    return plan[defaultPeriod.value] !== null &&
        plan[defaultPeriod.value] !== undefined
        ? defaultPeriod.value
        : Object.keys(periods).find(
              (key) => plan[key] !== null && plan[key] !== undefined,
          )
}
function monthlyPrice(plan) {
    const key = firstPeriod(plan)
    const months = {
        quarter_price: 3,
        half_year_price: 6,
        year_price: 12,
        two_year_price: 24,
        three_year_price: 36,
    }
    return Number(plan[key] || 0) / (months[key] || 1)
}
function priceUnit(plan) {
    const key = firstPeriod(plan)
    return ['onetime_price', 'reset_price'].includes(key)
        ? periods[key]
        : key === 'month_price'
          ? '月'
          : '月（周期折算）'
}
async function choose(plan, openCheckout = false) {
    selected.value = plan
    period.value = firstPeriod(plan)
    coupon.value = null
    checkoutError.value = ''
    if (openCheckout) {
        checkoutOpen.value = true
        await nextTick()
        if (matchMedia('(max-width: 640px)').matches)
            document
                .getElementById('checkout')
                .scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
}
watch(defaultPeriod, () => {
    if (selected.value) choose(selected.value)
})
watch([period, couponCode], () => {
    coupon.value = null
})
async function checkCoupon() {
    checking.value = true
    checkoutError.value = ''
    try {
        coupon.value = (
            await request('user/coupon/check', {
                code: couponCode.value,
                plan_id: selected.value.id,
                period: period.value,
            })
        ).data
        notify('优惠码已应用')
    } catch (failure) {
        coupon.value = null
        checkoutError.value = failure.message
    } finally {
        checking.value = false
    }
}
async function createOrder() {
    pending.value = true
    checkoutError.value = ''
    try {
        const result = await request('user/order/save', {
            plan_id: selected.value.id,
            period: period.value,
            coupon_code: coupon.value ? couponCode.value : undefined,
        })
        router.push(`/order/${result.data}`)
    } catch (failure) {
        checkoutError.value = failure.message
    } finally {
        pending.value = false
    }
}
</script>
<template>
    <div class="page-stack plans-page">
        <header class="page-header">
            <div>
                <h1>
                    <span class="desktop-label">订阅套餐与账单记录</span
                    ><span class="mobile-label">订阅套餐与账单</span>
                </h1>
                <p>选择适合的周期方案，账户余额将在结算时自动抵扣</p>
            </div>
            <div class="segmented" aria-label="付费周期">
                <button
                    :class="{ active: defaultPeriod === 'year_price' }"
                    @click="defaultPeriod = 'year_price'"
                >
                    <span class="desktop-label">按</span>年付</button
                ><button
                    :class="{ active: defaultPeriod === 'month_price' }"
                    @click="defaultPeriod = 'month_price'"
                >
                    <span class="desktop-label">按</span>月付
                </button>
            </div>
        </header>
        <p v-if="renewalError" class="banner warning">{{ renewalError }}</p>
        <PageState
            :loading="loading"
            :error="error"
            :empty="plans.length === 0"
            title="暂无在售套餐"
            description="站点还未发布可购买的套餐，请稍后再来或联系技术支持。"
            icon="layers"
            @retry="reload"
        >
            <div class="plan-grid">
                <article
                    v-for="plan in plans"
                    :key="plan.id"
                    class="surface plan-card"
                    :class="{ chosen: selected?.id === plan.id }"
                >
                    <div>
                        <div class="row between">
                            <h2>{{ plan.name }}</h2>
                            <span
                                v-if="plan.id === state.user.plan_id"
                                class="badge info"
                                >当前套餐</span
                            >
                        </div>
                        <div class="plan-price">
                            <strong>{{
                                money(monthlyPrice(plan))
                            }}</strong><span>/ {{ priceUnit(plan) }}</span>
                        </div>
                        <p>
                            {{ plan.transfer_enable }} GB 流量 ·
                            {{
                                plan.device_limit
                                    ? `${plan.device_limit} 台设备`
                                    : '不限设备'
                            }}
                        </p>
                        <div
                            v-if="plan.content"
                            class="rich-text plan-description"
                            v-html="richText(plan.content)"
                        ></div>
                    </div>
                    <button
                        class="button full"
                        :class="
                            selected?.id === plan.id ? 'secondary' : 'outline'
                        "
                        :disabled="
                            !firstPeriod(plan) ||
                            typeof plan.capacity_limit === 'string' ||
                            (!plan.sell &&
                                !(plan.id === state.user.plan_id && plan.renew))
                        "
                        @click="choose(plan, true)"
                    >
                        {{
                            typeof plan.capacity_limit === 'string'
                                ? '已售罄'
                                : plan.id === state.user.plan_id
                                  ? '续费当前套餐'
                                  : selected?.id === plan.id
                                    ? '查看结算'
                                    : '选择此套餐'
                        }}
                    </button>
                </article>
            </div>
            <div class="checkout-grid">
                <section
                    v-if="selected"
                    id="checkout"
                    class="surface checkout"
                    :class="{ 'checkout-open': checkoutOpen }"
                >
                    <h2>结算确认</h2>
                    <label
                        v-if="
                            availablePeriods.some(
                                (key) =>
                                    !['month_price', 'year_price'].includes(
                                        key,
                                    ),
                            )
                        "
                        >付费周期<select v-model="period">
                            <option
                                v-for="key in availablePeriods"
                                :key="key"
                                :value="key"
                            >
                                {{ periods[key] }} · {{ money(selected[key]) }}
                            </option>
                        </select></label
                    >
                    <label
                        ><span class="sr-only">优惠码</span>
                        <div class="input-action">
                            <input
                                v-model="couponCode"
                                placeholder="输入优惠码（选填）"
                            /><button
                                class="button outline"
                                :disabled="checking || !couponCode.trim()"
                                @click="checkCoupon"
                            >
                                {{ checking ? '核验中…' : '应用' }}
                            </button>
                        </div></label
                    >
                    <dl class="summary-list">
                        <div>
                            <dt>{{ selected.name }} · {{ periods[period] }}</dt>
                            <dd>{{ money(price) }}</dd>
                        </div>
                        <div v-if="discount">
                            <dt>优惠码抵扣</dt>
                            <dd class="green">− {{ money(discount) }}</dd>
                        </div>
                        <div v-if="accountDiscount">
                            <dt>账户折扣</dt>
                            <dd class="green">
                                − {{ money(accountDiscount) }}
                            </dd>
                        </div>
                        <div>
                            <dt>账户余额抵扣</dt>
                            <dd class="green">
                                −
                                {{
                                    money(
                                        Math.min(
                                            Number(state.user.balance || 0),
                                            price - discount - accountDiscount,
                                        ),
                                    )
                                }}
                            </dd>
                        </div>
                        <div class="total">
                            <dt>预计应付</dt>
                            <dd>{{ money(due) }}</dd>
                        </div>
                    </dl>
                    <p v-if="checkoutError" class="form-error" role="alert">
                        {{ checkoutError }}
                    </p>
                    <button
                        class="button primary full"
                        :disabled="
                            pending ||
                            !period ||
                            typeof selected.capacity_limit === 'string' ||
                            (!selected.sell &&
                                !(
                                    selected.id === state.user.plan_id &&
                                    selected.renew
                                ))
                        "
                        @click="createOrder"
                    >
                        {{ pending ? '正在创建订单…' : '确认下单'
                        }}<Icon name="arrow_forward" />
                    </button>
                </section>
                <section class="panel">
                    <header class="panel-header">
                        <h2>近期订单记录</h2>
                        <RouterLink to="/order" class="text-link"
                            >全部订单<Icon name="chevron_right"
                        /></RouterLink>
                    </header>
                    <PageState
                        :empty="orders.length === 0"
                        title="暂无订单记录"
                        description="您购买的套餐和支付记录会显示在这里。"
                        icon="receipt_long"
                        ><OrderList :orders="orders" compact
                    /></PageState>
                </section>
            </div>
        </PageState>
    </div>
</template>
