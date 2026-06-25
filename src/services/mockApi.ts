import type { AdInfo, VideoInfo } from '../types/video';
import { createComments, createEpisodes, createRecommendVideos } from '../utils/createMockData';
import { sleep } from '../utils/sleep';

export async function fetchVideoInfo(): Promise<VideoInfo> {
  await sleep(180);
  return {
    title: '庆余年 第二季：移动端 H5 长视频播放页性能实验',
    playCountText: '2.8亿次播放',
    description: '模拟从短视频 Feed 跳转进入长视频详情页后的广告、正片、剧集、评论和推荐加载链路。',
    creator: '腾讯视频实验台'
  };
}

export async function fetchAdInfo(): Promise<AdInfo> {
  await sleep(220);
  return {
    id: 'ad-pre-roll-001',
    title: '60 秒不可跳过前贴片广告',
    durationSeconds: 60,
    developmentDurationSeconds: 6
  };
}

export async function fetchEpisodes(count: number) {
  await sleep(280);
  return createEpisodes(count);
}

export async function fetchComments(count: number) {
  await sleep(650);
  return createComments(count);
}

export async function fetchRecommendVideos(count: number) {
  await sleep(460);
  return createRecommendVideos(count);
}
