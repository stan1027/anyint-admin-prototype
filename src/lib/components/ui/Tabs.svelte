<script lang="ts">
  import { cn } from '$lib/utils/cn.js';

  interface Tab {
    value: string;
    label: string;
    count?: number;
  }

  interface Props {
    tabs?: Tab[];
    active?: string;
  }

  let {
    tabs = [],
    active = $bindable(''),
  }: Props = $props();
</script>

<div class="flex gap-1 p-1 bg-gray-100 rounded-xl">
  {#each tabs as tab}
    <button
      type="button"
      class={cn(
        'px-4 py-2 text-sm font-medium rounded-lg transition-all duration-200',
        active === tab.value
          ? 'bg-primary-600 text-white shadow-lg shadow-primary-500/30'
          : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
      )}
      onclick={() => active = tab.value}
    >
      {tab.label}
      {#if tab.count !== undefined}
        <span class={cn(
          'ml-1.5 px-1.5 py-0.5 text-xs rounded-full',
          active === tab.value
            ? 'bg-white/20 text-white'
            : 'bg-gray-200 text-gray-600'
        )}>
          {tab.count}
        </span>
      {/if}
    </button>
  {/each}
</div>
