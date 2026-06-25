<template>
  <PrerollPlayer
    v-if="adStatus !== 'ended'"
    class="preroll-overlay"
    :status="adStatus"
    :countdown="adCountdown"
    :title="adInfo?.title ?? '前贴片广告'"
  />

  <main v-if="activeCatalog" class="page-shell catalog-shell">
    <CategoryCatalog
      :key="`${activeCatalog}-${catalogRefreshKey}`"
      :active-category="activeCatalog"
      @change-category="openCatalog"
      @home="closeCatalog"
      @refresh="refreshCatalog"
    />
  </main>

  <main v-else class="page-shell" :class="{ 'baseline-lcp-mode': !isOptimizedMode }">
    <header class="vip-header">
      <div class="brand-row">
        <div class="vip-brand">
          <span class="play-logo">▶</span>
          <strong>腾讯视频VIP</strong>
        </div>
        <label class="search-pill">
          <span>云南虫谷</span>
          <strong>⌕</strong>
        </label>
      </div>
      <nav class="channel-tabs" aria-label="频道导航">
        <button @click="closeCatalog">首页</button>
        <button @click="openCatalog('tv')">电视剧</button>
        <button class="active">VIP</button>
        <button>NBA</button>
        <button @click="openCatalog('movie')">电影</button>
        <button @click="openCatalog('variety')">综艺</button>
      </nav>
    </header>

    <section class="vip-hero" aria-label="会员活动">
      <img
        v-if="showHeroMedia"
        :src="heroImageUrl"
        alt=""
        :width="isOptimizedMode ? 720 : undefined"
        :height="isOptimizedMode ? 404 : undefined"
        :loading="isOptimizedMode ? 'eager' : 'lazy'"
        :fetchpriority="isOptimizedMode ? 'high' : 'auto'"
      />
      <div class="hero-copy">
        <p>JUMP 低至15元/月</p>
        <h1>畅享亲临现场等10大权益</h1>
      </div>
      <span class="hero-dot"></span>
    </section>

    <section class="member-card">
      <div class="avatar" aria-hidden="true"></div>
      <div>
        <strong>未登录</strong>
        <p>登录后查看你的VIP频道</p>
      </div>
      <button>开通会员</button>
    </section>

    <nav class="category-pill" aria-label="VIP分类">
      <button @click="openCatalog('tv')">电视剧</button>
      <button @click="openCatalog('movie')">电影</button>
      <button @click="openCatalog('anime')">动漫</button>
      <button @click="openCatalog('movie')">全部分类</button>
    </nav>

    <RecommendList :items="recommendVideos" :loading="recommendLoading" />

    <section class="player-shell" aria-label="性能实验播放器">
      <VideoPlayer :status="playerStatus" :first-frame-ready="playerStatus !== 'preparing'" />
    </section>

    <section class="video-info">
      <div>
        <p class="source-line">from={{ feedParams.from }} · vid={{ feedParams.vid }} · mode={{ feedParams.mode }}</p>
        <h1>{{ videoInfo?.title ?? '视频信息加载中' }}</h1>
        <p class="meta">{{ videoInfo?.playCountText ?? '播放量统计中' }} · 当前第 {{ currentEpisode }} 集</p>
        <p class="desc">{{ videoInfo?.description }}</p>
      </div>
      <div class="creator-row">
        <strong>{{ videoInfo?.creator ?? '创作者' }}</strong>
        <button class="follow-button">关注</button>
      </div>
      <div class="action-row">
        <button>赞</button>
        <button>藏</button>
        <button>享</button>
      </div>
    </section>

    <EpisodeList :episodes="episodes" :current-episode="currentEpisode" />
    <CommentList
      :comments="comments"
      :loading="commentsLoading"
      :low-end-device="isLowEndDevice"
      :placeholder-count="mockDataSize.comments"
    />
    <PerformancePanel :metrics="metrics" :low-end="lowEndInfo" :scheduler-snapshot="schedulerSnapshot" />
  </main>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import CategoryCatalog from '../components/CategoryCatalog.vue';
import CommentList from '../components/CommentList.vue';
import EpisodeList from '../components/EpisodeList.vue';
import PerformancePanel from '../components/PerformancePanel.vue';
import PrerollPlayer from '../components/PrerollPlayer.vue';
import RecommendList from '../components/RecommendList.vue';
import VideoPlayer from '../components/VideoPlayer.vue';
import { useLowEndDevice } from '../composables/useLowEndDevice';
import { usePlaybackStutter } from '../composables/usePlaybackStutter';
import { usePerformanceMetrics } from '../composables/usePerformanceMetrics';
import { useResourceScheduler } from '../composables/useResourceScheduler';
import { useVideoFirstFrame } from '../composables/useVideoFirstFrame';
import { fetchAdInfo, fetchComments, fetchEpisodes, fetchRecommendVideos, fetchVideoInfo } from '../services/mockApi';
import type { AdStatus, CatalogCategory, Episode, FeedParams, PerformanceMode, PlayerStatus, RecommendVideo, VideoInfo, CommentItem, AdInfo } from '../types/video';

const query = new URLSearchParams(window.location.search);
const modeParam = query.get('mode');
const performanceMode: PerformanceMode = modeParam === 'baseline' ? 'baseline' : 'optimized';

const feedParams: FeedParams = {
  vid: query.get('vid') ?? 'mock_vid_10086',
  cid: query.get('cid') ?? 'mock_cid_20001',
  from: query.get('from') ?? 'feed',
  autoplay: query.get('autoplay') !== '0',
  episode: Number(query.get('episode') ?? 1),
  forceLowEnd: query.get('forceLowEnd') === '1',
  mode: performanceMode
};

const currentEpisode = ref(feedParams.episode || 1);
const videoInfo = ref<VideoInfo | null>(null);
const adInfo = ref<AdInfo | null>(null);
const episodes = ref<Episode[]>([]);
const comments = ref<CommentItem[]>([]);
const recommendVideos = ref<RecommendVideo[]>([]);
const commentsLoading = ref(false);
const recommendLoading = ref(false);
const adStatus = ref<AdStatus>('loading');
const playerStatus = ref<PlayerStatus>('idle');
const adCountdown = ref(0);
const activeCatalog = ref<CatalogCategory | null>(null);
const catalogRefreshKey = ref(0);
const heroImageUrl = 'https://picsum.photos/seed/vip-jump-banner/720/404';
const showHeroMedia = ref(performanceMode === 'optimized');

const { isLowEndDevice, deviceMemory, hardwareConcurrency, effectiveType } = useLowEndDevice(feedParams.forceLowEnd);
const { metrics, setMockFirstFrameTime, setPlaybackStutter } = usePerformanceMetrics();
const { scheduler, schedulerSnapshot } = useResourceScheduler(isLowEndDevice.value);
const playbackStutter = usePlaybackStutter(feedParams.mode);
const {
  startFirstFrameTrace,
  prepareMainVideo,
  preloadFirstSegment,
  decodeFirstFrame,
  showRealFirstFrame
} = useVideoFirstFrame();

const lowEndInfo = computed(() => ({
  isLowEndDevice: isLowEndDevice.value,
  deviceMemory,
  hardwareConcurrency,
  effectiveType
}));

const isOptimizedMode = computed(() => feedParams.mode === 'optimized');
const mockDataSize = computed(() => {
  return {
    comments: isLowEndDevice.value ? 120 : 500,
    recommend: isLowEndDevice.value ? 12 : 30
  };
});

function logOptimizationComparison() {
  const source = '[VideoPage.vue]';
  console.info(`${source} first_frame_optimization_mode`, {
    mode: feedParams.mode,
    pressureMode: 'normal',
    optimizedUrl: `${location.origin}${location.pathname}?mode=optimized&from=feed&autoplay=1&episode=1`,
    baselineUrl: `${location.origin}${location.pathname}?mode=baseline&from=feed&autoplay=1&episode=1`
  });

  console.table([
    {
      item: '广告期间预加载正片首段',
      optimized: '广告播放时并行 prepare/preload/decode',
      baseline: '广告结束后才开始 prepare/preload/decode',
      withoutIt: '广告结束后用户还要等首段下载和解码，首帧更容易超过 800ms'
    },
    {
      item: '广告快结束提升正片首段优先级',
      optimized: '倒计时 <= 2s 时 main_first_segment 提升 high',
      baseline: '不提升，继续被评论/推荐等低价值资源竞争',
      withoutIt: '首段可能排队，切正片时出现黑屏/等待'
    },
    {
      item: '评论/推荐延后加载',
      optimized: '广告期间不抢首帧关键链路',
      baseline: '进入页面后立即加载评论和推荐',
      withoutIt: 'JS、DOM、图片和接口任务抢占主线程/带宽'
    },
    {
      item: '低端机降级',
      optimized: '低端机减少评论/推荐数量并延后加载',
      baseline: '不区分设备能力',
      withoutIt: '低端安卓更容易长任务、卡顿、内存上涨'
    },
    {
      item: '播放卡顿率监控',
      optimized: '正片 playing 后按播放观察窗口统计卡顿率 < 1%',
      baseline: '模拟更频繁 waiting/stalled，卡顿率更容易超过 1%',
      withoutIt: '只能看到首帧，无法判断播放过程中是否流畅'
    }
  ]);

  console.info(`${source} lcp_optimization_mode`, {
    mode: feedParams.mode,
    target: '页面 LCP < 1.5s',
    optimizedUrl: `${location.origin}${location.pathname}?mode=optimized&from=feed&autoplay=1&episode=1`,
    baselineUrl: `${location.origin}${location.pathname}?mode=baseline&from=feed&autoplay=1&episode=1`
  });

  console.table([
    {
      item: '首屏大图资源优先级',
      optimized: '首屏 banner eager + fetchpriority=high + preload',
      baseline: '首屏 banner lazy/延迟显示',
      withoutIt: 'LCP 候选元素更晚出现，LCP 容易超过 1.5s'
    },
    {
      item: '首屏尺寸占位',
      optimized: 'banner 固定高度，图片声明 width/height',
      baseline: '图片延迟插入，弱化尺寸信息',
      withoutIt: '图片回来后更容易触发布局移动，LCP/CLS 都受影响'
    },
    {
      item: '非关键内容延后',
      optimized: '评论/推荐等低优内容延后，减少主线程竞争',
      baseline: '评论/推荐立即加载',
      withoutIt: '首屏渲染和 LCP 图片解码会被低优任务干扰'
    },
    {
      item: '广告全屏隔离',
      optimized: '广告期间先隔离播放，广告结束后展示稳定页面',
      baseline: '首屏关键内容和广告/列表资源竞争',
      withoutIt: '首屏关键渲染路径更长，LCP 观测更不稳定'
    },
    {
      item: 'CLS 尺寸治理',
      optimized: '播放器、banner、推荐图、评论骨架都预留稳定尺寸',
      baseline: '图片和异步内容更容易晚插入',
      withoutIt: '页面更容易布局跳动，CLS 可能超过 0.08'
    }
  ]);
}

function preloadLcpHeroImage() {
  if (!isOptimizedMode.value) return;
  const link = document.createElement('link');
  link.rel = 'preload';
  link.as = 'image';
  link.href = heroImageUrl;
  link.fetchPriority = 'high';
  document.head.appendChild(link);
}

function openCatalog(category: CatalogCategory) {
  activeCatalog.value = category;
  window.scrollTo({ top: 0, behavior: 'auto' });
}

function closeCatalog() {
  activeCatalog.value = null;
  window.scrollTo({ top: 0, behavior: 'auto' });
}

function refreshCatalog() {
  catalogRefreshKey.value += 1;
  scheduler.cancelLowPriority();
}

watch(adStatus, (status) => {
  document.body.style.overflow = status === 'ended' ? '' : 'hidden';
}, { immediate: true });

watch(
  [playbackStutter.stutterRate, playbackStutter.stutterDuration, playbackStutter.playbackWatchTime],
  () => {
    setPlaybackStutter({
      stutterRate: playbackStutter.stutterRate.value,
      stutterDuration: playbackStutter.stutterDuration.value,
      playbackWatchTime: playbackStutter.playbackWatchTime.value
    });
  },
  { immediate: true }
);

async function loadBaseData() {
  const [video, ad] = await Promise.all([fetchVideoInfo(), fetchAdInfo()]);
  videoInfo.value = video;
  adInfo.value = ad;
}

async function loadEpisodes() {
  await scheduler.addTask({ type: 'episodes', priority: 'medium', duration: 320, label: '剧集数据 1000 条' });
  episodes.value = await fetchEpisodes(1000);
}

async function loadComments() {
  commentsLoading.value = true;
  const count = mockDataSize.value.comments;
  await scheduler.addTask({
    type: 'comments',
    priority: 'low',
    duration: 260,
    label: `评论数据 ${count} 条`
  });
  comments.value = await fetchComments(count);
  commentsLoading.value = false;
}

async function loadRecommend() {
  recommendLoading.value = true;
  const count = mockDataSize.value.recommend;
  await scheduler.addTask({
    type: 'recommend',
    priority: 'low',
    duration: 220,
    label: `推荐视频 ${count} 条`
  });
  recommendVideos.value = await fetchRecommendVideos(count);
  recommendLoading.value = false;
}

async function prepareMainFirstFrame() {
  playerStatus.value = 'preparing';
  await prepareMainVideo();
  await scheduler.addTask({ type: 'main_first_segment', priority: 'medium', duration: 900, label: '正片首段预加载' });
  await preloadFirstSegment(isLowEndDevice.value);
  await decodeFirstFrame(isLowEndDevice.value);
}

async function showMainVideo() {
  playerStatus.value = 'first-frame-ready';
  if (!isOptimizedMode.value) {
    await prepareMainFirstFrame();
  }
  await nextTick();
  const mainVideoElement = document.querySelector<HTMLVideoElement>('[data-main-video]');
  const firstFrameTime = await showRealFirstFrame(mainVideoElement);
  setMockFirstFrameTime(firstFrameTime);
  window.setTimeout(() => {
    playerStatus.value = feedParams.autoplay ? 'playing' : 'first-frame-ready';
    if (feedParams.autoplay) {
      playbackStutter.start();
    }
  }, 300);
  void scheduler.addTask({ type: 'main_extra_segment', priority: 'medium', duration: 1200, label: '正片后续分片' });
}

async function runAdFlow() {
  await scheduler.addTask({ type: 'ad_video', priority: 'high', duration: 700, label: '广告视频加载' });
  adStatus.value = 'playing';

  const duration = adInfo.value?.developmentDurationSeconds ?? 6;
  adCountdown.value = duration;

  const timer = window.setInterval(() => {
    adCountdown.value -= 1;
    if (isOptimizedMode.value && adCountdown.value <= 2) {
      scheduler.promote('main_first_segment', 'high');
    }
    if (adCountdown.value <= 0) {
      window.clearInterval(timer);
      adStatus.value = 'ended';
      startFirstFrameTrace(feedParams.autoplay ? 'ad-ended-autoplay' : 'user-click');
      void showMainVideo();
    }
  }, 1000);
}

onMounted(async () => {
  preloadLcpHeroImage();
  logOptimizationComparison();
  await loadBaseData();

  if (!isOptimizedMode.value) {
    window.setTimeout(() => {
      showHeroMedia.value = true;
      console.info('[VideoPage.vue] baseline_lcp_delay', {
        reason: 'baseline 模式模拟未做 LCP 优化：首屏大图延迟插入',
        delay: '1800ms'
      });
    }, 1800);
  }

  void runAdFlow();
  if (isOptimizedMode.value) {
    void prepareMainFirstFrame();
  }
  void loadEpisodes();

  const deferredDelay = isOptimizedMode.value ? (isLowEndDevice.value ? 2600 : 600) : 0;
  window.setTimeout(() => {
    void loadComments();
    void loadRecommend();
  }, deferredDelay);
});

onBeforeUnmount(() => {
  document.body.style.overflow = '';
  playbackStutter.stop();
});
</script>
