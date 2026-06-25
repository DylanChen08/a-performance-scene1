<template>
  <div class="main-player">
    <div class="video-surface" :class="{ ready: firstFrameReady }">
      <span class="badge main">正片</span>
      <video data-main-video muted playsinline preload="metadata" aria-label="模拟正片播放器"></video>
      <div class="player-center">
        <strong>{{ status }}</strong>
        <p>{{ helperText }}</p>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import type { PlayerStatus } from '../types/video';

const props = defineProps<{
  status: PlayerStatus;
  firstFrameReady: boolean;
}>();

const helperText = computed(() => {
  if (props.status === 'preparing') return 'prepareMainVideo -> preloadFirstSegment -> decodeFirstFrame';
  if (props.status === 'first-frame-ready') return '真实正片首帧已展示';
  if (props.status === 'playing') return '正片播放中';
  return '等待广告结束';
});
</script>
