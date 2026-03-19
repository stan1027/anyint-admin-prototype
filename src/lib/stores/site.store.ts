import { writable, derived } from 'svelte/store';
import { browser } from '$app/environment';
import type { SiteType, OriginalCurrency } from '$lib/types/index.js';

function createSiteStore() {
  const site = writable<SiteType>(browser ? (localStorage.getItem('site_type') as SiteType || 'overseas') : 'overseas');
  const exchangeRate = writable<number>(browser ? parseFloat(localStorage.getItem('exchange_rate') || '7.25') : 7.25);

  const localCurrency = derived(site, ($site): OriginalCurrency => $site === 'domestic' ? 'CNY' : 'USD');
  const siteLabel = derived(site, ($site) => $site === 'domestic' ? '国内站' : '海外站');

  return {
    site,
    exchangeRate,
    localCurrency,
    siteLabel,
    setSite: (s: SiteType) => {
      site.set(s);
      if (browser) localStorage.setItem('site_type', s);
    },
    setExchangeRate: (rate: number) => {
      exchangeRate.set(rate);
      if (browser) localStorage.setItem('exchange_rate', rate.toString());
    }
  };
}

export const siteStore = createSiteStore();
