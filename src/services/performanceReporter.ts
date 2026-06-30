import type { ReportMetricType, ReportPayload, ReporterSnapshot, RetryReportItem } from '../types/reporter';

const logSource = '[performanceReporter.ts]';
const reportUrl = '/api/performance/report';
const maxWriteQueue = 60;
const maxRetryQueue = 60;
const maxRetryAttempts = 3;
const batchSize = 8;
const flushInterval = 4000;
const retryInterval = 5000;
const rateWindowMs = 10000;
const maxRequestsPerWindow = 3;

type ReportInput = {
  type: ReportMetricType;
  value: number;
  target: number;
  pass: boolean;
  mode?: string;
  extra?: Record<string, unknown>;
};

export class PerformanceReporter {
  private writeQueue: ReportPayload[] = [];
  private retryQueue: RetryReportItem[] = [];
  private sending = false;
  private droppedCount = 0;
  private flushTimer = 0;
  private retryTimer = 0;
  private requestTimestamps: number[] = [];
  private started = false;

  start() {
    if (this.started) return;
    this.started = true;
    this.flushTimer = window.setInterval(() => void this.flushWriteQueue(), flushInterval);
    this.retryTimer = window.setInterval(() => void this.flushRetryQueue(), retryInterval);
    window.addEventListener('online', this.handleOnline);
    window.addEventListener('visibilitychange', this.handleVisibilityChange);
    window.addEventListener('pagehide', this.handlePageHide);
    console.info(`${logSource} reporter_start`, {
      writeQueue: 'enabled',
      retryQueue: 'enabled',
      rateLimit: `${maxRequestsPerWindow} requests / ${rateWindowMs}ms`
    });
  }

  stop() {
    if (!this.started) return;
    this.started = false;
    window.clearInterval(this.flushTimer);
    window.clearInterval(this.retryTimer);
    window.removeEventListener('online', this.handleOnline);
    window.removeEventListener('visibilitychange', this.handleVisibilityChange);
    window.removeEventListener('pagehide', this.handlePageHide);
    this.flushByBeacon();
  }

  report(input: ReportInput) {
    const payload: ReportPayload = {
      ...input,
      id: `${input.type}-${Date.now()}-${Math.random().toString(16).slice(2)}`,
      page: window.location.href,
      ts: Date.now()
    };

    this.writeQueue.push(payload);
    this.trimWriteQueue();

    console.info(`${logSource} enqueue_writeQueue`, this.snapshot());

    if (this.writeQueue.length >= batchSize) {
      void this.flushWriteQueue();
    }
  }

  snapshot(): ReporterSnapshot {
    return {
      writeQueueSize: this.writeQueue.length,
      retryQueueSize: this.retryQueue.length,
      droppedCount: this.droppedCount,
      sending: this.sending,
      rateLimited: this.isRateLimited()
    };
  }

  private async flushWriteQueue() {
    if (this.sending || this.writeQueue.length === 0 || this.isRateLimited()) return;

    const batch = this.writeQueue.splice(0, batchSize);
    await this.sendBatch(batch, 'writeQueue');
  }

  private async flushRetryQueue() {
    if (this.sending || this.retryQueue.length === 0 || this.isRateLimited()) return;

    const now = Date.now();
    const ready = this.retryQueue.filter((item) => item.retryAt <= now).slice(0, batchSize);
    if (ready.length === 0) return;

    const readyIds = new Set(ready.map((item) => item.payload.id));
    this.retryQueue = this.retryQueue.filter((item) => !readyIds.has(item.payload.id));

    try {
      await this.send(ready.map((item) => item.payload));
      console.info(`${logSource} retryQueue_flush_success`, this.snapshot());
    } catch {
      for (const item of ready) {
        this.pushRetry(item.payload, item.attempts + 1);
      }
    }
  }

  private async sendBatch(batch: ReportPayload[], source: 'writeQueue' | 'retryQueue') {
    if (batch.length === 0) return;

    try {
      await this.send(batch);
      console.info(`${logSource} ${source}_flush_success`, {
        batchSize: batch.length,
        ...this.snapshot()
      });
    } catch {
      for (const payload of batch) {
        this.pushRetry(payload, 0);
      }
      console.warn(`${logSource} ${source}_flush_failed_push_retryQueue`, this.snapshot());
    }
  }

  private async send(batch: ReportPayload[]) {
    this.sending = true;
    this.markRequest();

    try {
      const response = await fetch(reportUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          batch,
          ua: navigator.userAgent
        }),
        keepalive: true
      });

      if (!response.ok) {
        throw new Error(`report failed: ${response.status}`);
      }
    } finally {
      this.sending = false;
    }
  }

  private pushRetry(payload: ReportPayload, attempts: number) {
    if (attempts >= maxRetryAttempts) {
      this.droppedCount += 1;
      console.warn(`${logSource} retry_drop`, {
        id: payload.id,
        type: payload.type,
        attempts,
        ...this.snapshot()
      });
      return;
    }

    this.retryQueue.push({
      payload,
      attempts,
      retryAt: Date.now() + this.getRetryDelay(attempts)
    });
    this.trimRetryQueue();
  }

  private flushByBeacon() {
    const pending = [
      ...this.writeQueue,
      ...this.retryQueue.map((item) => item.payload)
    ];

    if (pending.length === 0) return;

    const body = JSON.stringify({
      batch: pending.slice(0, batchSize),
      ua: navigator.userAgent,
      reason: 'pagehide'
    });

    const ok = navigator.sendBeacon?.(
      reportUrl,
      new Blob([body], { type: 'application/json' })
    );

    console.info(`${logSource} beacon_flush`, {
      ok: Boolean(ok),
      pending: pending.length
    });

    if (ok) {
      this.writeQueue = [];
      this.retryQueue = [];
    }
  }

  private isRateLimited() {
    const now = Date.now();
    this.requestTimestamps = this.requestTimestamps.filter((time) => now - time < rateWindowMs);
    return this.requestTimestamps.length >= maxRequestsPerWindow;
  }

  private markRequest() {
    this.requestTimestamps.push(Date.now());
  }

  private getRetryDelay(attempts: number) {
    return Math.min(1000 * 2 ** attempts, 15000);
  }

  private trimWriteQueue() {
    while (this.writeQueue.length > maxWriteQueue) {
      this.writeQueue.shift();
      this.droppedCount += 1;
    }
  }

  private trimRetryQueue() {
    while (this.retryQueue.length > maxRetryQueue) {
      this.retryQueue.shift();
      this.droppedCount += 1;
    }
  }

  private handleOnline = () => {
    void this.flushWriteQueue();
    void this.flushRetryQueue();
  };

  private handleVisibilityChange = () => {
    if (document.visibilityState === 'hidden') {
      this.flushByBeacon();
    }
  };

  private handlePageHide = () => {
    this.flushByBeacon();
  };
}

export const performanceReporter = new PerformanceReporter();
