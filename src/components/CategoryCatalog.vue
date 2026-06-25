<template>
  <section class="catalog-page">
    <header class="catalog-header">
      <label class="catalog-search">
        <span class="search-icon"></span>
        <span>云南虫谷</span>
      </label>
      <nav class="catalog-tabs">
        <button
          v-for="tab in tabs"
          :key="tab.key"
          :class="{ active: tab.key === activeCategory }"
          @click="$emit('changeCategory', tab.key)"
        >
          {{ tab.label }}
        </button>
      </nav>
    </header>

    <div class="filter-stack">
      <div v-for="(row, index) in filterRows" :key="index" class="filter-row">
        <button v-for="item in row" :key="item" :class="{ active: isActiveFilter(item, row) }">
          {{ item }}
        </button>
      </div>
    </div>

    <section class="catalog-grid" :aria-label="`${activeMainLabel}片库`">
      <article v-for="poster in posters" :key="poster.id" class="catalog-card">
        <img :src="poster.cover" alt="" width="220" height="320" loading="lazy" />
        <h2>{{ poster.title }}</h2>
      </article>
    </section>

    <nav class="catalog-bottom-bar" aria-label="底部导航">
      <button @click="$emit('refresh')">↻</button>
      <button @click="$emit('home')">⌂</button>
    </nav>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import type { CatalogCategory, CatalogPoster } from '../types/video';

const props = defineProps<{
  activeCategory: CatalogCategory;
}>();

defineEmits<{
  changeCategory: [category: CatalogCategory];
  home: [];
  refresh: [];
}>();

const tabs: Array<{ key: CatalogCategory; label: string }> = [
  { key: 'tv', label: '电视剧' },
  { key: 'movie', label: '电影' },
  { key: 'anime', label: '动漫' },
  { key: 'variety', label: '综艺' },
  { key: 'kids', label: '少儿' },
  { key: 'documentary', label: '纪录片' },
  { key: 'music', label: '音乐' }
];

const filterConfig: Record<CatalogCategory, string[][]> = {
  movie: [
    ['最热', '最新', '高分好评'],
    ['全部', '剧情', '喜剧', '动作', '爱情', '惊悚', '犯罪', '悬疑'],
    ['地区', '内地', '中国香港', '中国台湾', '美国', '日本', '韩国'],
    ['全部', '院线电影', '网络电影', '独播', '原声', '粤语', '1080P'],
    ['年份', '2024', '2023', '2022', '2021', '2020', '2019'],
    ['全部', '会员', '付费']
  ],
  anime: [
    ['最热', '最近更新'],
    ['全部', '玄幻', '科幻', '武侠', '冒险', '战斗', '搞笑', '恋爱'],
    ['全部', '内地', '日本', '欧美', '其他'],
    ['全部', '2025', '2024', '2023', '2022', '2021', '2020'],
    ['全部', '免费', '会员'],
    ['全部', '预告片', '连载', '完结'],
    ['全部', '3D动画', '2D动画', '特摄', '其他']
  ],
  tv: [
    ['最热', '最新', '高分好评'],
    ['全部', '都市', '古装', '悬疑', '爱情', '年代', '家庭', '青春'],
    ['地区', '内地', '中国香港', '韩国', '泰国', '美国'],
    ['全部', '会员', '免费'],
    ['年份', '2025', '2024', '2023', '2022', '2021', '2020']
  ],
  variety: [
    ['最热', '最新'],
    ['全部', '真人秀', '脱口秀', '音乐', '旅行', '竞技', '情感'],
    ['地区', '内地', '韩国', '欧美'],
    ['全部', '会员', '免费'],
    ['年份', '2025', '2024', '2023', '2022']
  ],
  kids: [
    ['最热', '最近更新'],
    ['全部', '益智', '儿歌', '动画', '冒险', '启蒙', '英语'],
    ['年龄', '0-3岁', '4-6岁', '7-10岁', '10岁以上'],
    ['全部', '免费', '会员']
  ],
  documentary: [
    ['最热', '最新', '高分'],
    ['全部', '自然', '历史', '人文', '科技', '美食', '社会'],
    ['地区', '内地', '英国', '美国', '日本'],
    ['全部', '会员', '免费']
  ],
  music: [
    ['最热', '最新'],
    ['全部', '演唱会', 'MV', '音乐现场', '纪录片', '晚会'],
    ['地区', '内地', '港台', '欧美', '日韩'],
    ['全部', '会员', '免费']
  ]
};

const titleConfig: Record<CatalogCategory, string[]> = {
  movie: ['时空奇旅', '末日逃生2：迁移', '僵尸', '哪吒之魔童闹海', '上映节展映片单全收录', '去火星', '震城危急', '孤注一掷', '疯狂动物城'],
  anime: ['火影忍者疾风传[日语版]', '武神主宰', '剑来 第一季', '开心锤锤 第一季', '无上神帝', '妖神记', '斗罗大陆', '完美世界', '吞噬星空'],
  tv: ['莫离', '问心2', '斩神之凡尘神域第2季', '长安的荔枝', '藏海传', '赴山海', '折腰', '凡人修仙传', '庆余年'],
  variety: ['现在就出发', '哈哈哈哈哈', '心动的信号', '五十公里桃花坞', '脱口秀和Ta的朋友们', '奔跑吧', '令人心动的offer', '种地吧', '中餐厅'],
  kids: ['开心锤锤', '小猪佩奇', '汪汪队立大功', '超级飞侠', '宝宝巴士', '海底小纵队', '熊出没', '小马宝莉', '螺丝钉'],
  documentary: ['航拍中国', '风味人间', '地球脉动', '如果国宝会说话', '蓝色星球', '人生一串', '河西走廊', '宇宙时空之旅', '早餐中国'],
  music: ['时代少年团演唱会', '五月天现场', '周深音乐会', '乐队的夏天', '跨年演唱会', '华语金曲', '经典咏流传', '音乐现场', '全球中文音乐榜']
};

const posterPalettes = [
  ['#f4d06f', '#d1495b', '#0b132b'],
  ['#84dcc6', '#1768ac', '#121212'],
  ['#f25f5c', '#3a0ca3', '#111111'],
  ['#90be6d', '#277da1', '#151515'],
  ['#f7b267', '#6d597a', '#121212'],
  ['#9b5de5', '#00bbf9', '#111111'],
  ['#f15bb5', '#fee440', '#151515'],
  ['#00f5d4', '#005f73', '#101010'],
  ['#e76f51', '#264653', '#101010']
];

const activeMainLabel = computed(() => tabs.find((tab) => tab.key === props.activeCategory)?.label ?? '电影');
const filterRows = computed(() => filterConfig[props.activeCategory]);
const posters = computed<CatalogPoster[]>(() => {
  return titleConfig[props.activeCategory].map((title, index) => ({
    id: index + 1,
    title,
    cover: createPosterSvg(title, index)
  }));
});

function isActiveFilter(item: string, row: string[]) {
  return item === '全部' || (row[0] === item && !['地区', '年份', '年龄'].includes(item));
}

function createPosterSvg(title: string, index: number) {
  const [start, end, ink] = posterPalettes[index % posterPalettes.length];
  const shortTitle = title.length > 6 ? `${title.slice(0, 6)}…` : title;
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="330" height="480" viewBox="0 0 330 480">
      <defs>
        <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="${start}"/>
          <stop offset="1" stop-color="${end}"/>
        </linearGradient>
        <radialGradient id="r" cx="50%" cy="30%" r="60%">
          <stop offset="0" stop-color="#ffffff" stop-opacity=".42"/>
          <stop offset="1" stop-color="#000000" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <rect width="330" height="480" fill="url(#g)"/>
      <rect width="330" height="480" fill="url(#r)"/>
      <circle cx="${88 + (index % 3) * 48}" cy="${118 + (index % 4) * 16}" r="72" fill="#fff" opacity=".18"/>
      <path d="M0 330 C80 260 160 410 330 292 L330 480 L0 480 Z" fill="${ink}" opacity=".72"/>
      <path d="M36 58 L294 28 L258 206 L72 228 Z" fill="#fff" opacity=".13"/>
      <text x="165" y="294" fill="#fff" font-size="22" font-weight="800" text-anchor="middle" font-family="Arial, sans-serif">${shortTitle}</text>
      <text x="165" y="330" fill="#fff" opacity=".78" font-size="15" text-anchor="middle" font-family="Arial, sans-serif">${activeMainLabel.value} · 腾讯视频VIP</text>
    </svg>
  `;
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}
</script>
