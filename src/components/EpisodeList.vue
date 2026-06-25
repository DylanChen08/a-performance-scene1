<template>
  <section class="section-block episode-block">
    <div class="section-title">
      <h2>剧集</h2>
      <span>{{ episodes.length || 1000 }} 条</span>
    </div>
    <div class="episode-scroll">
      <button
        v-for="episode in episodes"
        :key="episode.id"
        class="episode-card"
        :class="{ active: episode.id === currentEpisode }"
      >
        <strong>{{ episode.title }}</strong>
        <small>{{ episode.durationText }}</small>
      </button>
      <div v-if="episodes.length === 0" class="skeleton-row">
        <span v-for="item in 8" :key="item"></span>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import type { Episode } from '../types/video';

defineProps<{
  episodes: Episode[];
  currentEpisode: number;
}>();

// TODO: 后续将 episode-scroll 替换为横向虚拟滚动窗口，避免 1000 个按钮常驻 DOM。
</script>
