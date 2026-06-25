import type { ResourcePriority, ResourceTask, ResourceType, SchedulerSnapshot } from '../types/scheduler';
import { sleep } from '../utils/sleep';

const priorityWeight: Record<ResourcePriority, number> = {
  high: 3,
  medium: 2,
  low: 1
};

type Subscriber = (snapshot: SchedulerSnapshot) => void;

export class ResourceScheduler {
  private queue: ResourceTask[] = [];
  private running: ResourceTask[] = [];
  private done: ResourceTask[] = [];
  private subscribers = new Set<Subscriber>();

  constructor(
    private lowEndMode: boolean,
    private concurrency = lowEndMode ? 1 : 2
  ) {}

  subscribe(subscriber: Subscriber) {
    this.subscribers.add(subscriber);
    subscriber(this.snapshot());
    return () => this.subscribers.delete(subscriber);
  }

  addTask(options: {
    type: ResourceType;
    priority: ResourcePriority;
    duration: number;
    label: string;
  }): Promise<ResourceTask> {
    const delayedDuration = this.lowEndMode && options.priority === 'low' ? options.duration + 1200 : options.duration;
    const task: ResourceTask = {
      id: `${options.type}-${Date.now()}-${Math.random().toString(16).slice(2)}`,
      type: options.type,
      priority: options.priority,
      duration: delayedDuration,
      label: options.label,
      status: 'queued',
      createdAt: performance.now()
    };

    this.queue.push(task);
    this.sortQueue();
    this.notify();

    return new Promise((resolve) => {
      const stop = this.subscribe((snapshot) => {
        const finished = snapshot.done.find((item) => item.id === task.id);
        if (finished) {
          stop();
          resolve(finished);
        }
      });
      this.pump();
    });
  }

  promote(type: ResourceType, priority: ResourcePriority) {
    this.queue = this.queue.map((task) => (task.type === type ? { ...task, priority } : task));
    this.sortQueue();
    this.notify();
    this.pump();
  }

  cancelLowPriority() {
    const cancelled = this.queue
      .filter((task) => task.priority === 'low')
      .map((task) => ({ ...task, status: 'cancelled' as const, finishedAt: performance.now() }));

    this.queue = this.queue.filter((task) => task.priority !== 'low');
    this.done.unshift(...cancelled);
    this.notify();
  }

  snapshot(): SchedulerSnapshot {
    return {
      running: [...this.running],
      queued: [...this.queue],
      done: this.done.slice(0, 12),
      lowEndMode: this.lowEndMode
    };
  }

  private sortQueue() {
    this.queue.sort((a, b) => priorityWeight[b.priority] - priorityWeight[a.priority] || a.createdAt - b.createdAt);
  }

  private async runTask(task: ResourceTask) {
    task.status = 'running';
    task.startedAt = performance.now();
    this.notify();

    try {
      await sleep(task.duration);
      task.status = 'done';
    } catch {
      task.status = 'failed';
    } finally {
      task.finishedAt = performance.now();
      this.running = this.running.filter((item) => item.id !== task.id);
      this.done.unshift(task);
      this.notify();
      this.pump();
    }
  }

  private pump() {
    while (this.running.length < this.concurrency && this.queue.length > 0) {
      const task = this.queue.shift();
      if (!task) return;
      this.running.push(task);
      void this.runTask(task);
    }
  }

  private notify() {
    const snapshot = this.snapshot();
    this.subscribers.forEach((subscriber) => subscriber(snapshot));
  }
}
