<template>
  <aside class="perf-panel">
    <div class="perf-header">
      <strong>性能指标</strong>
      <span :class="{ warn: lowEnd.isLowEndDevice }">{{ lowEnd.isLowEndDevice ? '低端机' : '标准模式' }}</span>
    </div>
    <div class="perf-grid">
      <span>LCP {{ formatMs(metrics.lcp) }}</span>
      <span>FCP {{ formatMs(metrics.fcp) }}</span>
      <span>CLS {{ metrics.cls.toFixed(4) }}</span>
      <span>首帧 {{ formatMs(metrics.mockFirstFrameTime) }}</span>
      <span>卡顿 {{ formatRate(metrics.stutterRate) }}</span>
      <span>DOM {{ metrics.domNodeCount }}</span>
      <span>Heap {{ formatBytes(metrics.memory?.usedJSHeapSize) }}</span>
      <span>Network {{ lowEnd.effectiveType }}</span>
    </div>
    <div class="queue">
      <p>运行 {{ schedulerSnapshot.running.length }} · 等待 {{ schedulerSnapshot.queued.length }} · 完成 {{ schedulerSnapshot.done.length }}</p>
      <ol>
        <li v-for="task in visibleTasks" :key="task.id">
          {{ task.priority }} · {{ task.status }} · {{ task.label }}
        </li>
      </ol>
    </div>
  </aside>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import type { PerformanceMetrics } from '../types/performance';
import type { SchedulerSnapshot } from '../types/scheduler';

const props = defineProps<{
  metrics: PerformanceMetrics;
  lowEnd: {
    isLowEndDevice: boolean;
    deviceMemory?: number;
    hardwareConcurrency?: number;
    effectiveType?: string;
  };
  schedulerSnapshot: SchedulerSnapshot;
}>();

const visibleTasks = computed(() => [
  ...props.schedulerSnapshot.running,
  ...props.schedulerSnapshot.queued.slice(0, 3),
  ...props.schedulerSnapshot.done.slice(0, 3)
]);

function formatMs(value: number | null | undefined) {
  return typeof value === 'number' ? `${value}ms` : '-';
}

function formatBytes(value?: number) {
  if (!value) return '-';
  return `${(value / 1024 / 1024).toFixed(1)}MB`;
}

function formatRate(value: number | null | undefined) {
  return typeof value === 'number' ? `${(value * 100).toFixed(2)}%` : '-';
}
</script>
