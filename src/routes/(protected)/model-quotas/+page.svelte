<script lang="ts">
	import { mockQuotas, mockModels } from '$lib/stores/mock-data.js';
	import { toast } from '$lib/stores/toast.store.js';
	import { formatNumber, formatDate } from '$lib/utils/format.js';
	import type { ModelQuota } from '$lib/types/index.js';

	let quotas = $state<ModelQuota[]>([...mockQuotas]);

	// Stats
	let totalQuotas = $derived(quotas.length);
	let activeQuotas = $derived(quotas.filter(q => q.isActive).length);
	let inactiveQuotas = $derived(quotas.filter(q => !q.isActive).length);

	// Modal state
	let showModal = $state(false);
	let showDeleteConfirm = $state(false);
	let editingQuota = $state<ModelQuota | null>(null);
	let deleteTarget = $state<ModelQuota | null>(null);

	// Form state
	let formModelName = $state('');
	let formDailyLimit = $state(100);
	let formIsActive = $state(true);
	let formDescription = $state('');

	// Available model names from mock data
	const availableModels = mockModels.map(m => m.modelName);

	function openCreate() {
		editingQuota = null;
		formModelName = availableModels[0] || '';
		formDailyLimit = 100;
		formIsActive = true;
		formDescription = '';
		showModal = true;
	}

	function openEdit(quota: ModelQuota) {
		editingQuota = quota;
		formModelName = quota.modelName;
		formDailyLimit = quota.dailyLimit;
		formIsActive = quota.isActive;
		formDescription = quota.description;
		showModal = true;
	}

	function saveQuota() {
		if (!formModelName || formDailyLimit <= 0) {
			toast.error('Please fill in all required fields');
			return;
		}
		if (editingQuota) {
			quotas = quotas.map(q =>
				q.id === editingQuota!.id
					? { ...q, modelName: formModelName, dailyLimit: formDailyLimit, isActive: formIsActive, description: formDescription }
					: q
			);
			toast.success(`Quota for ${formModelName} updated`);
		} else {
			const newQuota: ModelQuota = {
				id: 'q-' + Date.now(),
				modelName: formModelName,
				dailyLimit: formDailyLimit,
				currentUsage: 0,
				isActive: formIsActive,
				description: formDescription
			};
			quotas = [...quotas, newQuota];
			toast.success(`Quota for ${formModelName} created`);
		}
		showModal = false;
	}

	function confirmDelete(quota: ModelQuota) {
		deleteTarget = quota;
		showDeleteConfirm = true;
	}

	function executeDelete() {
		if (deleteTarget) {
			quotas = quotas.filter(q => q.id !== deleteTarget!.id);
			toast.success(`Quota for ${deleteTarget.modelName} deleted`);
		}
		showDeleteConfirm = false;
		deleteTarget = null;
	}
</script>

<div class="space-y-6 animate-fade-in">
	<!-- Header -->
	<div class="flex items-center justify-between">
		<div>
			<h1 class="text-2xl font-bold text-gray-900">Model Quotas</h1>
			<p class="text-sm text-gray-500 mt-1">Manage daily free quota limits for models</p>
		</div>
		<button onclick={openCreate} class="bg-primary-600 text-white hover:bg-primary-700 rounded-xl px-4 py-2 text-sm font-semibold transition-all">
			+ Add Quota
		</button>
	</div>

	<!-- Stats Cards -->
	<div class="grid grid-cols-1 md:grid-cols-3 gap-4">
		<div class="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
			<div class="flex items-center gap-3 mb-2">
				<div class="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center">
					<svg class="w-5 h-5 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M4 6h16M4 10h16M4 14h16M4 18h16" /></svg>
				</div>
				<span class="text-xs font-medium text-gray-500">Total Quotas</span>
			</div>
			<p class="text-2xl font-bold text-gray-900">{totalQuotas}</p>
		</div>
		<div class="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
			<div class="flex items-center gap-3 mb-2">
				<div class="w-10 h-10 rounded-xl bg-green-50 flex items-center justify-center">
					<svg class="w-5 h-5 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" /></svg>
				</div>
				<span class="text-xs font-medium text-gray-500">Active</span>
			</div>
			<p class="text-2xl font-bold text-green-600">{activeQuotas}</p>
		</div>
		<div class="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
			<div class="flex items-center gap-3 mb-2">
				<div class="w-10 h-10 rounded-xl bg-gray-100 flex items-center justify-center">
					<svg class="w-5 h-5 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" /></svg>
				</div>
				<span class="text-xs font-medium text-gray-500">Inactive</span>
			</div>
			<p class="text-2xl font-bold text-gray-500">{inactiveQuotas}</p>
		</div>
	</div>

	<!-- Table -->
	<div class="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
		<div class="overflow-x-auto">
			<table class="table">
				<thead>
					<tr>
						<th>Model Name</th>
						<th>Daily Limit</th>
						<th>Current Usage</th>
						<th>Status</th>
						<th>Actions</th>
					</tr>
				</thead>
				<tbody>
					{#each quotas as quota (quota.id)}
						{@const usagePct = quota.dailyLimit > 0 ? (quota.currentUsage / quota.dailyLimit) * 100 : 0}
						<tr>
							<td class="font-medium">{quota.modelName}</td>
							<td>{formatNumber(quota.dailyLimit)}</td>
							<td>
								<div class="flex items-center gap-3">
									<div class="w-32 h-2 bg-gray-100 rounded-full overflow-hidden">
										<div
											class="h-full rounded-full transition-all {usagePct > 90 ? 'bg-red-500' : usagePct > 70 ? 'bg-yellow-500' : 'bg-green-500'}"
											style="width: {Math.min(usagePct, 100)}%"
										></div>
									</div>
									<span class="text-xs text-gray-500">{quota.currentUsage}/{quota.dailyLimit}</span>
								</div>
							</td>
							<td>
								{#if quota.isActive}
									<span class="px-2 py-0.5 rounded-full text-xs font-semibold bg-green-100 text-green-700">Active</span>
								{:else}
									<span class="px-2 py-0.5 rounded-full text-xs font-semibold bg-gray-100 text-gray-600">Inactive</span>
								{/if}
							</td>
							<td>
								<div class="flex items-center gap-2">
									<button onclick={() => openEdit(quota)} class="text-primary-600 hover:text-primary-700 text-sm font-medium">Edit</button>
									<button onclick={() => confirmDelete(quota)} class="text-red-600 hover:text-red-700 text-sm font-medium">Delete</button>
								</div>
							</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	</div>
</div>

<!-- Create/Edit Modal -->
{#if showModal}
	<div class="fixed inset-0 z-50 flex items-center justify-center p-4" onclick={() => showModal = false}>
		<div class="modal-overlay absolute inset-0"></div>
		<div class="modal-content relative max-w-lg w-full p-6" onclick={(e) => e.stopPropagation()}>
			<h2 class="text-lg font-bold text-gray-900 mb-4">{editingQuota ? 'Edit Quota' : 'Create Quota'}</h2>
			<div class="space-y-4">
				<div>
					<label class="block text-sm font-medium text-gray-700 mb-1">Model Name</label>
					<select bind:value={formModelName} class="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500">
						{#each availableModels as model}
							<option value={model}>{model}</option>
						{/each}
					</select>
				</div>
				<div>
					<label class="block text-sm font-medium text-gray-700 mb-1">Daily Limit</label>
					<input type="number" bind:value={formDailyLimit} min="1" class="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500" />
				</div>
				<div class="flex items-center gap-3">
					<label class="text-sm font-medium text-gray-700">Active</label>
					<button
						type="button"
						onclick={() => formIsActive = !formIsActive}
						class="relative inline-flex h-6 w-11 items-center rounded-full transition-colors {formIsActive ? 'bg-primary-600' : 'bg-gray-300'}"
					>
						<span class="inline-block h-4 w-4 transform rounded-full bg-white transition-transform {formIsActive ? 'translate-x-6' : 'translate-x-1'}"></span>
					</button>
				</div>
				<div>
					<label class="block text-sm font-medium text-gray-700 mb-1">Description</label>
					<input type="text" bind:value={formDescription} class="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500" placeholder="Optional description" />
				</div>
			</div>
			<div class="flex justify-end gap-3 mt-6">
				<button onclick={() => showModal = false} class="bg-white text-gray-700 border border-gray-200 hover:bg-gray-50 rounded-xl px-4 py-2 text-sm font-semibold">Cancel</button>
				<button onclick={saveQuota} class="bg-primary-600 text-white hover:bg-primary-700 rounded-xl px-4 py-2 text-sm font-semibold">
					{editingQuota ? 'Update' : 'Create'}
				</button>
			</div>
		</div>
	</div>
{/if}

<!-- Delete Confirmation -->
{#if showDeleteConfirm}
	<div class="fixed inset-0 z-50 flex items-center justify-center p-4" onclick={() => showDeleteConfirm = false}>
		<div class="modal-overlay absolute inset-0"></div>
		<div class="modal-content relative max-w-sm w-full p-6" onclick={(e) => e.stopPropagation()}>
			<h2 class="text-lg font-bold text-gray-900 mb-2">Delete Quota</h2>
			<p class="text-sm text-gray-600 mb-6">Are you sure you want to delete the quota for <strong>{deleteTarget?.modelName}</strong>? This action cannot be undone.</p>
			<div class="flex justify-end gap-3">
				<button onclick={() => showDeleteConfirm = false} class="bg-white text-gray-700 border border-gray-200 hover:bg-gray-50 rounded-xl px-4 py-2 text-sm font-semibold">Cancel</button>
				<button onclick={executeDelete} class="bg-red-600 text-white hover:bg-red-700 rounded-xl px-4 py-2 text-sm font-semibold">Delete</button>
			</div>
		</div>
	</div>
{/if}
