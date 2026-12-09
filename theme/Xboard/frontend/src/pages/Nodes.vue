<script setup>
import { computed, ref } from 'vue'
import { request, usePage, date } from '../api'

const nodes = ref([])
const query = ref('')
const region = ref('全部区域')
const status = ref('all')
const regions = [
    ['香港', /香港|Hong\s?Kong|\bHK[-\s]/i],
    ['新加坡', /新加坡|Singapore|\bSG[-\s]/i],
    ['日本', /日本|东京|大阪|Japan|\bJP[-\s]/i],
    ['美国', /美国|洛杉矶|United States|\bUS[-\s]/i],
    ['台湾', /台湾|Taiwan|\bTW[-\s]/i],
    ['韩国', /韩国|首尔|Korea|\bKR[-\s]/i],
]
const nodeRegion = (node) =>
    regions.find(([, pattern]) => pattern.test(node.name))?.[0] || '其他区域'
const options = computed(() => [
    '全部区域',
    ...new Set(nodes.value.map(nodeRegion)),
])
const filtered = computed(() =>
    nodes.value.filter(
        (node) =>
            (region.value === '全部区域' ||
                nodeRegion(node) === region.value) &&
            (status.value === 'all' ||
                Boolean(node.is_online) === (status.value === 'online')) &&
            `${node.name} ${node.type} ${(node.tags || []).join(' ')}`
                .toLowerCase()
                .includes(query.value.toLowerCase()),
    ),
)
const { loading, error, reload } = usePage(async () => {
    nodes.value = (await request('user/server/fetch')).data
})
</script>
<template>
    <div class="page-stack">
        <header class="page-header">
            <div>
                <h1>全球节点与状态监控</h1>
                <p>查看可用节点、接入协议与实时在线状态</p>
            </div>
            <button
                class="button secondary"
                :disabled="loading"
                @click="reload"
            >
                <Icon name="refresh" />刷新节点状态
            </button>
        </header>
        <PageState
            :loading="loading"
            :error="error"
            :empty="nodes.length === 0"
            title="暂无可用节点"
            description="有效订阅下的节点会显示在这里，您可以先选购套餐或联系技术支持。"
            icon="public"
            @retry="reload"
            ><div class="node-tools">
                <div class="filter-pills">
                    <button
                        v-for="option in options"
                        :key="option"
                        :class="{ active: region === option }"
                        @click="region = option"
                    >
                        {{ option }} ({{
                            option === '全部区域'
                                ? nodes.length
                                : nodes.filter(
                                      (node) => nodeRegion(node) === option,
                                  ).length
                        }})
                    </button>
                </div>
                <div class="node-search">
                    <div class="search-field">
                        <Icon name="search" /><input
                            v-model="query"
                            aria-label="搜索节点"
                            placeholder="搜索节点名称或协议"
                        />
                    </div>
                    <select v-model="status" aria-label="节点状态筛选">
                        <option value="all">全部状态</option>
                        <option value="online">在线</option>
                        <option value="offline">离线</option>
                    </select>
                </div>
            </div>
            <section class="panel">
                <PageState
                    :empty="filtered.length === 0"
                    title="未找到匹配节点"
                    description="请调整区域、状态或搜索关键词。"
                    icon="search_off"
                    ><div class="table-scroll node-table">
                        <table>
                            <thead>
                                <tr>
                                    <th>节点名称</th>
                                    <th>协议</th>
                                    <th>倍率</th>
                                    <th>标签</th>
                                    <th>状态</th>
                                    <th>最后检查</th>
                                </tr>
                            </thead>
                            <tbody>
                                <tr
                                    v-for="node in filtered"
                                    :key="`${node.type}-${node.id}`"
                                >
                                    <td>
                                        <div class="row">
                                            <span class="round-icon"
                                                ><Icon name="public"
                                            /></span>
                                            <div>
                                                <h3>{{ node.name }}</h3>
                                                <small>{{
                                                    nodeRegion(node)
                                                }}</small>
                                            </div>
                                        </div>
                                    </td>
                                    <td class="mono">
                                        {{ node.type?.toUpperCase() }}
                                    </td>
                                    <td class="mono">{{ node.rate }}x</td>
                                    <td>
                                        <span v-if="node.tags?.length">{{
                                            node.tags.join(' · ')
                                        }}</span><span v-else class="muted"
                                            >—</span
                                        >
                                    </td>
                                    <td>
                                        <span
                                            class="badge"
                                            :class="
                                                node.is_online
                                                    ? 'success'
                                                    : 'neutral'
                                            "
                                            ><span class="dot"></span
                                            >{{
                                                node.is_online ? '在线' : '离线'
                                            }}</span
                                        >
                                    </td>
                                    <td class="mono muted">
                                        {{
                                            node.last_check_at
                                                ? date(node.last_check_at)
                                                : '尚未检查'
                                        }}
                                    </td>
                                </tr>
                            </tbody>
                        </table>
                    </div>
                    <div class="mobile-node-list">
                        <article
                            v-for="node in filtered"
                            :key="`${node.type}-${node.id}`"
                            class="node-mobile"
                        >
                            <div class="row between">
                                <h3>{{ node.name }}</h3>
                                <span
                                    class="badge"
                                    :class="
                                        node.is_online ? 'success' : 'neutral'
                                    "
                                    >{{
                                        node.is_online ? '在线' : '离线'
                                    }}</span
                                >
                            </div>
                            <div class="row between">
                                <p class="mono">
                                    {{ node.type?.toUpperCase() }} ·
                                    {{ node.rate }}x
                                </p>
                                <small class="muted">{{
                                    nodeRegion(node)
                                }}</small>
                            </div>
                            <small v-if="node.tags?.length">{{
                                node.tags.join(' · ')
                            }}</small>
                        </article>
                    </div></PageState
                >
            </section>
        </PageState>
    </div>
</template>
