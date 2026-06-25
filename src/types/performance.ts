export interface MemoryInfo {
  usedJSHeapSize?: number;
  totalJSHeapSize?: number;
  jsHeapSizeLimit?: number;
}

export interface PerformanceMetrics {
  lcp: number | null;
  cls: number;
  fcp: number | null;
  mockFirstFrameTime: number | null;
  stutterRate: number | null;
  stutterDuration: number;
  playbackWatchTime: number;
  domNodeCount: number;
  memory: MemoryInfo | null;
}
