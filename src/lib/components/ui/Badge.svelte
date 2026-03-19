<script lang="ts">
  import type { Snippet } from 'svelte';
  import { cn } from '$lib/utils/cn.js';

  interface Props {
    variant?: 'success' | 'warning' | 'danger' | 'info' | 'default' | 'primary' | 'purple';
    size?: 'sm' | 'md' | 'lg';
    dot?: boolean;
    class?: string;
    children?: Snippet;
  }

  let {
    variant = 'default',
    size = 'md',
    dot = false,
    class: className,
    children,
  }: Props = $props();

  const variants: Record<string, string> = {
    success: 'bg-gradient-to-r from-emerald-50 to-green-50 text-emerald-700 border border-emerald-200/50',
    warning: 'bg-gradient-to-r from-amber-50 to-yellow-50 text-amber-700 border border-amber-200/50',
    danger: 'bg-gradient-to-r from-red-50 to-rose-50 text-red-700 border border-red-200/50',
    info: 'bg-gradient-to-r from-blue-50 to-sky-50 text-blue-700 border border-blue-200/50',
    default: 'bg-gradient-to-r from-gray-50 to-slate-50 text-gray-700 border border-gray-200/50',
    primary: 'bg-gradient-to-r from-primary-50 to-indigo-50 text-primary-700 border border-primary-200/50',
    purple: 'bg-gradient-to-r from-purple-50 to-violet-50 text-purple-700 border border-purple-200/50',
  };

  const dotColors: Record<string, string> = {
    success: 'bg-emerald-500',
    warning: 'bg-amber-500',
    danger: 'bg-red-500',
    info: 'bg-blue-500',
    default: 'bg-gray-500',
    primary: 'bg-primary-500',
    purple: 'bg-purple-500',
  };

  const sizes: Record<string, string> = {
    sm: 'px-2 py-0.5 text-xs',
    md: 'px-3 py-1 text-xs',
    lg: 'px-4 py-1.5 text-sm',
  };

  let classes = $derived(
    cn(
      'inline-flex items-center gap-1.5 font-medium rounded-full',
      variants[variant],
      sizes[size],
      className
    )
  );
</script>

<span class={classes}>
  {#if dot}
    <span class={cn('w-1.5 h-1.5 rounded-full', dotColors[variant])}></span>
  {/if}
  {#if children}{@render children()}{/if}
</span>
