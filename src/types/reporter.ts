export type ReportMetricType = 'first_frame' | 'lcp' | 'cls' | 'stutter';

export interface ReportPayload {
  id: string;
  type: ReportMetricType;
  value: number;
  target: number;
  pass: boolean;
  mode?: string;
  page: string;
  ts: number;
  extra?: Record<string, unknown>;
}

export interface RetryReportItem {
  payload: ReportPayload;
  attempts: number;
  retryAt: number;
}

export interface ReporterSnapshot {
  writeQueueSize: number;
  retryQueueSize: number;
  droppedCount: number;
  sending: boolean;
  rateLimited: boolean;
}
