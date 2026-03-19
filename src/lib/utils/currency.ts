export function convertPrice(price: number, from: 'USD' | 'CNY', to: 'USD' | 'CNY', rate: number): number {
  if (from === to) return price;
  if (from === 'USD' && to === 'CNY') return Math.round(price * rate * 100) / 100;
  return Math.round((price / rate) * 100) / 100;
}

export function getLocalCurrency(site: 'domestic' | 'overseas'): 'USD' | 'CNY' {
  return site === 'domestic' ? 'CNY' : 'USD';
}
