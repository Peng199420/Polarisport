<script setup>
import { money, date, periods, orderStatus, orderTone } from '../api'
defineProps({ orders: Array, compact: Boolean })
</script>
<template>
    <div class="table-scroll order-table desktop-orders" :class="{ compact }">
        <table>
            <thead>
                <tr>
                    <th>订单号</th>
                    <th>套餐</th>
                    <th>金额</th>
                    <th>状态</th>
                    <th><span class="sr-only">操作</span></th>
                </tr>
            </thead>
            <tbody>
                <tr
                    v-for="order in compact ? orders.slice(0, 5) : orders"
                    :key="order.trade_no"
                >
                    <td>
                        <RouterLink
                            :to="`/order/${order.trade_no}`"
                            class="mono text-link order-number"
                            :title="order.trade_no"
                            >#{{ order.trade_no }}</RouterLink
                        ><small class="order-created">{{
                            date(order.created_at)
                        }}</small>
                    </td>
                    <td>
                        {{ order.plan?.name || '套餐已下架'
                        }}<small class="order-period">{{
                            periods[order.period] || order.period
                        }}</small>
                    </td>
                    <td class="mono nowrap">
                        {{
                            money(
                                Number(order.total_amount) +
                                    Number(order.balance_amount || 0),
                            )
                        }}
                    </td>
                    <td>
                        <span class="badge" :class="orderTone(order.status)">{{
                            orderStatus(order.status)
                        }}</span>
                    </td>
                    <td>
                        <RouterLink
                            :to="`/order/${order.trade_no}`"
                            class="icon-button"
                            :aria-label="`查看订单 ${order.trade_no}`"
                            title="查看订单"
                            ><Icon name="chevron_right"
                        /></RouterLink>
                    </td>
                </tr>
            </tbody>
        </table>
    </div>
    <div class="mobile-orders">
        <RouterLink
            v-for="order in compact ? orders.slice(0, 5) : orders"
            :key="order.trade_no"
            :to="`/order/${order.trade_no}`"
            class="list-row"
            ><div>
                <h3>
                    {{ order.plan?.name || '套餐已下架' }} ·
                    {{ periods[order.period] }}
                </h3>
                <span class="mono break-word">#{{ order.trade_no }}</span>
            </div>
            <div class="order-mobile-amount">
                <strong class="mono">{{
                    money(
                        Number(order.total_amount) +
                            Number(order.balance_amount || 0),
                    )
                }}</strong><span
                    class="badge"
                    :class="orderTone(order.status)"
                    >{{ orderStatus(order.status) }}</span
                >
            </div></RouterLink
        >
    </div>
</template>
