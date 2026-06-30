import { ref } from 'vue';
import { performanceReporter } from '../services/performanceReporter';
import { sleep } from '../utils/sleep';

type VideoElementWithFrameCallback = HTMLVideoElement & {
  requestVideoFrameCallback?: (callback: (now: number, metadata: { presentationTime: number }) => void) => number;
};

const logSource = '[useVideoFirstFrame.ts]';
const firstFrameTargetMs = 800;

export function useVideoFirstFrame() {
  const status = ref<'idle' | 'preparing' | 'segment-loaded' | 'decoded' | 'shown'>('idle');
  const firstFrameTime = ref<number | null>(null);
  const playStartTime = ref<number | null>(null);

  function startFirstFrameTrace(trigger: 'autoplay' | 'user-click' | 'ad-ended-autoplay') {
    playStartTime.value = performance.now();
    firstFrameTime.value = null;
    console.info(`${logSource} first_frame_start`, {
      definition: '首帧耗时 = 用户触发播放/video.play() 到第一帧真实视频画面渲染完成',
      target: `视频正片首帧 < ${firstFrameTargetMs}ms`,
      trigger,
      startTime: Math.round(playStartTime.value)
    });
    return playStartTime.value;
  }

  async function prepareMainVideo() {
    status.value = 'preparing';
    console.info(`${logSource} prepareMainVideo:start`);
    await sleep(260);
    console.info(`${logSource} prepareMainVideo:end`);
  }

  async function preloadFirstSegment(lowEndDevice: boolean) {
    status.value = 'segment-loaded';
    console.info(`${logSource} preloadFirstSegment:start`, {
      phase: '首段数据请求/CDN模拟',
      lowEndDevice
    });
    await sleep(lowEndDevice ? 900 : 520);
    console.info(`${logSource} preloadFirstSegment:end`);
  }

  async function decodeFirstFrame(lowEndDevice: boolean) {
    status.value = 'decoded';
    console.info(`${logSource} decodeFirstFrame:start`, {
      phase: 'demux/decode模拟',
      lowEndDevice
    });
    await sleep(lowEndDevice ? 680 : 340);
    console.info(`${logSource} decodeFirstFrame:end`);
  }

  async function waitForVideoFrame(videoElement?: HTMLVideoElement | null) {
    const video = videoElement as VideoElementWithFrameCallback | null | undefined;

    if (video?.requestVideoFrameCallback) {
      console.info(`${logSource} first_frame_observer`, {
        observer: 'requestVideoFrameCallback',
        accuracy: '真实视频帧级别 API'
      });

      return Promise.race([
        new Promise<'rvfc'>((resolve) => {
          video.requestVideoFrameCallback?.(() => resolve('rvfc'));
        }),
        sleep(500).then(() => 'mock-timeout' as const)
      ]);
    }

    console.info(`${logSource} first_frame_observer`, {
      observer: 'mock fallback',
      reason: '当前工程使用空 video/mock 视频，没有真实视频源或浏览器不支持 requestVideoFrameCallback'
    });
    await sleep(80);
    return 'mock-fallback' as const;
  }

  async function showRealFirstFrame(videoElement?: HTMLVideoElement | null) {
    const startTime = playStartTime.value ?? performance.now();
    status.value = 'shown';
    const observer = await waitForVideoFrame(videoElement);
    firstFrameTime.value = Math.round(performance.now() - startTime);
    const delta = firstFrameTime.value - firstFrameTargetMs;
    const pass = delta < 0;
    const distanceText = pass ? `比目标快 ${Math.abs(delta)}ms` : `比目标慢 ${delta}ms`;

    console.info(`${logSource} first_frame_end`, {
      definition: 'video.requestVideoFrameCallback/timeupdate/mock 首次确认首帧展示 - 播放触发时间',
      observer,
      duration: `${firstFrameTime.value}ms`,
      target: `视频正片首帧 < ${firstFrameTargetMs}ms`,
      targetMs: firstFrameTargetMs,
      deltaMs: delta,
      distanceText,
      pass,
      note: observer === 'rvfc' ? '真实视频帧回调' : 'mock 工程 fallback，不等同线上真实视频首帧'
    });

    console.info(`${logSource} first_frame_target_result`, {
      metric: '视频正片首帧',
      target: `< ${firstFrameTargetMs}ms`,
      actual: `${firstFrameTime.value}ms`,
      result: pass ? '达标' : '未达标',
      distance: distanceText
    });

    performanceReporter.report({
      type: 'first_frame',
      value: firstFrameTime.value,
      target: firstFrameTargetMs,
      pass,
      extra: {
        observer,
        distanceText
      }
    });

    return firstFrameTime.value;
  }

  return {
    status,
    firstFrameTime,
    startFirstFrameTrace,
    prepareMainVideo,
    preloadFirstSegment,
    decodeFirstFrame,
    showRealFirstFrame
  };
}
