export type ResourceType =
  | 'ad_video'
  | 'main_first_segment'
  | 'main_extra_segment'
  | 'comments'
  | 'episodes'
  | 'recommend'
  | 'images';

export type ResourcePriority = 'high' | 'medium' | 'low';
export type ResourceTaskStatus = 'queued' | 'running' | 'done' | 'cancelled' | 'failed';

export interface ResourceTask {
  id: string;
  type: ResourceType;
  priority: ResourcePriority;
  duration: number;
  status: ResourceTaskStatus;
  createdAt: number;
  startedAt?: number;
  finishedAt?: number;
  label: string;
}

export interface SchedulerSnapshot {
  running: ResourceTask[];
  queued: ResourceTask[];
  done: ResourceTask[];
  lowEndMode: boolean;
}
