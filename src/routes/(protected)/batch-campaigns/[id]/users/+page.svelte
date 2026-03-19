<script lang="ts">
	import { page } from '$app/stores';
	import { mockCampaigns } from '$lib/stores/mock-data.js';
	import { siteStore } from '$lib/stores/site.store.js';
	import { formatNumber, formatCurrency } from '$lib/utils/format.js';
	import type { Campaign, CampaignUser } from '$lib/types/index.js';

	const { localCurrency } = siteStore;

	let campaignId = $derived($page.params.id);

	let campaign = $derived<Campaign | undefined>(
		mockCampaigns.find(c => c.id === campaignId)
	);

	let users = $derived<CampaignUser[]>(campaign?.users || []);
	let totalUsers = $derived(users.length);
	let totalAmount = $derived(users.reduce((sum, u) => sum + u.amount, 0));
	let avgAmount = $derived(totalUsers > 0 ? totalAmount / totalUsers : 0);
</script>

<div class="space-y-6 animate-fade-in">
	<!-- Header -->
	<div class="flex items-center gap-4">
		<a href="/batch-campaigns" class="p-2 rounded-xl hover:bg-gray-100 text-gray-500 hover:text-gray-700 transition-all">
			<svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M15 19l-7-7 7-7" /></svg>
		</a>
		<div>
			{#if campaign}
				<h1 class="text-2xl font-bold text-gray-900">{campaign.campaignName}</h1>
				<p class="text-sm text-gray-500 mt-1">
					Campaign Code: <span class="font-mono font-semibold text-primary-600">{campaign.campaignCode}</span>
					<span class="mx-2 text-gray-300">|</span>
					Status: <span class="px-2 py-0.5 rounded-full text-xs font-semibold
						{campaign.status === 'completed' ? 'bg-green-100 text-green-700' :
						 campaign.status === 'processing' ? 'bg-blue-100 text-blue-700' :
						 campaign.status === 'pending' ? 'bg-yellow-100 text-yellow-700' :
						 'bg-red-100 text-red-700'}">
						{campaign.status}
					</span>
				</p>
			{:else}
				<h1 class="text-2xl font-bold text-gray-900">Campaign Not Found</h1>
				<p class="text-sm text-gray-500 mt-1">No campaign found with ID: {campaignId}</p>
			{/if}
		</div>
	</div>

	{#if campaign}
		<!-- Stats -->
		<div class="grid grid-cols-1 md:grid-cols-3 gap-4">
			<div class="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
				<div class="flex items-center gap-3 mb-2">
					<div class="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center">
						<svg class="w-5 h-5 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
					</div>
					<span class="text-xs font-medium text-gray-500">Total Users</span>
				</div>
				<p class="text-2xl font-bold text-gray-900">{totalUsers}</p>
			</div>
			<div class="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
				<div class="flex items-center gap-3 mb-2">
					<div class="w-10 h-10 rounded-xl bg-green-50 flex items-center justify-center">
						<svg class="w-5 h-5 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8V7m0 10v1m9-9a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
					</div>
					<span class="text-xs font-medium text-gray-500">Total Amount</span>
				</div>
				<p class="text-2xl font-bold text-green-600">{formatCurrency(totalAmount, $localCurrency)}</p>
			</div>
			<div class="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
				<div class="flex items-center gap-3 mb-2">
					<div class="w-10 h-10 rounded-xl bg-violet-50 flex items-center justify-center">
						<svg class="w-5 h-5 text-violet-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z" /></svg>
					</div>
					<span class="text-xs font-medium text-gray-500">Average Amount</span>
				</div>
				<p class="text-2xl font-bold text-violet-600">{formatCurrency(avgAmount, $localCurrency)}</p>
			</div>
		</div>

		<!-- Users Table -->
		<div class="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
			{#if users.length > 0}
				<div class="overflow-x-auto">
					<table class="table">
						<thead>
							<tr>
								<th>User ID</th>
								<th>Username</th>
								<th>Email</th>
								<th>Amount</th>
								<th>Balance Before</th>
								<th>Balance After</th>
							</tr>
						</thead>
						<tbody>
							{#each users as user}
								<tr>
									<td><span class="font-mono text-xs">{user.userId}</span></td>
									<td class="font-medium">{user.username}</td>
									<td class="text-gray-500">{user.email}</td>
									<td class="font-semibold text-green-600">+{formatCurrency(user.amount, $localCurrency)}</td>
									<td>{formatCurrency(user.balanceBefore, $localCurrency)}</td>
									<td class="font-semibold">{formatCurrency(user.balanceAfter, $localCurrency)}</td>
								</tr>
							{/each}
						</tbody>
					</table>
				</div>
			{:else}
				<div class="empty-state">
					<svg class="w-12 h-12 text-gray-300 mx-auto mb-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.5"><path stroke-linecap="round" stroke-linejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
					<p class="text-sm text-gray-500">No users have been processed for this campaign yet.</p>
				</div>
			{/if}
		</div>
	{/if}
</div>
