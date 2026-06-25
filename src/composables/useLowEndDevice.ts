import { computed } from 'vue';

export function useLowEndDevice(forceLowEnd = false) {
  const nav = navigator as Navigator & {
    deviceMemory?: number;
    connection?: { effectiveType?: string };
  };

  const deviceMemory = nav.deviceMemory;
  const hardwareConcurrency = navigator.hardwareConcurrency;
  const effectiveType = nav.connection?.effectiveType ?? 'unknown';

  const isLowEndDevice = computed(() => {
    return (
      forceLowEnd ||
      (typeof deviceMemory === 'number' && deviceMemory <= 3) ||
      (typeof hardwareConcurrency === 'number' && hardwareConcurrency <= 4)
    );
  });

  return {
    isLowEndDevice,
    deviceMemory,
    hardwareConcurrency,
    effectiveType
  };
}
