<script lang="ts">
  import { cn } from '$lib/utils/cn.js';

  interface Props {
    site: 'domestic' | 'overseas';
    class?: string;
  }

  let { site, class: className }: Props = $props();

  const config: Record<string, { label: string; dot: string; bg: string }> = {
    domestic: {
      label: '国内站',
      dot: 'bg-red-500',
      bg: 'bg-red-50 text-red-700 border border-red-200/50',
    },
    overseas: {
      label: '海外站',
      dot: 'bg-blue-500',
      bg: 'bg-blue-50 text-blue-700 border border-blue-200/50',
    },
  };

  let c = $derived(config[site]);
</script>

<span class={cn('inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium rounded-full', c.bg, className)}>
  <span class="w-1.5 h-1.5 rounded-full {c.dot}"></span>
  {c.label}
</span>
