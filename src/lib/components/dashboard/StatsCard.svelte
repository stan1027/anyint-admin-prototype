<script lang="ts">
  import type { Snippet } from 'svelte';
  import { cn } from '$lib/utils/cn.js';

  interface Props {
    title: string;
    value: string | number;
    trend?: number;
    trendLabel?: string;
    icon?: Snippet;
    iconColor?: string;
    class?: string;
  }

  let {
    title,
    value,
    trend,
    trendLabel,
    icon,
    iconColor = 'from-primary-500 to-primary-600',
    class: className,
  }: Props = $props();

  let isPositive = $derived(trend !== undefined && trend >= 0);
</script>

<div class={cn('relative bg-white rounded-2xl border border-gray-100 shadow-soft p-6 overflow-hidden', className)}>
  <!-- Decorative gradient circle -->
  <div class="absolute -top-4 -right-4 w-24 h-24 bg-gradient-to-br {iconColor} opacity-10 rounded-full blur-2xl"></div>

  <div class="flex items-start justify-between relative">
    <div class="flex-1">
      <p class="text-sm font-medium text-gray-500">{title}</p>
      <p class="mt-2 text-3xl font-bold text-gray-900">{value}</p>
      {#if trend !== undefined}
        <div class="mt-2 flex items-center gap-1.5">
          <span class={cn(
            'inline-flex items-center gap-0.5 text-sm font-medium',
            isPositive ? 'text-emerald-600' : 'text-red-600'
          )}>
            {#if isPositive}
              <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M4.5 19.5l15-15m0 0H8.25m11.25 0v11.25" />
              </svg>
            {:else}
              <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M4.5 4.5l15 15m0 0V8.25m0 11.25H8.25" />
              </svg>
            {/if}
            {Math.abs(trend)}%
          </span>
          {#if trendLabel}
            <span class="text-xs text-gray-400">{trendLabel}</span>
          {/if}
        </div>
      {/if}
    </div>
    {#if icon}
      <div class="flex-shrink-0 p-3 rounded-xl bg-gradient-to-br {iconColor} text-white shadow-lg">
        {@render icon()}
      </div>
    {/if}
  </div>
</div>
