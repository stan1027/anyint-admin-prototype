<script lang="ts">
  import { cn } from '$lib/utils/cn.js';

  interface Props {
    currentPage?: number;
    totalPages?: number;
    total?: number;
    pageSize?: number;
    onPageChange?: (page: number) => void;
  }

  let {
    currentPage = 1,
    totalPages = 1,
    total = 0,
    pageSize = 10,
    onPageChange,
  }: Props = $props();

  let showStart = $derived(Math.min((currentPage - 1) * pageSize + 1, total));
  let showEnd = $derived(Math.min(currentPage * pageSize, total));

  let pages = $derived.by(() => {
    const result: (number | '...')[] = [];
    if (totalPages <= 7) {
      for (let i = 1; i <= totalPages; i++) result.push(i);
      return result;
    }
    result.push(1);
    if (currentPage > 3) result.push('...');
    const start = Math.max(2, currentPage - 1);
    const end = Math.min(totalPages - 1, currentPage + 1);
    for (let i = start; i <= end; i++) result.push(i);
    if (currentPage < totalPages - 2) result.push('...');
    result.push(totalPages);
    return result;
  });

  function goTo(page: number) {
    if (page >= 1 && page <= totalPages && page !== currentPage) {
      onPageChange?.(page);
    }
  }
</script>

<div class="flex items-center justify-between px-1 py-3">
  <p class="text-sm text-gray-600">
    Showing <span class="font-medium">{showStart}</span> to <span class="font-medium">{showEnd}</span> of <span class="font-medium">{total}</span> results
  </p>
  <div class="flex items-center gap-1">
    <button
      type="button"
      class="px-3 py-1.5 text-sm rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
      disabled={currentPage <= 1}
      onclick={() => goTo(currentPage - 1)}
    >
      Previous
    </button>
    {#each pages as page}
      {#if page === '...'}
        <span class="px-2 py-1.5 text-sm text-gray-400">...</span>
      {:else}
        <button
          type="button"
          class={cn(
            'px-3 py-1.5 text-sm rounded-lg border transition-colors',
            currentPage === page
              ? 'bg-primary-50 border-primary-500 text-primary-600 font-medium'
              : 'border-gray-200 text-gray-600 hover:bg-gray-50'
          )}
          onclick={() => goTo(page as number)}
        >
          {page}
        </button>
      {/if}
    {/each}
    <button
      type="button"
      class="px-3 py-1.5 text-sm rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
      disabled={currentPage >= totalPages}
      onclick={() => goTo(currentPage + 1)}
    >
      Next
    </button>
  </div>
</div>
