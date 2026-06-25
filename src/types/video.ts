export type PlayerStatus = 'idle' | 'preparing' | 'first-frame-ready' | 'playing' | 'stalled' | 'error';
export type AdStatus = 'loading' | 'playing' | 'ended' | 'error';
export type CatalogCategory = 'tv' | 'movie' | 'anime' | 'variety' | 'kids' | 'documentary' | 'music';
export type PerformanceMode = 'optimized' | 'baseline';

export interface FeedParams {
  vid: string;
  cid: string;
  from: string;
  autoplay: boolean;
  episode: number;
  forceLowEnd: boolean;
  mode: PerformanceMode;
}

export interface VideoInfo {
  title: string;
  playCountText: string;
  description: string;
  creator: string;
}

export interface AdInfo {
  id: string;
  title: string;
  durationSeconds: number;
  developmentDurationSeconds: number;
}

export interface Episode {
  id: number;
  title: string;
  durationText: string;
}

export interface CommentItem {
  id: number;
  avatar: string;
  nickname: string;
  timeText: string;
  content: string;
  likeCount: number;
}

export interface RecommendVideo {
  id: number;
  cover: string;
  title: string;
  playCountText: string;
}

export interface CatalogPoster {
  id: number;
  title: string;
  cover: string;
}
