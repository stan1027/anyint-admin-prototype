<script lang="ts">
	import { mockCampaigns } from '$lib/stores/mock-data.js';
	import { toast } from '$lib/stores/toast.store.js';
	import { siteStore } from '$lib/stores/site.store.js';
	import { formatNumber, formatCurrency, formatDate } from '$lib/utils/format.js';
	import type { Campaign } from '$lib/types/index.js';

	const { localCurrency } = siteStore;

	let campaigns = $state<Campaign[]>([...mockCampaigns]);

	// Stats
	let totalCampaigns = $derived(campaigns.length);
	let completedCampaigns = $derived(campaigns.filter(c => c.status === 'completed').length);
	let totalCredits = $derived(campaigns.reduce((sum, c) => sum + c.totalAmount, 0));

	// Modal state
	let showCreateModal = $state(false);

	// Form
	let formCode = $state('');
	let formName = $state('');
	let formUserCount = $state(100);
	let formAmountPerUser = $state(5.00);
	let formDescription = $state('');

	function openCreate() {
		formCode = '';
		formName = '';
		formUserCount = 100;
		formAmountPerUser = 5.00;
		formDescription = '';
		showCreateModal = true;
	}

	function createCampaign() {
		if (!formCode.trim() || !formName.trim()) {
			toast.error('Campaign code and name are required');
			return;
		}
		const newCampaign: Campaign = {
			id: 'camp-' + Date.now(),
			campaignCode: formCode.toUpperCase(),
			campaignName: formName,
			userCount: formUserCount,
			actualUserCount: 0,
			amountPerUser: formAmountPerUser,
			totalAmount: formUserCount * formAmountPerUser,
			status: 'pending',
			description: formDescription,
			createdAt: new Date().toISOString(),
			users: []
		};
		campaigns = [...campaigns, newCampaign];
		toast.success(`Campaign "${formName}" created`);
		showCreateModal = false;
	}

	function statusColor(status: string) {
		switch (status) {
			case 'pending': return 'bg-yellow-100 text-yellow-700';
			case 'processing': return 'bg-blue-100 text-blue-700';
			case 'completed': return 'bg-green-100 text-green-700';
			case 'failed': return 'bg-red-100 text-red-700';
			default: return 'bg-gray-100 text-gray-600';
		}
	}
</script>

<div class="space-y-6 animate-fade-in">
	<!-- Header -->
	<div class="flex items-center justify-between">
		<div>
			<h1 class="text-2xl font-bold text-gray-900">Batch Campaigns</h1>
			<p class="text-sm text-gray-500 mt-1">Manage batch credit distribution campaigns</p>
		</div>
		<button onclick={openCreate} class="bg-primary-600 text-white hover:bg-primary-700 rounded-xl px-4 py-2 text-sm font-semibold transition-all">
			+ New Campaign
		</button>
	</div>

	<!-- Stats -->
	<div class="grid grid-cols-1 md:grid-cols-3 gap-4">
		<div class="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
			<div class="flex items-center gap-3 mb-2">
				<div class="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center">
					<svg class="w-5 h-5 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" /></svg>
				</div>
				<span class="text-xs font-medium text-gray-500">Total Campaigns</span>
			</div>
			<p class="text-2xl font-bold text-gray-900">{totalCampaigns}</p>
		</div>
		<div class="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
			<div class="flex items-center gap-3 mb-2">
				<div class="w-10 h-10 rounded-xl bg-green-50 flex items-center justify-center">
					<svg class="w-5 h-5 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
				</div>
				<span class="text-xs font-medium text-gray-500">Completed</span>
			</div>
			<p class="text-2xl font-bold text-green-600">{completedCampaigns}</p>
		</div>
		<div class="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
			<div class="flex items-center gap-3 mb-2">
				<div class="w-10 h-10 rounded-xl bg-amber-50 flex items-center justify-center">
					<svg class="w-5 h-5 text-amber-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8V7m0 10v1" /></svg>
				</div>
				<span class="text-xs font-medium text-gray-500">Total Credits Distributed</span>
			</div>
			<p class="text-2xl font-bold text-amber-600">{formatCurrency(totalCredits, $localCurrency)}</p>
		</div>
	</div>

	<!-- Table -->
	<div class="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
		<div class="overflow-x-auto">
			<table class="table">
				<thead>
					<tr>
						<th>Code</th>
						<th>Name</th>
						<th>Target Users</th>
						<th>Actual Users</th>
						<th>Amount/User</th>
						<th>Total</th>
						<th>Status</th>
						<th>Actions</th>
					</tr>
				</thead>
				<tbody>
					{#each campaigns as campaign (campaign.id)}
						<tr class="cursor-pointer" onclick={() => window.location.href = `/batch-campaigns/${campaign.id}/users`}>
							<td><span class="font-mono text-xs font-semibold text-primary-600">{campaign.campaignCode}</span></td>
							<td class="font-medium">{campaign.campaignName}</td>
							<td>{formatNumber(campaign.userCount)}</td>
							<td>{formatNumber(campaign.actualUserCount)}</td>
							<td>{formatCurrency(campaign.amountPerUser, $localCurrency)}</td>
							<td class="font-semibold">{formatCurrency(campaign.totalAmount, $localCurrency)}</td>
							<td>
								<span class="px-2 py-0.5 rounded-full text-xs font-semibold {statusColor(campaign.status)}">
									{campaign.status}
								</span>
							</td>
							<td>
								<a href="/batch-campaigns/{campaign.id}/users" class="text-primary-600 hover:text-primary-700 text-sm font-medium" onclick={(e) => e.stopPropagation()}>
									View Users
								</a>
							</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	</div>
</div>

<!-- Create Modal -->
{#if showCreateModal}
	<div class="fixed inset-0 z-50 flex items-center justify-center p-4" onclick={() => showCreateModal = false}>
		<div class="modal-overlay absolute inset-0"></div>
		<div class="modal-content relative max-w-lg w-full p-6" onclick={(e) => e.stopPropagation()}>
			<h2 class="text-lg font-bold text-gray-900 mb-4">Create Campaign</h2>
			<div class="space-y-4">
				<div class="grid grid-cols-2 gap-4">
					<div>
						<label class="block text-sm font-medium text-gray-700 mb-1">Campaign Code</label>
						<input type="text" bind:value={formCode} class="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 uppercase" placeholder="e.g. WELCOME2026" />
					</div>
					<div>
						<label class="block text-sm font-medium text-gray-700 mb-1">Campaign Name</label>
						<input type="text" bind:value={formName} class="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-500" placeholder="e.g. Welcome Bonus" />
					</div>
				</div>
				<div class="grid grid-cols-2 gap-4">
					<div>
						<label class="block text-sm font-medium text-gray-700 mb-1">Target User Count</label>
						<input type="number" bind:value={formUserCount} min="1" class="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-500" />
					</div>
					<div>
						<label class="block text-sm font-medium text-gray-700 mb-1">Amount per User</label>
						<input type="number" step="0.01" bind:value={formAmountPerUser} min="0.01" class="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-500" />
					</div>
				</div>
				<div>
					<label class="block text-sm font-medium text-gray-700 mb-1">Description</label>
					<textarea bind:value={formDescription} rows={3} class="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 resize-none" placeholder="Campaign description"></textarea>
				</div>
				<div class="p-3 bg-gray-50 rounded-xl">
					<p class="text-sm text-gray-600">Estimated Total: <strong>{formatCurrency(formUserCount * formAmountPerUser, $localCurrency)}</strong></p>
				</div>
			</div>
			<div class="flex justify-end gap-3 mt-6">
				<button onclick={() => showCreateModal = false} class="bg-white text-gray-700 border border-gray-200 hover:bg-gray-50 rounded-xl px-4 py-2 text-sm font-semibold">Cancel</button>
				<button onclick={createCampaign} class="bg-primary-600 text-white hover:bg-primary-700 rounded-xl px-4 py-2 text-sm font-semibold">Create</button>
			</div>
		</div>
	</div>
{/if}
