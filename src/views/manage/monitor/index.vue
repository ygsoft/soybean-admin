<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue';
import { fetchGetMonitor } from '@/service/api';
import { $t } from '@/locales';

defineOptions({ name: 'ManageMonitor' });

const REFRESH_MS = 10_000;

const info = ref<Api.Monitor.Info | null>(null);
const loading = ref(false);
const autoRefresh = ref(true);
const updatedAt = ref('');
let timer: ReturnType<typeof setInterval> | null = null;

async function load() {
  loading.value = true;
  const { data, error } = await fetchGetMonitor();
  loading.value = false;
  if (!error) {
    info.value = data;
    updatedAt.value = new Date().toLocaleTimeString();
  }
}

function startTimer() {
  stopTimer();
  // 页面在后台（切到别的标签页）时不刷新
  timer = setInterval(() => {
    if (autoRefresh.value && !document.hidden) load();
  }, REFRESH_MS);
}

function stopTimer() {
  if (timer) clearInterval(timer);
  timer = null;
}

onMounted(() => {
  load();
  startTimer();
});
onUnmounted(stopTimer);

// ---------------- format ----------------
function bytes(n: number) {
  if (n < 0) return '-';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  let v = n;
  let i = 0;
  while (v >= 1024 && i < units.length - 1) {
    v /= 1024;
    i += 1;
  }
  return `${v.toFixed(i === 0 ? 0 : 1)} ${units[i]}`;
}

function percent(used: number, total: number) {
  if (used < 0 || total <= 0) return 0;
  return Math.min(100, Math.round((used / total) * 1000) / 10);
}

function num(n: number) {
  return n < 0 ? '-' : String(n);
}

function duration(ms: number) {
  const s = Math.floor(ms / 1000);
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  return $t('page.monitor.uptimeValue', { d, h, m });
}

/** 70% 以下绿色，90% 以下黄色，再高红色 */
function status(p: number): 'success' | 'warning' | 'error' {
  if (p < 70) return 'success';
  if (p < 90) return 'warning';
  return 'error';
}

/** 不用 status：status 为 success / error 时 NProgress 会显示图标而不是百分比 */
const COLORS = { success: '#18a058', warning: '#f0a020', error: '#d03050' };
function color(p: number) {
  return COLORS[status(p)];
}

const server = computed(() => info.value?.server);
const jvm = computed(() => info.value?.jvm);
const memPct = computed(() => (server.value ? percent(server.value.memUsed, server.value.memTotal) : 0));
const heapMax = computed(() => (jvm.value ? (jvm.value.heapMax > 0 ? jvm.value.heapMax : jvm.value.heapCommitted) : 0));
const heapPct = computed(() => (jvm.value ? percent(jvm.value.heapUsed, heapMax.value) : 0));
const cpuPct = computed(() => Math.max(0, server.value?.cpuUsage ?? 0));
</script>

<template>
  <div class="flex-col gap-16px">
    <NCard :bordered="false" size="small" class="card-wrapper">
      <div class="flex flex-wrap items-center justify-between gap-12px">
        <div class="text-13px text-#999">
          {{ $t('page.monitor.serverTip', { host: server?.hostName ?? '-', ip: server?.ip ?? '-' }) }}
        </div>
        <NSpace align="center" :size="16">
          <span class="text-12px text-#999">{{ $t('page.monitor.updatedAt', { time: updatedAt || '-' }) }}</span>
          <NCheckbox v-model:checked="autoRefresh">{{ $t('page.monitor.autoRefresh') }}</NCheckbox>
          <NButton size="small" :loading="loading" @click="load">{{ $t('common.refresh') }}</NButton>
        </NSpace>
      </div>
    </NCard>

    <NSpin :show="loading && !info">
      <div v-if="info" class="flex-col gap-16px">
        <!-- 三个大指标 -->
        <NGrid :x-gap="16" :y-gap="16" responsive="screen" item-responsive>
          <NGi span="24 s:12 m:6">
            <NCard :bordered="false" size="small" class="card-wrapper h-full">
              <div class="mb-8px text-14px font-500">{{ $t('page.monitor.cpu') }}</div>
              <div class="flex-center">
                <NProgress type="dashboard" :percentage="cpuPct" :color="color(cpuPct)" gap-position="bottom" />
              </div>
              <div class="mt-4px text-center text-12px text-#999">
                {{ $t('page.monitor.cores', { n: server!.cpuCores }) }}
                <template v-if="server!.systemLoad >= 0">
                  · {{ $t('page.monitor.load') }} {{ server!.systemLoad }}
                </template>
              </div>
            </NCard>
          </NGi>
          <NGi span="24 s:12 m:6">
            <NCard :bordered="false" size="small" class="card-wrapper h-full">
              <div class="mb-8px text-14px font-500">{{ $t('page.monitor.memory') }}</div>
              <div class="flex-center">
                <NProgress type="dashboard" :percentage="memPct" :color="color(memPct)" gap-position="bottom" />
              </div>
              <div class="mt-4px text-center text-12px text-#999">
                {{ bytes(server!.memUsed) }} / {{ bytes(server!.memTotal) }}
              </div>
            </NCard>
          </NGi>
          <NGi span="24 s:12 m:6">
            <NCard :bordered="false" size="small" class="card-wrapper h-full">
              <div class="mb-8px text-14px font-500">{{ $t('page.monitor.heap') }}</div>
              <div class="flex-center">
                <NProgress type="dashboard" :percentage="heapPct" :color="color(heapPct)" gap-position="bottom" />
              </div>
              <div class="mt-4px text-center text-12px text-#999">
                {{ bytes(jvm!.heapUsed) }} / {{ bytes(heapMax) }}
              </div>
            </NCard>
          </NGi>
          <NGi span="24 s:12 m:6">
            <NCard :bordered="false" size="small" class="card-wrapper h-full">
              <div class="mb-8px text-14px font-500">{{ $t('page.monitor.threads') }}</div>
              <div class="flex-col-center gap-6px py-16px">
                <div class="text-36px text-primary font-600">{{ jvm!.threadCount }}</div>
                <div class="text-12px text-#999">
                  {{ $t('page.monitor.threadDetail', { peak: jvm!.peakThreadCount, daemon: jvm!.daemonThreadCount }) }}
                </div>
              </div>
            </NCard>
          </NGi>
        </NGrid>

        <NGrid :x-gap="16" :y-gap="16" responsive="screen" item-responsive>
          <!-- 服务器 -->
          <NGi span="24 m:12">
            <NCard :title="$t('page.monitor.server')" :bordered="false" size="small" class="card-wrapper h-full">
              <NDescriptions :column="1" label-placement="left" size="small">
                <NDescriptionsItem :label="$t('page.monitor.os')">
                  {{ server!.osName }} ({{ server!.osArch }})
                </NDescriptionsItem>
                <NDescriptionsItem :label="$t('page.monitor.host')">
                  {{ server!.hostName }} / {{ server!.ip }}
                </NDescriptionsItem>
              </NDescriptions>
              <div class="mb-6px mt-12px text-13px font-500">{{ $t('page.monitor.disk') }}</div>
              <div v-for="d in server!.disks" :key="d.path" class="mb-8px">
                <div class="flex justify-between text-12px">
                  <span>{{ d.path }}</span>
                  <span class="text-#999">{{ bytes(d.used) }} / {{ bytes(d.total) }}</span>
                </div>
                <NProgress
                  type="line"
                  :percentage="percent(d.used, d.total)"
                  :color="color(percent(d.used, d.total))"
                  :height="10"
                  indicator-placement="inside"
                />
              </div>
            </NCard>
          </NGi>
          <!-- JVM -->
          <NGi span="24 m:12">
            <NCard :title="$t('page.monitor.jvm')" :bordered="false" size="small" class="card-wrapper h-full">
              <NDescriptions :column="1" label-placement="left" size="small">
                <NDescriptionsItem :label="$t('page.monitor.javaVersion')">
                  {{ jvm!.version }} · {{ jvm!.name }}
                </NDescriptionsItem>
                <NDescriptionsItem :label="$t('page.monitor.startTime')">{{ jvm!.startTime }}</NDescriptionsItem>
                <NDescriptionsItem :label="$t('page.monitor.uptime')">{{ duration(jvm!.uptimeMs) }}</NDescriptionsItem>
                <NDescriptionsItem :label="$t('page.monitor.processCpu')">
                  {{ jvm!.processCpuUsage < 0 ? '-' : `${jvm!.processCpuUsage}%` }}
                </NDescriptionsItem>
                <NDescriptionsItem :label="$t('page.monitor.nonHeap')">
                  {{ bytes(jvm!.nonHeapUsed) }} / {{ bytes(jvm!.nonHeapCommitted) }}
                </NDescriptionsItem>
                <NDescriptionsItem v-for="g in jvm!.gcs" :key="g.name" :label="g.name">
                  {{ $t('page.monitor.gcValue', { count: g.count, ms: g.timeMs }) }}
                </NDescriptionsItem>
                <NDescriptionsItem v-if="jvm!.inputArgs" :label="$t('page.monitor.jvmArgs')">
                  <span class="break-all text-12px">{{ jvm!.inputArgs }}</span>
                </NDescriptionsItem>
              </NDescriptions>
            </NCard>
          </NGi>
          <!-- 连接池 -->
          <NGi span="24 m:12">
            <NCard :title="$t('page.monitor.pool')" :bordered="false" size="small" class="card-wrapper h-full">
              <NTable size="small" :single-line="false">
                <thead>
                  <tr>
                    <th>{{ $t('page.monitor.poolName') }}</th>
                    <th>{{ $t('page.monitor.poolActive') }}</th>
                    <th>{{ $t('page.monitor.poolIdle') }}</th>
                    <th>{{ $t('page.monitor.poolMax') }}</th>
                    <th>{{ $t('page.monitor.poolWaiting') }}</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="p in info.pools" :key="p.name">
                    <td>
                      {{ p.name }}
                      <NTag size="tiny" class="ml-4px">{{ p.type }}</NTag>
                    </td>
                    <td>{{ num(p.active) }}</td>
                    <td>{{ num(p.idle) }}</td>
                    <td>{{ num(p.max) }}</td>
                    <td :class="p.waiting > 0 ? 'text-error font-600' : ''">{{ num(p.waiting) }}</td>
                  </tr>
                </tbody>
              </NTable>
            </NCard>
          </NGi>
          <!-- Redis -->
          <NGi span="24 m:12">
            <NCard title="Redis" :bordered="false" size="small" class="card-wrapper h-full">
              <NEmpty v-if="!info.redis.enabled" :description="$t('page.monitor.redisDisabled')" class="py-24px" />
              <NAlert v-else-if="info.redis.error" type="error">{{ info.redis.error }}</NAlert>
              <NDescriptions v-else :column="2" label-placement="left" size="small">
                <NDescriptionsItem :label="$t('page.monitor.redisKeys')">
                  {{ num(info.redis.dbSize) }}
                </NDescriptionsItem>
                <NDescriptionsItem v-for="(v, k) in info.redis.info" :key="k" :label="k">{{ v }}</NDescriptionsItem>
              </NDescriptions>
            </NCard>
          </NGi>
        </NGrid>
      </div>
    </NSpin>
  </div>
</template>

<style scoped></style>
