<template>
  <section class="comment-section">
    <div class="section-title">
      <h2>评论</h2>
      <span>{{ comments.length || placeholderCount }} 条</span>
    </div>

    <div v-if="loading" class="comment-skeleton">
      <div v-for="item in 8" :key="item" class="comment-item skeleton-comment"></div>
    </div>

    <div v-else class="comment-list">
      <article v-for="comment in comments" :key="comment.id" class="comment-item">
        <img :src="comment.avatar" alt="" loading="lazy" width="36" height="36" />
        <div>
          <div class="comment-meta">
            <strong>{{ comment.nickname }}</strong>
            <span>{{ comment.timeText }}</span>
          </div>
          <p>{{ comment.content }}</p>
          <small>{{ comment.likeCount }} 赞</small>
        </div>
      </article>
    </div>
  </section>
</template>

<script setup lang="ts">
import type { CommentItem } from '../types/video';

defineProps<{
  comments: CommentItem[];
  loading: boolean;
  lowEndDevice: boolean;
  placeholderCount: number;
}>();

// TODO: 这里故意普通渲染大量评论，用于制造性能压力；后续要改成虚拟列表和分片渲染。
</script>
