<script lang="ts">
  interface Props {
    originalPrice: number;
    originalCurrency: 'USD' | 'CNY';
    exchangeRate: number;
    showConverted?: boolean;
  }

  let {
    originalPrice,
    originalCurrency,
    exchangeRate,
    showConverted = true,
  }: Props = $props();

  const symbols: Record<string, string> = { USD: '$', CNY: '¥' };
  let targetCurrency = $derived(originalCurrency === 'USD' ? 'CNY' : 'USD');
  let convertedPrice = $derived(
    originalCurrency === 'USD'
      ? originalPrice * exchangeRate
      : originalPrice / exchangeRate
  );
  let isFree = $derived(originalPrice === 0);
</script>

<div class="inline-flex flex-col">
  {#if isFree}
    <span class="text-sm font-bold text-emerald-600">Free</span>
  {:else}
    <span class="text-sm font-bold text-gray-900">
      {symbols[originalCurrency]}{originalPrice.toFixed(4)}
    </span>
    {#if showConverted}
      <span class="text-xs text-gray-400">
        ~{symbols[targetCurrency]}{convertedPrice.toFixed(4)}
      </span>
    {/if}
  {/if}
</div>
