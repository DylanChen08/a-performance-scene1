<template>
  <div class="ad-player">
    <div class="video-surface">
      <span class="badge">不可跳过广告</span>
      <div class="player-center">
        <strong>{{ statusText }}</strong>
        <p>{{ title }}</p>
        <small>广告结束后自动进入正片</small>
      </div>
      <div class="countdown" v-if="status === 'playing'">{{ countdown }}s</div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import type { AdStatus } from '../types/video';

const props = defineProps<{
  status: AdStatus;
  countdown: number;
  title: string;
}>();

const statusText = computed(() => {
  if (props.status === 'loading') return '广告 loading';
  if (props.status === 'playing') return '广告 playing';
  if (props.status === 'ended') return '广告 ended';
  return '广告 error';
});
</script>
