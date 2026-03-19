<script lang="ts">
  interface Props {
    currency: 'USD' | 'CNY';
  }

  let { currency }: Props = $props();

  const config: Record<string, { symbol: string; label: string; classes: string }> = {
    USD: {
      symbol: '$',
      label: 'USD',
      classes: 'bg-gradient-to-r from-blue-50 to-sky-50 text-blue-700 border border-blue-200/50',
    },
    CNY: {
      symbol: '¥',
      label: 'CNY',
      classes: 'bg-gradient-to-r from-red-50 to-orange-50 text-red-700 border border-red-200/50',
    },
  };

  let c = $derived(config[currency]);
</script>

<span class="inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium rounded-full {c.classes}">
  <span class="font-bold">{c.symbol}</span>
  {c.label}
</span>
