<script lang="ts">
  import type { Snippet } from 'svelte';
  import { cn } from '$lib/utils/cn.js';

  interface Props {
    variant?: 'default' | 'gradient' | 'glass' | 'elevated';
    title?: string;
    description?: string;
    class?: string;
    children?: Snippet;
  }

  let {
    variant = 'default',
    title,
    description,
    class: className,
    children,
  }: Props = $props();

  const variants: Record<string, string> = {
    default: 'bg-white rounded-2xl border border-gray-100 shadow-soft',
    gradient: 'bg-gradient-to-br from-white to-gray-50 rounded-2xl border border-gray-100 shadow-soft-md',
    glass: 'bg-white/70 backdrop-blur-xl rounded-2xl border border-white/30 shadow-soft-lg',
    elevated: 'bg-white rounded-2xl shadow-soft-lg border border-gray-50',
  };

  let classes = $derived(cn(variants[variant], className));
</script>

<div class={classes}>
  {#if title || description}
    <div class="px-6 py-4 border-b border-gray-100">
      {#if title}
        <h3 class="text-lg font-semibold text-gray-900">{title}</h3>
      {/if}
      {#if description}
        <p class="mt-1 text-sm text-gray-500">{description}</p>
      {/if}
    </div>
  {/if}
  {#if children}{@render children()}{/if}
</div>
