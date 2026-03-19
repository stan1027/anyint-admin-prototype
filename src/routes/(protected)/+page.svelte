<script lang="ts">
	import { siteStore } from '$lib/stores/site.store.js';
	import { modelsStore } from '$lib/stores/models.store.js';
	import { formatNumber, formatCurrency } from '$lib/utils/format.js';

	const { localCurrency } = siteStore;

	// Mock dashboard stats
	const stats = {
		totalUsers: 15420,
		activeUsers: 3856,
		totalTokens: 892_500_000,
		totalRevenue: 48520.75,
		totalRequests: 2_145_670,
		userGrowth: 12.5,
		tokenGrowth: 28.3,
		revenueGrowth: 15.8,
		requestGrowth: 22.1,
	};

	// Revenue by provider mock data
	const revenueByProvider = [
		{ provider: 'OpenAI', revenue: 18500, color: '#10b981' },
		{ provider: 'Anthropic', revenue: 12300, color: '#8b5cf6' },
		{ provider: 'Google', revenue: 8200, color: '#3b82f6' },
		{ provider: 'DeepSeek', revenue: 5100, color: '#f59e0b' },
		{ provider: 'Alibaba', revenue: 2400, color: '#ef4444' },
		{ provider: 'Others', revenue: 2020, color: '#6b7280' },
	];

	// Top models by usage
	const topModels = [
		{ name: 'gpt-4o', requests: 456_200, tokens: 285_000_000 },
		{ name: 'claude-sonnet-4', requests: 312_400, tokens: 198_000_000 },
		{ name: 'deepseek-r1', requests: 234_100, tokens: 156_000_000 },
		{ name: 'gemini-2.0-flash', requests: 198_700, tokens: 89_000_000 },
		{ name: 'gpt-4o-mini', requests: 178_300, tokens: 67_000_000 },
	];

	// Recent activity
	const recentActivity = [
		{ time: '5 min ago', action: 'New user registered', detail: 'alice@dev.com' },
		{ time: '12 min ago', action: 'Model price updated', detail: 'gpt-4o input: $3.00 → $2.50' },
		{ time: '1 hour ago', action: 'Campaign completed', detail: 'SPRING2025 - 98 users credited' },
		{ time: '2 hours ago', action: 'Batch import', detail: '15 CNY models imported' },
		{ time: '3 hours ago', action: 'Exchange rate updated', detail: '7.20 → 7.25' },
	];
</script>

<div class="space-y-6 animate-fade-in">
	<!-- Header -->
	<div>
		<h1 class="text-2xl font-bold text-gray-900">Dashboard</h1>
		<p class="text-sm text-gray-500 mt-1">Overview of your platform metrics</p>
	</div>

	<!-- Stats Cards -->
	<div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
		<!-- Total Users -->
		<div class="relative overflow-hidden bg-white rounded-2xl border border-gray-100 p-5 shadow-sm hover:shadow-md transition-all">
			<div class="absolute -top-4 -right-4 w-20 h-20 rounded-full bg-blue-500/10 blur-xl"></div>
			<div class="flex items-center gap-3 mb-3">
				<div class="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center">
					<svg class="w-5 h-5 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
				</div>
				<span class="text-xs font-medium text-gray-500">Total Users</span>
			</div>
			<p class="text-2xl font-bold text-gray-900">{formatNumber(stats.totalUsers)}</p>
			<p class="text-xs mt-1"><span class="text-green-600 font-semibold">+{stats.userGrowth}%</span> <span class="text-gray-400">vs last month</span></p>
		</div>

		<!-- Active Users -->
		<div class="relative overflow-hidden bg-white rounded-2xl border border-gray-100 p-5 shadow-sm hover:shadow-md transition-all">
			<div class="absolute -top-4 -right-4 w-20 h-20 rounded-full bg-emerald-500/10 blur-xl"></div>
			<div class="flex items-center gap-3 mb-3">
				<div class="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center">
					<svg class="w-5 h-5 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M5.121 17.804A13.937 13.937 0 0112 16c2.5 0 4.847.655 6.879 1.804M15 10a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
				</div>
				<span class="text-xs font-medium text-gray-500">Active Users</span>
			</div>
			<p class="text-2xl font-bold text-gray-900">{formatNumber(stats.activeUsers)}</p>
			<p class="text-xs mt-1"><span class="text-green-600 font-semibold">+8.2%</span> <span class="text-gray-400">vs last month</span></p>
		</div>

		<!-- Total Tokens -->
		<div class="relative overflow-hidden bg-white rounded-2xl border border-gray-100 p-5 shadow-sm hover:shadow-md transition-all">
			<div class="absolute -top-4 -right-4 w-20 h-20 rounded-full bg-violet-500/10 blur-xl"></div>
			<div class="flex items-center gap-3 mb-3">
				<div class="w-10 h-10 rounded-xl bg-violet-50 flex items-center justify-center">
					<svg class="w-5 h-5 text-violet-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M9 3v2m6-2v2M9 19v2m6-2v2M5 9H3m2 6H3m18-6h-2m2 6h-2M7 19h10a2 2 0 002-2V7a2 2 0 00-2-2H7a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>
				</div>
				<span class="text-xs font-medium text-gray-500">Total Tokens</span>
			</div>
			<p class="text-2xl font-bold text-gray-900">{formatNumber(stats.totalTokens)}</p>
			<p class="text-xs mt-1"><span class="text-green-600 font-semibold">+{stats.tokenGrowth}%</span> <span class="text-gray-400">vs last month</span></p>
		</div>

		<!-- Revenue -->
		<div class="relative overflow-hidden bg-white rounded-2xl border border-gray-100 p-5 shadow-sm hover:shadow-md transition-all">
			<div class="absolute -top-4 -right-4 w-20 h-20 rounded-full bg-amber-500/10 blur-xl"></div>
			<div class="flex items-center gap-3 mb-3">
				<div class="w-10 h-10 rounded-xl bg-amber-50 flex items-center justify-center">
					<svg class="w-5 h-5 text-amber-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
				</div>
				<span class="text-xs font-medium text-gray-500">Revenue</span>
			</div>
			<p class="text-2xl font-bold text-gray-900">{formatCurrency(stats.totalRevenue, $localCurrency)}</p>
			<p class="text-xs mt-1"><span class="text-green-600 font-semibold">+{stats.revenueGrowth}%</span> <span class="text-gray-400">vs last month</span></p>
		</div>

		<!-- Total Requests -->
		<div class="relative overflow-hidden bg-white rounded-2xl border border-gray-100 p-5 shadow-sm hover:shadow-md transition-all">
			<div class="absolute -top-4 -right-4 w-20 h-20 rounded-full bg-rose-500/10 blur-xl"></div>
			<div class="flex items-center gap-3 mb-3">
				<div class="w-10 h-10 rounded-xl bg-rose-50 flex items-center justify-center">
					<svg class="w-5 h-5 text-rose-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" /></svg>
				</div>
				<span class="text-xs font-medium text-gray-500">Requests</span>
			</div>
			<p class="text-2xl font-bold text-gray-900">{formatNumber(stats.totalRequests)}</p>
			<p class="text-xs mt-1"><span class="text-green-600 font-semibold">+{stats.requestGrowth}%</span> <span class="text-gray-400">vs last month</span></p>
		</div>
	</div>

	<div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
		<!-- Revenue by Provider -->
		<div class="lg:col-span-2 bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
			<h3 class="text-sm font-semibold text-gray-900 mb-4">Revenue by Provider</h3>
			<div class="space-y-3">
				{#each revenueByProvider as item}
					{@const maxRevenue = revenueByProvider[0].revenue}
					<div class="flex items-center gap-3">
						<span class="text-xs text-gray-600 w-20 shrink-0">{item.provider}</span>
						<div class="flex-1 h-7 bg-gray-50 rounded-lg overflow-hidden relative">
							<div
								class="h-full rounded-lg transition-all duration-500"
								style="width: {(item.revenue / maxRevenue * 100)}%; background-color: {item.color}20; border: 1px solid {item.color}40;"
							>
								<div
									class="h-full rounded-lg opacity-80"
									style="width: 100%; background: linear-gradient(90deg, {item.color}60, {item.color}30);"
								></div>
							</div>
						</div>
						<span class="text-xs font-semibold text-gray-900 w-16 text-right">{formatCurrency(item.revenue, $localCurrency)}</span>
					</div>
				{/each}
			</div>
		</div>

		<!-- Recent Activity -->
		<div class="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
			<h3 class="text-sm font-semibold text-gray-900 mb-4">Recent Activity</h3>
			<div class="space-y-4">
				{#each recentActivity as activity}
					<div class="flex gap-3">
						<div class="w-2 h-2 rounded-full bg-primary-400 mt-1.5 shrink-0"></div>
						<div>
							<p class="text-sm text-gray-900">{activity.action}</p>
							<p class="text-xs text-gray-500">{activity.detail}</p>
							<p class="text-xs text-gray-400 mt-0.5">{activity.time}</p>
						</div>
					</div>
				{/each}
			</div>
		</div>
	</div>

	<!-- Top Models -->
	<div class="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
		<h3 class="text-sm font-semibold text-gray-900 mb-4">Top Models by Usage</h3>
		<div class="overflow-x-auto">
			<table class="table">
				<thead>
					<tr>
						<th>Rank</th>
						<th>Model</th>
						<th>Requests</th>
						<th>Tokens</th>
						<th>Usage</th>
					</tr>
				</thead>
				<tbody>
					{#each topModels as model, i}
						{@const maxReq = topModels[0].requests}
						<tr>
							<td>
								<span class="inline-flex items-center justify-center w-6 h-6 rounded-full text-xs font-bold
									{i === 0 ? 'bg-amber-100 text-amber-700' : i === 1 ? 'bg-gray-100 text-gray-700' : i === 2 ? 'bg-orange-100 text-orange-700' : 'bg-gray-50 text-gray-500'}">
									{i + 1}
								</span>
							</td>
							<td class="font-medium">{model.name}</td>
							<td>{formatNumber(model.requests)}</td>
							<td>{formatNumber(model.tokens)}</td>
							<td>
								<div class="w-32 h-2 bg-gray-100 rounded-full overflow-hidden">
									<div class="h-full bg-gradient-to-r from-primary-500 to-primary-400 rounded-full" style="width: {(model.requests / maxReq * 100)}%"></div>
								</div>
							</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	</div>
</div>
