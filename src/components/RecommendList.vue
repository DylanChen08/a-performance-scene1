<template>
  <section class="section-block recommend-block">
    <div class="section-title">
      <h2>全网热播</h2>
      <span>{{ items.length || 100 }} 条</span>
    </div>
    <div class="recommend-grid">
      <article v-for="item in items" :key="item.id" class="recommend-card">
        <img :src="item.cover" alt="" loading="lazy" width="160" height="90" />
        <h3>{{ item.title }}</h3>
        <p>{{ item.playCountText }}</p>
      </article>
      <article v-if="loading" v-for="item in 6" :key="`s-${item}`" class="recommend-card skeleton-card"></article>
    </div>
  </section>
</template>

<script setup lang="ts">
import type { RecommendVideo } from '../types/video';

defineProps<{
  items: RecommendVideo[];
  loading: boolean;
}>();
</script>
