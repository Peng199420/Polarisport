<script setup>
import { computed, ref } from 'vue'
import { request, usePage, traffic, date } from '../api'

const records = ref([])
const totals = computed(() =>
    records.value.reduce(
        (sum, item) => ({
            upload: sum.upload + Number(item.u),
            download: sum.download + Number(item.d),
        }),
        { upload: 0, download: 0 },
    ),
)
const { loading, error, reload } = usePage(async () => {
    records.value = (await request('user/stat/getTrafficLog')).data
})
</script>

<template>
    <div class="page-stack">
        <header class="page-header">
            <div>
                <h1>流量使用明细</h1>
                <p>查看本月的上传、下载流量和节点计费倍率</p>
            </div>
            <RouterLink to="/dashboard" class="button secondary">
                <Icon name="arrow_back" />返回控制台
            </RouterLink>
        </header>
        <PageState :loading="loading" :error="error" @retry="reload">
            <div class="traffic-totals">
                <section class="surface">
                    <span class="row"><Icon name="upload" />本月上传记录</span>
                    <strong class="display">{{
                        traffic(totals.upload)
                    }}</strong>
                </section>
                <section class="surface">
                    <span class="row"
                        ><Icon name="download" />本月下载记录</span
                    >
                    <strong class="display">{{
                        traffic(totals.download)
                    }}</strong>
                </section>
            </div>
            <section class="panel">
                <header class="panel-header"><h2>本月流量记录</h2></header>
                <PageState
                    :empty="records.length === 0"
                    title="暂无流量记录"
                    description="本月产生的流量记录会显示在这里。"
                    icon="monitoring"
                >
                    <div class="table-scroll">
                        <table>
                            <thead>
                                <tr>
                                    <th>日期</th>
                                    <th>上传流量</th>
                                    <th>下载流量</th>
                                    <th>计费倍率</th>
                                </tr>
                            </thead>
                            <tbody>
                                <tr
                                    v-for="(item, index) in records"
                                    :key="index"
                                >
                                    <td>{{ date(item.record_at) }}</td>
                                    <td class="mono">{{ traffic(item.u) }}</td>
                                    <td class="mono">{{ traffic(item.d) }}</td>
                                    <td class="mono">
                                        {{ item.server_rate }}x
                                    </td>
                                </tr>
                            </tbody>
                        </table>
                    </div>
                </PageState>
            </section>
        </PageState>
    </div>
</template>
