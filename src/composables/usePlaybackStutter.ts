import { ref } from 'vue';
import { performanceReporter } from '../services/performanceReporter';
import type { PerformanceMode } from '../types/video';

const logSource = '[usePlaybackStutter.ts]';
const stutterTargetRate = 0.01;
const sampleIntervalMs = 1000;
const reportIntervalMs = 5000;

export function usePlaybackStutter(mode: PerformanceMode) {
  const stutterRate = ref<number | null>(null);
  const stutterDuration = ref(0);
  const playbackWatchTime = ref(0);
  let timer = 0;
  let sampleIndex = 0;
  let lastReportTime = 0;

  function logStutterTargetResult() {
    const actualRate = stutterRate.value ?? 0;
    const delta = actualRate - stutterTargetRate;
    const pass = delta < 0;

    console.info(`${logSource} stutter_target_result`, {
      metric: '播放卡顿率',
      target: '< 1%',
      actual: `${(actualRate * 100).toFixed(2)}%`,
      result: pass ? '达标' : '未达标',
      distance: pass ? `比目标低 ${(Math.abs(delta) * 100).toFixed(2)}%` : `比目标高 ${(delta * 100).toFixed(2)}%`,
      stutterDuration: `${Math.round(stutterDuration.value)}ms`,
      playbackWatchTime: `${Math.round(playbackWatchTime.value)}ms`,
      mode,
      note: '当前工程是 mock video，用采样窗口模拟卡顿率；真实工程应接入 waiting/stalled/timeupdate/requestVideoFrameCallback'
    });

    const now = Date.now();
    if (now - lastReportTime >= reportIntervalMs) {
      lastReportTime = now;
      performanceReporter.report({
        type: 'stutter',
        value: actualRate,
        target: stutterTargetRate,
        pass,
        mode,
        extra: {
          stutterDuration: Math.round(stutterDuration.value),
          playbackWatchTime: Math.round(playbackWatchTime.value)
        }
      });
    }
  }

  function start() {
    stop();
    sampleIndex = 0;
    lastReportTime = 0;
    stutterRate.value = 0;
    stutterDuration.value = 0;
    playbackWatchTime.value = 0;

    console.info(`${logSource} stutter_watch_start`, {
      definition: '播放卡顿率 = 卡顿总时长 / 播放观察时长',
      target: '< 1%',
      mode
    });

    timer = window.setInterval(() => {
      sampleIndex += 1;
      playbackWatchTime.value += sampleIntervalMs;

      if (mode === 'baseline' && sampleIndex % 3 === 0) {
        stutterDuration.value += 120;
      }

      if (mode === 'optimized' && sampleIndex === 5) {
        stutterDuration.value += 20;
      }

      stutterRate.value = playbackWatchTime.value > 0 ? stutterDuration.value / playbackWatchTime.value : 0;
      logStutterTargetResult();
    }, sampleIntervalMs);
  }

  function stop() {
    if (timer) {
      window.clearInterval(timer);
      timer = 0;
    }
  }

  return {
    stutterRate,
    stutterDuration,
    playbackWatchTime,
    start,
    stop
  };
}
