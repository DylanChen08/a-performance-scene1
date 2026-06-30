import { onBeforeUnmount, onMounted, ref } from 'vue';
import { performanceReporter } from '../services/performanceReporter';
import type { MemoryInfo, PerformanceMetrics } from '../types/performance';

type PerformanceWithMemory = Performance & {
  memory?: MemoryInfo;
};

const logSource = '[usePerformanceMetrics.ts]';
const lcpTargetMs = 1500;
const clsTarget = 0.08;

export function usePerformanceMetrics() {
  const metrics = ref<PerformanceMetrics>({
    lcp: null,
    cls: 0,
    fcp: null,
    mockFirstFrameTime: null,
    stutterRate: null,
    stutterDuration: 0,
    playbackWatchTime: 0,
    domNodeCount: 0,
    memory: null
  });

  const observers: PerformanceObserver[] = [];
  let timer = 0;

  function setMockFirstFrameTime(value: number) {
    metrics.value.mockFirstFrameTime = value;
  }

  function setPlaybackStutter(value: {
    stutterRate: number | null;
    stutterDuration: number;
    playbackWatchTime: number;
  }) {
    metrics.value.stutterRate = value.stutterRate;
    metrics.value.stutterDuration = value.stutterDuration;
    metrics.value.playbackWatchTime = value.playbackWatchTime;
  }

  function logClsTargetResult(source: 'layout-shift' | 'snapshot') {
    const delta = Number((metrics.value.cls - clsTarget).toFixed(4));
    const pass = metrics.value.cls <= clsTarget;

    console.info(`${logSource} cls_target_result`, {
      metric: '页面 CLS',
      target: `≤ ${clsTarget}`,
      actual: metrics.value.cls.toFixed(4),
      result: pass ? '达标' : '未达标',
      distance: pass ? `比目标低 ${Math.abs(delta).toFixed(4)}` : `比目标高 ${delta.toFixed(4)}`,
      source
    });

    performanceReporter.report({
      type: 'cls',
      value: metrics.value.cls,
      target: clsTarget,
      pass,
      extra: { source }
    });
  }

  function collectRuntimeStats() {
    metrics.value.domNodeCount = document.getElementsByTagName('*').length;
    metrics.value.memory = (performance as PerformanceWithMemory).memory ?? null;
  }

  function createObserver(type: string, callback: PerformanceObserverCallback) {
    if (!('PerformanceObserver' in window)) return;
    try {
      const observer = new PerformanceObserver(callback);
      observer.observe({ type, buffered: true });
      observers.push(observer);
    } catch {
      // Some mobile browsers do not expose every observer type.
    }
  }

  onMounted(() => {
    createObserver('largest-contentful-paint', (list) => {
      const entries = list.getEntries();
      const latest = entries[entries.length - 1];
      if (latest) {
        metrics.value.lcp = Math.round(latest.startTime);
        const delta = metrics.value.lcp - lcpTargetMs;
        const pass = delta < 0;
        console.info(`${logSource} lcp_target_result`, {
          metric: '页面 LCP',
          target: `< ${lcpTargetMs}ms`,
          actual: `${metrics.value.lcp}ms`,
          result: pass ? '达标' : '未达标',
          distance: pass ? `比目标快 ${Math.abs(delta)}ms` : `比目标慢 ${delta}ms`,
          candidate: latest.name || latest.entryType
        });

        performanceReporter.report({
          type: 'lcp',
          value: metrics.value.lcp,
          target: lcpTargetMs,
          pass,
          extra: {
            candidate: latest.name || latest.entryType
          }
        });
      }
    });

    createObserver('layout-shift', (list) => {
      for (const entry of list.getEntries() as Array<PerformanceEntry & { hadRecentInput?: boolean; value?: number }>) {
        if (!entry.hadRecentInput && typeof entry.value === 'number') {
          metrics.value.cls = Number((metrics.value.cls + entry.value).toFixed(4));
          logClsTargetResult('layout-shift');
        }
      }
    });

    createObserver('paint', (list) => {
      const fcp = list.getEntries().find((entry) => entry.name === 'first-contentful-paint');
      if (fcp) metrics.value.fcp = Math.round(fcp.startTime);
    });

    collectRuntimeStats();
    timer = window.setInterval(collectRuntimeStats, 1000);
    window.setTimeout(() => logClsTargetResult('snapshot'), 3500);
  });

  onBeforeUnmount(() => {
    observers.forEach((observer) => observer.disconnect());
    window.clearInterval(timer);
  });

  return {
    metrics,
    setMockFirstFrameTime,
    setPlaybackStutter
  };
}
