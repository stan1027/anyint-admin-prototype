<script lang="ts">
	import { mockTemplates, mockModels } from '$lib/stores/mock-data.js';
	import { modelsStore } from '$lib/stores/models.store.js';
	import { toast } from '$lib/stores/toast.store.js';
	import { formatPrice } from '$lib/utils/format.js';
	import { siteStore } from '$lib/stores/site.store.js';
	import type { PriceTemplate } from '$lib/types/index.js';

	const { localCurrency } = siteStore;

	let templates = $state<PriceTemplate[]>([...mockTemplates]);
	let models = $state(mockModels);
	modelsStore.subscribe(v => { models = v; });

	// Modal state
	let showModal = $state(false);
	let showDeleteConfirm = $state(false);
	let showApplyModal = $state(false);
	let editingTemplate = $state<PriceTemplate | null>(null);
	let deleteTarget = $state<PriceTemplate | null>(null);
	let applyTarget = $state<PriceTemplate | null>(null);
	let selectedModelIds = $state<string[]>([]);

	// Form state
	let formName = $state('');
	let formDescription = $state('');
	let formInputPrice = $state(0);
	let formOutputPrice = $state(0);
	let formCachedReadPrice = $state(0);
	let formCachedWritePrice = $state(0);

	function openCreate() {
		editingTemplate = null;
		formName = '';
		formDescription = '';
		formInputPrice = 0;
		formOutputPrice = 0;
		formCachedReadPrice = 0;
		formCachedWritePrice = 0;
		showModal = true;
	}

	function openEdit(template: PriceTemplate) {
		editingTemplate = template;
		formName = template.name;
		formDescription = template.description;
		formInputPrice = template.inputPrice;
		formOutputPrice = template.outputPrice;
		formCachedReadPrice = template.cachedReadPrice;
		formCachedWritePrice = template.cachedWritePrice;
		showModal = true;
	}

	function saveTemplate() {
		if (!formName.trim()) {
			toast.error('Template name is required');
			return;
		}
		if (editingTemplate) {
			templates = templates.map(t =>
				t.id === editingTemplate!.id
					? { ...t, name: formName, description: formDescription, inputPrice: formInputPrice, outputPrice: formOutputPrice, cachedReadPrice: formCachedReadPrice, cachedWritePrice: formCachedWritePrice }
					: t
			);
			toast.success(`Template "${formName}" updated`);
		} else {
			const newTemplate: PriceTemplate = {
				id: 'tpl-' + Date.now(),
				name: formName,
				description: formDescription,
				inputPrice: formInputPrice,
				outputPrice: formOutputPrice,
				cachedReadPrice: formCachedReadPrice,
				cachedWritePrice: formCachedWritePrice,
				createdAt: new Date().toISOString()
			};
			templates = [...templates, newTemplate];
			toast.success(`Template "${formName}" created`);
		}
		showModal = false;
	}

	function confirmDelete(template: PriceTemplate) {
		deleteTarget = template;
		showDeleteConfirm = true;
	}

	function executeDelete() {
		if (deleteTarget) {
			templates = templates.filter(t => t.id !== deleteTarget!.id);
			toast.success(`Template "${deleteTarget.name}" deleted`);
		}
		showDeleteConfirm = false;
		deleteTarget = null;
	}

	function openApply(template: PriceTemplate) {
		applyTarget = template;
		selectedModelIds = [];
		showApplyModal = true;
	}

	function toggleModelSelection(id: string) {
		if (selectedModelIds.includes(id)) {
			selectedModelIds = selectedModelIds.filter(x => x !== id);
		} else {
			selectedModelIds = [...selectedModelIds, id];
		}
	}

	function applyTemplate() {
		if (!applyTarget || selectedModelIds.length === 0) {
			toast.error('Please select at least one model');
			return;
		}
		modelsStore.batchUpdateField(selectedModelIds, 'inputPrice', applyTarget.inputPrice);
		modelsStore.batchUpdateField(selectedModelIds, 'outputPrice', applyTarget.outputPrice);
		modelsStore.batchUpdateField(selectedModelIds, 'cachedReadPrice', applyTarget.cachedReadPrice);
		modelsStore.batchUpdateField(selectedModelIds, 'cachedWritePrice', applyTarget.cachedWritePrice);
		toast.success(`Applied "${applyTarget.name}" to ${selectedModelIds.length} model(s)`);
		showApplyModal = false;
	}
</script>

<div class="space-y-6 animate-fade-in">
	<!-- Header -->
	<div class="flex items-center justify-between">
		<div>
			<h1 class="text-2xl font-bold text-gray-900">Price Templates</h1>
			<p class="text-sm text-gray-500 mt-1">Predefined pricing templates to quickly apply to models</p>
		</div>
		<button onclick={openCreate} class="bg-primary-600 text-white hover:bg-primary-700 rounded-xl px-4 py-2 text-sm font-semibold transition-all">
			+ New Template
		</button>
	</div>

	<!-- Template Cards Grid -->
	<div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
		{#each templates as template (template.id)}
			<div class="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm hover:shadow-md transition-all">
				<div class="flex items-start justify-between mb-3">
					<div>
						<h3 class="text-base font-bold text-gray-900">{template.name}</h3>
						<p class="text-xs text-gray-500 mt-1">{template.description}</p>
					</div>
					<div class="flex items-center gap-1">
						<button onclick={() => openEdit(template)} class="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-primary-600 transition-all">
							<svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" /></svg>
						</button>
						<button onclick={() => confirmDelete(template)} class="p-1.5 rounded-lg hover:bg-red-50 text-gray-400 hover:text-red-600 transition-all">
							<svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
						</button>
					</div>
				</div>

				<div class="space-y-2 mb-4">
					<div class="flex justify-between text-sm">
						<span class="text-gray-500">Input</span>
						<span class="font-semibold text-gray-900">{formatPrice(template.inputPrice, $localCurrency)}/M</span>
					</div>
					<div class="flex justify-between text-sm">
						<span class="text-gray-500">Output</span>
						<span class="font-semibold text-gray-900">{formatPrice(template.outputPrice, $localCurrency)}/M</span>
					</div>
					<div class="flex justify-between text-sm">
						<span class="text-gray-500">Cached Read</span>
						<span class="font-semibold text-gray-900">{formatPrice(template.cachedReadPrice, $localCurrency)}/M</span>
					</div>
					<div class="flex justify-between text-sm">
						<span class="text-gray-500">Cached Write</span>
						<span class="font-semibold text-gray-900">{formatPrice(template.cachedWritePrice, $localCurrency)}/M</span>
					</div>
				</div>

				<button
					onclick={() => openApply(template)}
					class="w-full bg-primary-50 text-primary-700 hover:bg-primary-100 rounded-xl px-4 py-2 text-sm font-semibold transition-all"
				>
					Apply to Models
				</button>
			</div>
		{/each}
	</div>
</div>

<!-- Create/Edit Modal -->
{#if showModal}
	<div class="fixed inset-0 z-50 flex items-center justify-center p-4" onclick={() => showModal = false}>
		<div class="modal-overlay absolute inset-0"></div>
		<div class="modal-content relative max-w-lg w-full p-6" onclick={(e) => e.stopPropagation()}>
			<h2 class="text-lg font-bold text-gray-900 mb-4">{editingTemplate ? 'Edit Template' : 'Create Template'}</h2>
			<div class="space-y-4">
				<div>
					<label class="block text-sm font-medium text-gray-700 mb-1">Name</label>
					<input type="text" bind:value={formName} class="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-500" placeholder="Template name" />
				</div>
				<div>
					<label class="block text-sm font-medium text-gray-700 mb-1">Description</label>
					<input type="text" bind:value={formDescription} class="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-500" placeholder="Template description" />
				</div>
				<div class="grid grid-cols-2 gap-4">
					<div>
						<label class="block text-sm font-medium text-gray-700 mb-1">Input Price (/M tokens)</label>
						<input type="number" step="0.01" bind:value={formInputPrice} class="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-500" />
					</div>
					<div>
						<label class="block text-sm font-medium text-gray-700 mb-1">Output Price (/M tokens)</label>
						<input type="number" step="0.01" bind:value={formOutputPrice} class="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-500" />
					</div>
					<div>
						<label class="block text-sm font-medium text-gray-700 mb-1">Cached Read Price</label>
						<input type="number" step="0.01" bind:value={formCachedReadPrice} class="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-500" />
					</div>
					<div>
						<label class="block text-sm font-medium text-gray-700 mb-1">Cached Write Price</label>
						<input type="number" step="0.01" bind:value={formCachedWritePrice} class="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-500" />
					</div>
				</div>
			</div>
			<div class="flex justify-end gap-3 mt-6">
				<button onclick={() => showModal = false} class="bg-white text-gray-700 border border-gray-200 hover:bg-gray-50 rounded-xl px-4 py-2 text-sm font-semibold">Cancel</button>
				<button onclick={saveTemplate} class="bg-primary-600 text-white hover:bg-primary-700 rounded-xl px-4 py-2 text-sm font-semibold">
					{editingTemplate ? 'Update' : 'Create'}
				</button>
			</div>
		</div>
	</div>
{/if}

<!-- Apply to Models Modal -->
{#if showApplyModal}
	<div class="fixed inset-0 z-50 flex items-center justify-center p-4" onclick={() => showApplyModal = false}>
		<div class="modal-overlay absolute inset-0"></div>
		<div class="modal-content relative max-w-lg w-full p-6" onclick={(e) => e.stopPropagation()}>
			<h2 class="text-lg font-bold text-gray-900 mb-2">Apply "{applyTarget?.name}"</h2>
			<p class="text-sm text-gray-500 mb-4">Select which models to apply this pricing template to:</p>
			<div class="max-h-64 overflow-y-auto space-y-2 border border-gray-100 rounded-xl p-3">
				{#each models as model (model.id)}
					<label class="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-gray-50 cursor-pointer">
						<input
							type="checkbox"
							checked={selectedModelIds.includes(model.id)}
							onchange={() => toggleModelSelection(model.id)}
							class="w-4 h-4 rounded border-gray-300 text-primary-600 focus:ring-primary-500"
						/>
						<span class="text-sm text-gray-900">{model.modelName}</span>
						<span class="text-xs text-gray-400 ml-auto">{model.provider}</span>
					</label>
				{/each}
			</div>
			<div class="flex justify-between items-center mt-4">
				<span class="text-xs text-gray-500">{selectedModelIds.length} model(s) selected</span>
				<div class="flex gap-3">
					<button onclick={() => showApplyModal = false} class="bg-white text-gray-700 border border-gray-200 hover:bg-gray-50 rounded-xl px-4 py-2 text-sm font-semibold">Cancel</button>
					<button onclick={applyTemplate} class="bg-primary-600 text-white hover:bg-primary-700 rounded-xl px-4 py-2 text-sm font-semibold">Apply</button>
				</div>
			</div>
		</div>
	</div>
{/if}

<!-- Delete Confirmation -->
{#if showDeleteConfirm}
	<div class="fixed inset-0 z-50 flex items-center justify-center p-4" onclick={() => showDeleteConfirm = false}>
		<div class="modal-overlay absolute inset-0"></div>
		<div class="modal-content relative max-w-sm w-full p-6" onclick={(e) => e.stopPropagation()}>
			<h2 class="text-lg font-bold text-gray-900 mb-2">Delete Template</h2>
			<p class="text-sm text-gray-600 mb-6">Are you sure you want to delete "<strong>{deleteTarget?.name}</strong>"? This action cannot be undone.</p>
			<div class="flex justify-end gap-3">
				<button onclick={() => showDeleteConfirm = false} class="bg-white text-gray-700 border border-gray-200 hover:bg-gray-50 rounded-xl px-4 py-2 text-sm font-semibold">Cancel</button>
				<button onclick={executeDelete} class="bg-red-600 text-white hover:bg-red-700 rounded-xl px-4 py-2 text-sm font-semibold">Delete</button>
			</div>
		</div>
	</div>
{/if}
