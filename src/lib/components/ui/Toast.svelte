<script lang="ts">
  import type { Toast as ToastType } from '$lib/stores/toast.store.js';

  interface Props {
    toast: ToastType;
    onclose?: (id: string) => void;
  }

  let { toast: t, onclose }: Props = $props();

  let progress = $state(100);

  const typeStyles: Record<string, { bg: string; border: string; icon: string; progress: string }> = {
    success: {
      bg: 'bg-emerald-50',
      border: 'border-emerald-200',
      icon: 'text-emerald-500',
      progress: 'bg-emerald-500',
    },
    error: {
      bg: 'bg-red-50',
      border: 'border-red-200',
      icon: 'text-red-500',
      progress: 'bg-red-500',
    },
    warning: {
      bg: 'bg-amber-50',
      border: 'border-amber-200',
      icon: 'text-amber-500',
      progress: 'bg-amber-500',
    },
    info: {
      bg: 'bg-blue-50',
      border: 'border-blue-200',
      icon: 'text-blue-500',
      progress: 'bg-blue-500',
    },
  };

  const icons: Record<string, string> = {
    success: 'M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z',
    error: 'M9.75 9.75l4.5 4.5m0-4.5l-4.5 4.5M21 12a9 9 0 11-18 0 9 9 0 0118 0z',
    warning: 'M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z',
    info: 'M11.25 11.25l.041-.02a.75.75 0 011.063.852l-.708 2.836a.75.75 0 001.063.853l.041-.021M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-9-3.75h.008v.008H12V8.25z',
  };

  let style = $derived(typeStyles[t.type] || typeStyles.info);

  $effect(() => {
    if (t.duration <= 0) return;
    const interval = 50;
    const step = (100 / t.duration) * interval;
    const timer = setInterval(() => {
      progress -= step;
      if (progress <= 0) {
        clearInterval(timer);
      }
    }, interval);
    return () => clearInterval(timer);
  });
</script>

<div class="animate-slide-in-right w-80 rounded-xl border {style.bg} {style.border} shadow-lg overflow-hidden">
  <div class="flex items-start gap-3 p-4">
    <svg class="w-5 h-5 flex-shrink-0 mt-0.5 {style.icon}" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.5">
      <path stroke-linecap="round" stroke-linejoin="round" d={icons[t.type]} />
    </svg>
    <p class="flex-1 text-sm text-gray-800">{t.message}</p>
    <button
      type="button"
      class="flex-shrink-0 p-0.5 rounded text-gray-400 hover:text-gray-600 transition-colors"
      onclick={() => onclose?.(t.id)}
    >
      <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
        <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
      </svg>
    </button>
  </div>
  {#if t.duration > 0}
    <div class="h-0.5 bg-gray-200/50">
      <div
        class="h-full transition-all duration-50 ease-linear {style.progress}"
        style="width: {Math.max(0, progress)}%"
      ></div>
    </div>
  {/if}
</div>
