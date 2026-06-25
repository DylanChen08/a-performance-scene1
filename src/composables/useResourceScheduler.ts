import { onBeforeUnmount, ref } from 'vue';
import { ResourceScheduler } from '../services/resourceScheduler';
import type { SchedulerSnapshot } from '../types/scheduler';

export function useResourceScheduler(lowEndMode: boolean) {
  const scheduler = new ResourceScheduler(lowEndMode);
  const snapshot = ref<SchedulerSnapshot>(scheduler.snapshot());
  const unsubscribe = scheduler.subscribe((nextSnapshot) => {
    snapshot.value = nextSnapshot;
  });

  onBeforeUnmount(unsubscribe);

  return {
    scheduler,
    schedulerSnapshot: snapshot
  };
}
