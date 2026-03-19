export function formatNumber(n: number): string {
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(1) + 'M';
  if (n >= 1_000) return (n / 1_000).toFixed(1) + 'K';
  return n.toLocaleString();
}

export function formatCurrency(amount: number, currency: 'USD' | 'CNY'): string {
  if (currency === 'USD') return '$' + amount.toFixed(2);
  return '¥' + amount.toFixed(2);
}

export function formatPrice(pricePerMillion: number, currency: 'USD' | 'CNY'): string {
  const symbol = currency === 'USD' ? '$' : '¥';
  if (pricePerMillion === 0) return symbol + '0';
  if (pricePerMillion < 0.01) return symbol + pricePerMillion.toFixed(4);
  return symbol + pricePerMillion.toFixed(2);
}

export function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
}

export function formatContextWindow(n: number): string {
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(0) + 'M';
  if (n >= 1_000) return (n / 1_000).toFixed(0) + 'K';
  return n.toString();
}
