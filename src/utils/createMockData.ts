import type { CommentItem, Episode, RecommendVideo } from '../types/video';

const covers = [
  'https://picsum.photos/seed/tencent-video-1/320/180',
  'https://picsum.photos/seed/tencent-video-2/320/180',
  'https://picsum.photos/seed/tencent-video-3/320/180',
  'https://picsum.photos/seed/tencent-video-4/320/180'
];

export function createEpisodes(count: number): Episode[] {
  return Array.from({ length: count }, (_, index) => ({
    id: index + 1,
    title: `第 ${index + 1} 集`,
    durationText: `${38 + (index % 12)}:${String((index * 7) % 60).padStart(2, '0')}`
  }));
}

export function createComments(count: number): CommentItem[] {
  return Array.from({ length: count }, (_, index) => ({
    id: index + 1,
    avatar: `https://api.dicebear.com/8.x/initials/svg?seed=U${index + 1}`,
    nickname: `视频用户${String(index + 1).padStart(5, '0')}`,
    timeText: `${(index % 24) + 1} 小时前`,
    content: `这是第 ${index + 1} 条模拟评论，用来制造长列表渲染压力，后续会用于验证虚拟列表、分片渲染和懒加载策略。`,
    likeCount: (index * 13) % 9999
  }));
}

export function createRecommendVideos(count: number): RecommendVideo[] {
  return Array.from({ length: count }, (_, index) => ({
    id: index + 1,
    cover: covers[index % covers.length],
    title: `推荐长视频 ${index + 1}: 高能片段与剧情解析`,
    playCountText: `${((index + 3) * 12.7).toFixed(1)}万次播放`
  }));
}
