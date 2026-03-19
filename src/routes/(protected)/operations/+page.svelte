<script lang="ts">
	import { mockOperations } from '$lib/stores/mock-data.js';
	import { toast } from '$lib/stores/toast.store.js';
	import { siteStore } from '$lib/stores/site.store.js';
	import { formatPrice } from '$lib/utils/format.js';
	import type { Operation } from '$lib/types/index.js';

	const { localCurrency } = siteStore;

	let operations = $state<Operation[]>([...mockOperations]);

	// Stats
	let totalOps = $derived(operations.length);
	let activeOps = $derived(operations.filter(o => o.isActive).length);
	let freeOps = $derived(operations.filter(o => o.isFree).length);

	// Modal state
	let showModal = $state(false);
	let showDeleteConfirm = $state(false);
	let editingOp = $state<Operation | null>(null);
	let deleteTarget = $state<Operation | null>(null);

	// Form state
	let formOperationName = $state('');
	let formDisplayName = $state('');
	let formProvider = $state('');
	let formCategory = $state('');
	let formBillingMode = $state<'per_request' | 'token_based' | 'duration_based'>('per_request');
	let formCost = $state(0);
	let formIsActive = $state(true);
	let formIsFree = $state(false);

	const categories = ['chat', 'image_processing', 'audio_processing', 'video_generation', 'embedding', 'query', 'vision'];
	const billingModes = ['per_request', 'token_based', 'duration_based'];

	function openCreate() {
		editingOp = null;
		formOperationName = '';
		formDisplayName = '';
		formProvider = '';
		formCategory = categories[0];
		formBillingMode = 'per_request';
		formCost = 0;
		formIsActive = true;
		formIsFree = false;
		showModal = true;
	}

	function openEdit(op: Operation) {
		editingOp = op;
		formOperationName = op.operationName;
		formDisplayName = op.displayName;
		formProvider = op.provider;
		formCategory = op.category;
		formBillingMode = op.billingMode;
		formCost = op.costPerRequest;
		formIsActive = op.isActive;
		formIsFree = op.isFree;
		showModal = true;
	}

	function saveOperation() {
		if (!formOperationName.trim() || !formDisplayName.trim()) {
			toast.error('Operation name and display name are required');
			return;
		}
		if (editingOp) {
			operations = operations.map(o =>
				o.id === editingOp!.id
					? { ...o, operationName: formOperationName, displayName: formDisplayName, provider: formProvider, category: formCategory, billingMode: formBillingMode, costPerRequest: formCost, isActive: formIsActive, isFree: formIsFree }
					: o
			);
			toast.success(`Operation "${formDisplayName}" updated`);
		} else {
			const newOp: Operation = {
				id: 'op-' + Date.now(),
				operationName: formOperationName,
				displayName: formDisplayName,
				provider: formProvider,
				category: formCategory,
				billingMode: formBillingMode,
				costPerRequest: formCost,
				isActive: formIsActive,
				isFree: formIsFree
			};
			operations = [...operations, newOp];
			toast.success(`Operation "${formDisplayName}" created`);
		}
		showModal = false;
	}

	function toggleActive(op: Operation) {
		operations = operations.map(o =>
			o.id === op.id ? { ...o, isActive: !o.isActive } : o
		);
		toast.info(`${op.displayName} ${!op.isActive ? 'activated' : 'deactivated'}`);
	}

	function confirmDelete(op: Operation) {
		deleteTarget = op;
		showDeleteConfirm = true;
	}

	function executeDelete() {
		if (deleteTarget) {
			operations = operations.filter(o => o.id !== deleteTarget!.id);
			toast.success(`Operation "${deleteTarget.displayName}" deleted`);
		}
		showDeleteConfirm = false;
		deleteTarget = null;
	}

	function billingModeLabel(mode: string) {
		return mode.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
	}
</script>

<div class="space-y-6 animate-fade-in">
	<!-- Header -->
	<div class="flex items-center justify-between">
		<div>
			<h1 class="text-2xl font-bold text-gray-900">Operations</h1>
			<p class="text-sm text-gray-500 mt-1">Configure billing for non-model operations</p>
		</div>
		<button onclick={openCreate} class="bg-primary-600 text-white hover:bg-primary-700 rounded-xl px-4 py-2 text-sm font-semibold transition-all">
			+ Add Operation
		</button>
	</div>

	<!-- Stats -->
	<div class="grid grid-cols-1 md:grid-cols-3 gap-4">
		<div class="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
			<div class="flex items-center gap-3 mb-2">
				<div class="w-10 h-10 rounded-xl bg-violet-50 flex items-center justify-center">
					<svg class="w-5 h-5 text-violet-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
				</div>
				<span class="text-xs font-medium text-gray-500">Total Operations</span>
			</div>
			<p class="text-2xl font-bold text-gray-900">{totalOps}</p>
		</div>
		<div class="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
			<div class="flex items-center gap-3 mb-2">
				<div class="w-10 h-10 rounded-xl bg-green-50 flex items-center justify-center">
					<svg class="w-5 h-5 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" /></svg>
				</div>
				<span class="text-xs font-medium text-gray-500">Active</span>
			</div>
			<p class="text-2xl font-bold text-green-600">{activeOps}</p>
		</div>
		<div class="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
			<div class="flex items-center gap-3 mb-2">
				<div class="w-10 h-10 rounded-xl bg-amber-50 flex items-center justify-center">
					<svg class="w-5 h-5 text-amber-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8V7m0 10v1" /></svg>
				</div>
				<span class="text-xs font-medium text-gray-500">Free</span>
			</div>
			<p class="text-2xl font-bold text-amber-600">{freeOps}</p>
		</div>
	</div>

	<!-- Table -->
	<div class="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
		<div class="overflow-x-auto">
			<table class="table">
				<thead>
					<tr>
						<th>Operation Name</th>
						<th>Display Name</th>
						<th>Provider</th>
						<th>Category</th>
						<th>Billing Mode</th>
						<th>Cost</th>
						<th>Status</th>
						<th>Actions</th>
					</tr>
				</thead>
				<tbody>
					{#each operations as op (op.id)}
						<tr>
							<td class="font-mono text-xs">{op.operationName}</td>
							<td class="font-medium">{op.displayName}</td>
							<td><span class="text-xs text-gray-500">{op.provider}</span></td>
							<td><span class="px-2 py-0.5 rounded-full text-xs font-semibold bg-gray-100 text-gray-600">{op.category}</span></td>
							<td><span class="text-xs">{billingModeLabel(op.billingMode)}</span></td>
							<td class="font-semibold">{op.isFree ? 'Free' : formatPrice(op.costPerRequest, $localCurrency)}</td>
							<td>
								<button
									onclick={() => toggleActive(op)}
									class="relative inline-flex h-5 w-9 items-center rounded-full transition-colors cursor-pointer {op.isActive ? 'bg-green-500' : 'bg-gray-300'}"
								>
									<span class="inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform {op.isActive ? 'translate-x-4.5' : 'translate-x-0.5'}"></span>
								</button>
							</td>
							<td>
								<div class="flex items-center gap-2">
									<button onclick={() => openEdit(op)} class="text-primary-600 hover:text-primary-700 text-sm font-medium">Edit</button>
									<button onclick={() => confirmDelete(op)} class="text-red-600 hover:text-red-700 text-sm font-medium">Delete</button>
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
			<h2 class="text-lg font-bold text-gray-900 mb-4">{editingOp ? 'Edit Operation' : 'Create Operation'}</h2>
			<div class="space-y-4">
				<div class="grid grid-cols-2 gap-4">
					<div>
						<label class="block text-sm font-medium text-gray-700 mb-1">Operation Name</label>
						<input type="text" bind:value={formOperationName} class="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-500" placeholder="e.g. web_search" />
					</div>
					<div>
						<label class="block text-sm font-medium text-gray-700 mb-1">Display Name</label>
						<input type="text" bind:value={formDisplayName} class="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-500" placeholder="e.g. Web Search" />
					</div>
				</div>
				<div class="grid grid-cols-2 gap-4">
					<div>
						<label class="block text-sm font-medium text-gray-700 mb-1">Provider</label>
						<input type="text" bind:value={formProvider} class="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-500" placeholder="e.g. openai" />
					</div>
					<div>
						<label class="block text-sm font-medium text-gray-700 mb-1">Category</label>
						<select bind:value={formCategory} class="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-500">
							{#each categories as cat}
								<option value={cat}>{cat.replace(/_/g, ' ')}</option>
							{/each}
						</select>
					</div>
				</div>
				<div class="grid grid-cols-2 gap-4">
					<div>
						<label class="block text-sm font-medium text-gray-700 mb-1">Billing Mode</label>
						<select bind:value={formBillingMode} class="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-500">
							{#each billingModes as mode}
								<option value={mode}>{billingModeLabel(mode)}</option>
							{/each}
						</select>
					</div>
					<div>
						<label class="block text-sm font-medium text-gray-700 mb-1">Cost per Unit</label>
						<input type="number" step="0.001" bind:value={formCost} class="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-500" />
					</div>
				</div>
				<div class="flex items-center gap-6">
					<div class="flex items-center gap-3">
						<label class="text-sm font-medium text-gray-700">Active</label>
						<button type="button" onclick={() => formIsActive = !formIsActive}
							class="relative inline-flex h-6 w-11 items-center rounded-full transition-colors {formIsActive ? 'bg-primary-600' : 'bg-gray-300'}">
							<span class="inline-block h-4 w-4 transform rounded-full bg-white transition-transform {formIsActive ? 'translate-x-6' : 'translate-x-1'}"></span>
						</button>
					</div>
					<div class="flex items-center gap-3">
						<label class="text-sm font-medium text-gray-700">Free</label>
						<button type="button" onclick={() => formIsFree = !formIsFree}
							class="relative inline-flex h-6 w-11 items-center rounded-full transition-colors {formIsFree ? 'bg-primary-600' : 'bg-gray-300'}">
							<span class="inline-block h-4 w-4 transform rounded-full bg-white transition-transform {formIsFree ? 'translate-x-6' : 'translate-x-1'}"></span>
						</button>
					</div>
				</div>
			</div>
			<div class="flex justify-end gap-3 mt-6">
				<button onclick={() => showModal = false} class="bg-white text-gray-700 border border-gray-200 hover:bg-gray-50 rounded-xl px-4 py-2 text-sm font-semibold">Cancel</button>
				<button onclick={saveOperation} class="bg-primary-600 text-white hover:bg-primary-700 rounded-xl px-4 py-2 text-sm font-semibold">
					{editingOp ? 'Update' : 'Create'}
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
			<h2 class="text-lg font-bold text-gray-900 mb-2">Delete Operation</h2>
			<p class="text-sm text-gray-600 mb-6">Are you sure you want to delete "<strong>{deleteTarget?.displayName}</strong>"?</p>
			<div class="flex justify-end gap-3">
				<button onclick={() => showDeleteConfirm = false} class="bg-white text-gray-700 border border-gray-200 hover:bg-gray-50 rounded-xl px-4 py-2 text-sm font-semibold">Cancel</button>
				<button onclick={executeDelete} class="bg-red-600 text-white hover:bg-red-700 rounded-xl px-4 py-2 text-sm font-semibold">Delete</button>
			</div>
		</div>
	</div>
{/if}
