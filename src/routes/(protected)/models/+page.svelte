<script lang="ts">
	import { modelsStore } from '$lib/stores/models.store.js';
	import { siteStore } from '$lib/stores/site.store.js';
	import { toast } from '$lib/stores/toast.store.js';
	import type { Model, ModelTag, BillingMode, PriceTier } from '$lib/types/index.js';
	import { formatPrice, formatNumber, formatContextWindow } from '$lib/utils/format.js';
	import { convertPrice } from '$lib/utils/currency.js';
	import { copyToClipboard, modelToJson, generateCurlExample, generatePythonExample, generateNodeExample } from '$lib/utils/clipboard.js';
	import { exportModelsToJson, parseImportJson } from '$lib/utils/export.js';

	const { exchangeRate, localCurrency, site } = siteStore;

	// All capability options
	const allCapabilities = ['function_calling', 'vision', 'json_mode', 'streaming', 'embeddings', 'fine_tuning', 'code_interpreter', 'file_search', 'image_generation', 'audio', 'video'];
	const allModalities = ['text', 'image', 'audio', 'video'];

	// Filters
	let search = $state('');
	let filterProvider = $state('');
	let filterCategory = $state('');
	let filterTier = $state('');
	let filterCurrency = $state('');
	let filterStatus = $state('');
	let filterTags = $state<ModelTag[]>([]);

	// Pagination
	let currentPage = $state(1);
	let pageSize = 15;

	// Selection
	let selectedIds = $state<Set<string>>(new Set());

	// Modals
	let showCreateModal = $state(false);
	let showImportModal = $state(false);
	let showExportModal = $state(false);
	let showBatchEditModal = $state(false);
	let showApiModal = $state(false);
	let showCalcModal = $state(false);
	let showDeleteConfirm = $state(false);

	// Modal data
	let editingModel = $state<Model | null>(null);
	let apiModel = $state<Model | null>(null);
	let calcModel = $state<Model | null>(null);
	let deleteModelId = $state('');
	let deleteModelName = $state('');

	// Full form data matching Model interface
	let formData = $state({
		modelName: '', displayName: '', description: '', descriptionZh: '',
		provider: '', category: 'Text', tier: 'Standard', mode: 'chat', modelSeries: '',
		contextWindow: 128000, maxOutput: 4096,
		originalCurrency: 'USD' as 'USD' | 'CNY',
		inputPrice: 0, outputPrice: 0, cachedReadPrice: 0, cachedWritePrice: 0,
		imageOutputPrice: 0, audioInputPrice: 0, audioOutputPrice: 0, audioCachedReadPrice: 0,
		inputPriceTiers: [] as PriceTier[], outputPriceTiers: [] as PriceTier[],
		cachedReadPriceTiers: [] as PriceTier[], cachedWritePriceTiers: [] as PriceTier[],
		billingMode: 'token_based' as BillingMode, costPerRequest: 0,
		isActive: true, isFree: false, isPublic: true,
		tags: [] as ModelTag[],
		capabilityCategories: [] as string[],
		inputModalities: ['text'] as string[],
		outputModalities: ['text'] as string[],
	});

	// Import
	let importText = $state('');
	let importParsed = $state<Model[]>([]);
	let importError = $state('');
	let importConvertCurrency = $state(true);

	// Export
	let exportScope = $state<'all' | 'usd' | 'cny' | 'selected'>('all');
	let exportConvertCurrency = $state(true);

	// Batch edit
	let batchField = $state('price_multiplier');
	let batchValue = $state(1.1);
	let batchCategory = $state('Text');
	let batchTier = $state('Standard');

	// API example
	let activeApiTab = $state<'curl' | 'python' | 'nodejs'>('curl');

	// Calculator
	let calcInput = $state(1000);
	let calcOutput = $state(1000);

	// Create modal: active section tab
	let formTab = $state<'basic' | 'pricing' | 'capabilities' | 'settings'>('basic');

	// Derived
	let providers = $derived([...new Set($modelsStore.map(m => m.provider))].sort());

	let filteredModels = $derived.by(() => {
		let result = $modelsStore;
		if (search) {
			const s = search.toLowerCase();
			result = result.filter(m => m.modelName.toLowerCase().includes(s) || m.displayName.toLowerCase().includes(s) || m.provider.toLowerCase().includes(s));
		}
		if (filterProvider) result = result.filter(m => m.provider === filterProvider);
		if (filterCategory) result = result.filter(m => m.category === filterCategory);
		if (filterTier) result = result.filter(m => m.tier === filterTier);
		if (filterCurrency) result = result.filter(m => m.originalCurrency === filterCurrency);
		if (filterStatus === 'active') result = result.filter(m => m.isActive);
		if (filterStatus === 'inactive') result = result.filter(m => !m.isActive);
		if (filterTags.length > 0) result = result.filter(m => filterTags.some(t => m.tags.includes(t)));
		return result;
	});

	let totalPages = $derived(Math.ceil(filteredModels.length / pageSize) || 1);
	let paginatedModels = $derived(filteredModels.slice((currentPage - 1) * pageSize, currentPage * pageSize));
	let allSelected = $derived(paginatedModels.length > 0 && paginatedModels.every(m => selectedIds.has(m.id)));

	// Helpers
	function toggleSelect(id: string) {
		const next = new Set(selectedIds);
		if (next.has(id)) next.delete(id); else next.add(id);
		selectedIds = next;
	}
	function toggleSelectAll() {
		if (allSelected) {
			const next = new Set(selectedIds);
			paginatedModels.forEach(m => next.delete(m.id));
			selectedIds = next;
		} else {
			const next = new Set(selectedIds);
			paginatedModels.forEach(m => next.add(m.id));
			selectedIds = next;
		}
	}
	function resetFilters() {
		search = ''; filterProvider = ''; filterCategory = ''; filterTier = '';
		filterCurrency = ''; filterStatus = ''; filterTags = [];
		currentPage = 1;
	}
	function toggleTag(tag: ModelTag) {
		if (filterTags.includes(tag)) filterTags = filterTags.filter(t => t !== tag);
		else filterTags = [...filterTags, tag];
		currentPage = 1;
	}

	function getConvertedPrice(price: number, originalCurrency: 'USD' | 'CNY'): string {
		const target = originalCurrency === 'USD' ? 'CNY' : 'USD';
		return formatPrice(convertPrice(price, originalCurrency, target, $exchangeRate), target);
	}

	// Determine if model needs conversion for current site
	function needsConversion(model: { originalCurrency: 'USD' | 'CNY' }): boolean {
		const siteCurrency = $site === 'domestic' ? 'CNY' : 'USD';
		return model.originalCurrency !== siteCurrency;
	}

	// Default form state
	function defaultFormData() {
		return {
			modelName: '', displayName: '', description: '', descriptionZh: '',
			provider: '', category: 'Text', tier: 'Standard', mode: 'chat', modelSeries: '',
			contextWindow: 128000, maxOutput: 4096, originalCurrency: 'USD' as 'USD' | 'CNY',
			inputPrice: 0, outputPrice: 0, cachedReadPrice: 0, cachedWritePrice: 0,
			imageOutputPrice: 0, audioInputPrice: 0, audioOutputPrice: 0, audioCachedReadPrice: 0,
			inputPriceTiers: [] as PriceTier[], outputPriceTiers: [] as PriceTier[],
			cachedReadPriceTiers: [] as PriceTier[], cachedWritePriceTiers: [] as PriceTier[],
			billingMode: 'token_based' as BillingMode, costPerRequest: 0,
			isActive: true, isFree: false, isPublic: true,
			tags: [] as ModelTag[],
			capabilityCategories: [] as string[],
			inputModalities: ['text'] as string[],
			outputModalities: ['text'] as string[],
		};
	}

	function populateFormFromModel(model: Model | Partial<Model>) {
		formData = {
			modelName: model.modelName || '',
			displayName: model.displayName || '',
			description: model.description || '',
			descriptionZh: model.descriptionZh || '',
			provider: model.provider || '',
			category: model.category || 'Text',
			tier: model.tier || 'Standard',
			mode: model.mode || 'chat',
			modelSeries: model.modelSeries || '',
			contextWindow: model.contextWindow || 128000,
			maxOutput: model.maxOutput || 4096,
			originalCurrency: model.originalCurrency || 'USD',
			inputPrice: model.inputPrice || 0,
			outputPrice: model.outputPrice || 0,
			cachedReadPrice: model.cachedReadPrice || 0,
			cachedWritePrice: model.cachedWritePrice || 0,
			imageOutputPrice: model.imageOutputPrice || 0,
			audioInputPrice: model.audioInputPrice || 0,
			audioOutputPrice: model.audioOutputPrice || 0,
			audioCachedReadPrice: model.audioCachedReadPrice || 0,
			inputPriceTiers: (model.inputPriceTiers || []).map(t => ({ ...t })),
			outputPriceTiers: (model.outputPriceTiers || []).map(t => ({ ...t })),
			cachedReadPriceTiers: (model.cachedReadPriceTiers || []).map(t => ({ ...t })),
			cachedWritePriceTiers: (model.cachedWritePriceTiers || []).map(t => ({ ...t })),
			billingMode: model.billingMode || 'token_based',
			costPerRequest: model.costPerRequest || 0,
			isActive: model.isActive ?? true,
			isFree: model.isFree ?? false,
			isPublic: model.isPublic ?? true,
			tags: [...(model.tags || [])],
			capabilityCategories: [...(model.capabilityCategories || [])],
			inputModalities: [...(model.inputModalities || ['text'])],
			outputModalities: [...(model.outputModalities || ['text'])],
		};
	}

	// Create/Edit
	function openCreate() {
		editingModel = null;
		formData = defaultFormData();
		formTab = 'basic';
		showCreateModal = true;
	}
	function openEdit(model: Model) {
		editingModel = model;
		populateFormFromModel(model);
		formTab = 'basic';
		showCreateModal = true;
	}

	function saveModel() {
		if (!formData.modelName.trim()) { toast.error('Model name is required'); return; }
		const modelPayload = { ...formData } as any;
		if (editingModel) {
			modelsStore.update(editingModel.id, modelPayload);
			toast.success(`Model "${formData.displayName || formData.modelName}" updated`);
		} else {
			modelsStore.add({ ...modelPayload, id: '', createdAt: '', updatedAt: '' } as Model);
			toast.success(`Model "${formData.displayName || formData.modelName}" created`);
		}
		showCreateModal = false;
	}

	// Load from JSON file or paste
	function handleJsonFileUpload(e: Event) {
		const input = e.target as HTMLInputElement;
		const file = input.files?.[0];
		if (!file) return;
		const reader = new FileReader();
		reader.onload = () => {
			try {
				const data = JSON.parse(reader.result as string);
				// Could be a single model object or an array (take first)
				const model = Array.isArray(data) ? data[0] : data;
				if (model && model.modelName) {
					populateFormFromModel(model);
					toast.success('Loaded model data from JSON file');
				} else {
					toast.error('Invalid model JSON format');
				}
			} catch { toast.error('Failed to parse JSON file'); }
		};
		reader.readAsText(file);
		input.value = ''; // reset
	}

	// Toggle helpers for arrays
	function toggleFormTag(tag: ModelTag) {
		if (formData.tags.includes(tag)) formData.tags = formData.tags.filter(t => t !== tag);
		else formData.tags = [...formData.tags, tag];
	}
	function toggleCapability(cap: string) {
		if (formData.capabilityCategories.includes(cap)) formData.capabilityCategories = formData.capabilityCategories.filter(c => c !== cap);
		else formData.capabilityCategories = [...formData.capabilityCategories, cap];
	}
	function toggleInputModality(mod: string) {
		if (formData.inputModalities.includes(mod)) formData.inputModalities = formData.inputModalities.filter(m => m !== mod);
		else formData.inputModalities = [...formData.inputModalities, mod];
	}
	function toggleOutputModality(mod: string) {
		if (formData.outputModalities.includes(mod)) formData.outputModalities = formData.outputModalities.filter(m => m !== mod);
		else formData.outputModalities = [...formData.outputModalities, mod];
	}

	// Clone
	function cloneModel(model: Model) {
		editingModel = null;
		populateFormFromModel(model);
		formData.modelName = model.modelName + '-copy';
		formData.displayName = model.displayName + ' (Copy)';
		formTab = 'basic';
		showCreateModal = true;
		toast.info('Creating clone - modify and save');
	}

	// Delete
	function confirmDelete(model: Model) {
		deleteModelId = model.id; deleteModelName = model.displayName || model.modelName;
		showDeleteConfirm = true;
	}
	function executeDelete() {
		modelsStore.delete(deleteModelId);
		toast.success(`Model "${deleteModelName}" deleted`);
		showDeleteConfirm = false;
		selectedIds = new Set([...selectedIds].filter(id => id !== deleteModelId));
	}

	// Copy
	async function copyJson(model: Model) {
		await copyToClipboard(modelToJson(model));
		toast.success('Model JSON copied to clipboard');
	}

	// Import
	function handleImportFileUpload(e: Event) {
		const input = e.target as HTMLInputElement;
		const file = input.files?.[0];
		if (!file) return;
		const reader = new FileReader();
		reader.onload = () => {
			importText = reader.result as string;
			parseImport();
		};
		reader.readAsText(file);
		input.value = '';
	}
	function parseImport() {
		importError = '';
		try {
			importParsed = parseImportJson(importText);
			toast.info(`Parsed ${importParsed.length} models`);
		} catch (e: any) {
			importError = e.message;
			importParsed = [];
		}
	}
	function executeImport() {
		// If convert enabled, convert models whose currency differs from current site
		const siteCurrency = $site === 'domestic' ? 'CNY' : 'USD';
		const modelsToImport = importConvertCurrency
			? importParsed.map(m => {
				if (m.originalCurrency === siteCurrency) return m; // same currency, no conversion
				// Convert prices to site currency
				const rate = $exchangeRate;
				return {
					...m,
					inputPrice: convertPrice(m.inputPrice, m.originalCurrency, siteCurrency, rate),
					outputPrice: convertPrice(m.outputPrice, m.originalCurrency, siteCurrency, rate),
					cachedReadPrice: convertPrice(m.cachedReadPrice, m.originalCurrency, siteCurrency, rate),
					cachedWritePrice: convertPrice(m.cachedWritePrice, m.originalCurrency, siteCurrency, rate),
					imageOutputPrice: convertPrice(m.imageOutputPrice, m.originalCurrency, siteCurrency, rate),
					audioInputPrice: convertPrice(m.audioInputPrice, m.originalCurrency, siteCurrency, rate),
					audioOutputPrice: convertPrice(m.audioOutputPrice, m.originalCurrency, siteCurrency, rate),
					originalCurrency: siteCurrency as 'USD' | 'CNY',
				};
			})
			: importParsed;
		modelsStore.importModels(modelsToImport);
		const converted = importConvertCurrency ? modelsToImport.filter((_, i) => importParsed[i].originalCurrency !== siteCurrency).length : 0;
		toast.success(`Imported ${modelsToImport.length} models${converted > 0 ? ` (${converted} converted to ${siteCurrency})` : ''}`);
		showImportModal = false; importText = ''; importParsed = [];
	}

	// Export
	function executeExport() {
		let models: Model[] = [];
		if (exportScope === 'all') models = filteredModels;
		else if (exportScope === 'usd') models = filteredModels.filter(m => m.originalCurrency === 'USD');
		else if (exportScope === 'cny') models = filteredModels.filter(m => m.originalCurrency === 'CNY');
		else models = filteredModels.filter(m => selectedIds.has(m.id));
		exportModelsToJson(models, `anyint-models-${exportScope}-${Date.now()}.json`);
		toast.success(`Exported ${models.length} models`);
		showExportModal = false;
	}

	// Batch edit
	function executeBatchEdit() {
		const ids = [...selectedIds];
		if (batchField === 'price_multiplier') {
			modelsStore.batchMultiplyPrice(ids, ['inputPrice', 'outputPrice', 'cachedReadPrice'], batchValue);
			toast.success(`Applied ${batchValue}x price multiplier to ${ids.length} models`);
		} else if (batchField === 'category') {
			modelsStore.batchUpdateField(ids, 'category', batchCategory);
			toast.success(`Set category to "${batchCategory}" for ${ids.length} models`);
		} else if (batchField === 'tier') {
			modelsStore.batchUpdateField(ids, 'tier', batchTier);
			toast.success(`Set tier to "${batchTier}" for ${ids.length} models`);
		}
		showBatchEditModal = false; selectedIds = new Set();
	}

	// Badge colors
	function categoryColor(cat: string) {
		const map: Record<string, string> = { Text: 'bg-blue-100 text-blue-700', Image: 'bg-purple-100 text-purple-700', Audio: 'bg-amber-100 text-amber-700', Embedding: 'bg-emerald-100 text-emerald-700' };
		return map[cat] || 'bg-gray-100 text-gray-700';
	}
	function tagStyle(tag: ModelTag) {
		const map: Record<string, string> = { hot: 'bg-red-100 text-red-700', recommended: 'bg-green-100 text-green-700', new: 'bg-blue-100 text-blue-700', deprecated: 'bg-gray-200 text-gray-600' };
		return map[tag] || 'bg-gray-100 text-gray-600';
	}
	function tagEmoji(tag: ModelTag) {
		const map: Record<string, string> = { hot: '🔥', recommended: '⭐', new: '✨', deprecated: '⚠️' };
		return map[tag] || '';
	}
	function capLabel(cap: string) {
		const map: Record<string, string> = { function_calling: 'Function Calling', vision: 'Vision', json_mode: 'JSON Mode', streaming: 'Streaming', embeddings: 'Embeddings', fine_tuning: 'Fine-tuning', code_interpreter: 'Code Interpreter', file_search: 'File Search', image_generation: 'Image Gen', audio: 'Audio', video: 'Video' };
		return map[cap] || cap;
	}

	// API code
	function getApiCode(model: Model, tab: string): string {
		if (tab === 'curl') return generateCurlExample(model);
		if (tab === 'python') return generatePythonExample(model);
		return generateNodeExample(model);
	}

	// Tier management helpers
	type TierField = 'inputPriceTiers' | 'outputPriceTiers' | 'cachedReadPriceTiers' | 'cachedWritePriceTiers';
	function addTier(field: TierField) {
		const tiers = formData[field];
		const lastThreshold = tiers.length > 0 ? tiers[tiers.length - 1].threshold : 0;
		formData[field] = [...tiers, { threshold: lastThreshold + 128000, pricePerMillion: 0 }];
	}
	function removeTier(field: TierField, index: number) {
		formData[field] = formData[field].filter((_, i) => i !== index);
	}
	function updateTierThreshold(field: TierField, index: number, value: number) {
		formData[field] = formData[field].map((t, i) => i === index ? { ...t, threshold: value } : t);
	}
	function updateTierPrice(field: TierField, index: number, value: number) {
		formData[field] = formData[field].map((t, i) => i === index ? { ...t, pricePerMillion: value } : t);
	}

	// Format threshold for display
	function fmtThreshold(tokens: number): string {
		if (tokens >= 1_000_000) return (tokens / 1_000_000).toFixed(1) + 'M';
		if (tokens >= 1_000) return (tokens / 1_000).toFixed(0) + 'K';
		return tokens.toString();
	}

	// Custom input for capabilities and tags
	let customCapInput = $state('');
	let customTagInput = $state('');

	function addCustomCapability() {
		const cap = customCapInput.trim().toLowerCase().replace(/\s+/g, '_');
		if (!cap) return;
		if (!formData.capabilityCategories.includes(cap)) {
			formData.capabilityCategories = [...formData.capabilityCategories, cap];
		}
		customCapInput = '';
	}
	function removeCapability(cap: string) {
		formData.capabilityCategories = formData.capabilityCategories.filter(c => c !== cap);
	}

	function addCustomTag() {
		const tag = customTagInput.trim().toLowerCase();
		if (!tag) return;
		if (!formData.tags.includes(tag as ModelTag)) {
			formData.tags = [...formData.tags, tag as ModelTag];
		}
		customTagInput = '';
	}
	function removeTag(tag: ModelTag) {
		formData.tags = formData.tags.filter(t => t !== tag);
	}

	// Price display helper — show currency symbol
	function priceStr(price: number, currency: 'USD' | 'CNY'): string {
		if (price === 0) return '-';
		return (currency === 'USD' ? '$' : '¥') + price.toFixed(2);
	}

	// Action menu
	let openActionMenu = $state<string | null>(null);
	function toggleActionMenu(id: string) { openActionMenu = openActionMenu === id ? null : id; }

	// Input style shorthand
	const inputCls = 'w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-500';
	const labelCls = 'block text-xs font-medium text-gray-600 mb-1';
	const btnSecondary = 'bg-white text-gray-700 border border-gray-200 hover:bg-gray-50 rounded-xl px-4 py-2 text-sm font-semibold transition-all';
	const btnPrimary = 'bg-primary-600 text-white hover:bg-primary-700 rounded-xl px-4 py-2 text-sm font-semibold transition-all';
</script>

<div class="space-y-6 animate-fade-in">
	<!-- Header -->
	<div class="flex items-center justify-between flex-wrap gap-4">
		<div>
			<h1 class="text-2xl font-bold text-gray-900">Models</h1>
			<p class="text-sm text-gray-500 mt-1">{filteredModels.length} models &middot; {$site === 'domestic' ? '国内站 (CNY)' : '海外站 (USD)'}</p>
		</div>
		<div class="flex items-center gap-2 flex-wrap">
			{#if selectedIds.size > 0}
				<span class="px-3 py-1.5 bg-primary-50 text-primary-700 rounded-full text-xs font-semibold">{selectedIds.size} selected</span>
				<button onclick={() => showBatchEditModal = true} class="{btnPrimary}">Batch Edit</button>
				<button onclick={() => { modelsStore.batchToggleActive([...selectedIds], true); toast.success('Enabled'); selectedIds = new Set(); }} class="{btnSecondary}">Enable</button>
				<button onclick={() => { modelsStore.batchToggleActive([...selectedIds], false); toast.success('Disabled'); selectedIds = new Set(); }} class="{btnSecondary}">Disable</button>
			{/if}
			<button onclick={openCreate} class="bg-gradient-to-r from-primary-600 to-primary-500 text-white rounded-xl px-4 py-2 text-sm font-semibold shadow-lg shadow-primary-500/30 hover:from-primary-700 hover:to-primary-600 transition-all">+ Add Model</button>
			<button onclick={() => { importText = ''; importParsed = []; importError = ''; importConvertCurrency = true; showImportModal = true; }} class="{btnSecondary}">Import</button>
			<button onclick={() => showExportModal = true} class="{btnSecondary}">Export</button>
		</div>
	</div>

	<!-- Filters -->
	<div class="bg-white rounded-2xl border border-gray-100 p-4 shadow-sm">
		<div class="flex flex-wrap gap-3 items-end">
			<div class="flex-1 min-w-[200px]">
				<input type="text" bind:value={search} oninput={() => currentPage = 1} placeholder="Search models, providers..." class="{inputCls}" />
			</div>
			<select bind:value={filterProvider} onchange={() => currentPage = 1} class="px-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-500">
				<option value="">All Providers</option>
				{#each providers as p}<option value={p}>{p}</option>{/each}
			</select>
			<select bind:value={filterCategory} onchange={() => currentPage = 1} class="px-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-500">
				<option value="">All Categories</option>
				<option>Text</option><option>Image</option><option>Audio</option><option>Embedding</option>
			</select>
			<select bind:value={filterTier} onchange={() => currentPage = 1} class="px-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-500">
				<option value="">All Tiers</option>
				<option>Premium</option><option>Standard</option><option>Economy</option>
			</select>
			<select bind:value={filterCurrency} onchange={() => currentPage = 1} class="px-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-500">
				<option value="">All Currencies</option>
				<option value="USD">USD</option><option value="CNY">CNY</option>
			</select>
			<select bind:value={filterStatus} onchange={() => currentPage = 1} class="px-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-500">
				<option value="">All Status</option>
				<option value="active">Active</option><option value="inactive">Inactive</option>
			</select>
			<button onclick={resetFilters} class="px-3 py-2 text-sm text-gray-500 hover:text-gray-700 transition-colors">Reset</button>
		</div>
		<div class="flex gap-2 mt-3">
			<span class="text-xs text-gray-500 py-1">Tags:</span>
			{#each (['hot', 'recommended', 'new', 'deprecated'] as ModelTag[]) as tag}
				<button onclick={() => toggleTag(tag)} class="px-2.5 py-1 rounded-full text-xs font-semibold transition-all {filterTags.includes(tag) ? tagStyle(tag) + ' ring-2 ring-offset-1 ring-primary-300' : 'bg-gray-50 text-gray-500 hover:bg-gray-100'}">{tagEmoji(tag)} {tag}</button>
			{/each}
		</div>
	</div>

	<!-- Table -->
	<div class="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
		<div class="overflow-x-auto">
			<table class="table">
				<thead>
					<tr>
						<th class="w-10"><input type="checkbox" checked={allSelected} onchange={toggleSelectAll} class="rounded border-gray-300 text-primary-600 focus:ring-primary-500" /></th>
						<th>Model</th>
						<th>Provider</th>
						<th>Category</th>
						<th>Pricing (per 1M tokens)</th>
						<th>Capabilities</th>
						<th>Tags</th>
						<th>Status</th>
						<th class="w-20">Actions</th>
					</tr>
				</thead>
				<tbody>
					{#each paginatedModels as model (model.id)}
						<tr class="{selectedIds.has(model.id) ? 'selected' : ''}">
							<td><input type="checkbox" checked={selectedIds.has(model.id)} onchange={() => toggleSelect(model.id)} class="rounded border-gray-300 text-primary-600 focus:ring-primary-500" /></td>
							<td>
								<div class="font-semibold text-gray-900">{model.displayName}</div>
								<div class="text-xs text-gray-500">{model.modelName}</div>
								<div class="flex items-center gap-1 mt-0.5">
									{#if model.contextWindow > 0}
										<span class="px-1.5 py-0.5 bg-gray-100 text-gray-500 text-[10px] rounded-md font-medium">{formatContextWindow(model.contextWindow)}</span>
									{/if}
									<span class="px-1.5 py-0.5 rounded-md text-[10px] font-bold {model.originalCurrency === 'USD' ? 'bg-blue-100 text-blue-700' : 'bg-red-100 text-red-700'}">{model.originalCurrency}</span>
								</div>
							</td>
							<td class="text-sm">{model.provider}</td>
							<td><span class="px-2 py-0.5 rounded-full text-xs font-semibold {categoryColor(model.category)}">{model.category}</span></td>
							<!-- Pricing: all prices in one cell -->
							<td>
								<div class="space-y-0.5 text-[11px] min-w-[180px]">
									<!-- Input -->
									<div class="flex justify-between">
										<span class="text-gray-500">Input:</span>
										{#if model.inputPriceTiers.length > 1}
											<span class="font-semibold">{priceStr(model.inputPriceTiers[0].pricePerMillion, model.originalCurrency)} <span class="text-gray-400 font-normal">→ {priceStr(model.inputPriceTiers[model.inputPriceTiers.length-1].pricePerMillion, model.originalCurrency)}</span></span>
										{:else}
											<span class="font-semibold">{priceStr(model.inputPrice, model.originalCurrency)}</span>
										{/if}
									</div>
									<!-- Output -->
									<div class="flex justify-between">
										<span class="text-gray-500">Output:</span>
										{#if model.outputPriceTiers.length > 1}
											<span class="font-semibold">{priceStr(model.outputPriceTiers[0].pricePerMillion, model.originalCurrency)} <span class="text-gray-400 font-normal">→ {priceStr(model.outputPriceTiers[model.outputPriceTiers.length-1].pricePerMillion, model.originalCurrency)}</span></span>
										{:else}
											<span class="font-semibold">{priceStr(model.outputPrice, model.originalCurrency)}</span>
										{/if}
									</div>
									<!-- Cache Read -->
									{#if model.cachedReadPrice > 0}
										<div class="flex justify-between">
											<span class="text-gray-500">Cache R:</span>
											{#if model.cachedReadPriceTiers.length > 1}
												<span class="font-medium text-gray-600">{priceStr(model.cachedReadPriceTiers[0].pricePerMillion, model.originalCurrency)} → {priceStr(model.cachedReadPriceTiers[model.cachedReadPriceTiers.length-1].pricePerMillion, model.originalCurrency)}</span>
											{:else}
												<span class="font-medium text-gray-600">{priceStr(model.cachedReadPrice, model.originalCurrency)}</span>
											{/if}
										</div>
									{/if}
									<!-- Cache Write -->
									{#if model.cachedWritePrice > 0}
										<div class="flex justify-between">
											<span class="text-gray-500">Cache W:</span>
											{#if model.cachedWritePriceTiers.length > 1}
												<span class="font-medium text-gray-600">{priceStr(model.cachedWritePriceTiers[0].pricePerMillion, model.originalCurrency)} → {priceStr(model.cachedWritePriceTiers[model.cachedWritePriceTiers.length-1].pricePerMillion, model.originalCurrency)}</span>
											{:else}
												<span class="font-medium text-gray-600">{priceStr(model.cachedWritePrice, model.originalCurrency)}</span>
											{/if}
										</div>
									{/if}
									<!-- Audio -->
									{#if model.audioInputPrice > 0}
										<div class="flex justify-between"><span class="text-gray-500">Audio In:</span><span class="font-medium text-gray-600">{priceStr(model.audioInputPrice, model.originalCurrency)}</span></div>
									{/if}
									{#if model.audioCachedReadPrice > 0}
										<div class="flex justify-between"><span class="text-gray-500">Audio Cache:</span><span class="font-medium text-gray-600">{priceStr(model.audioCachedReadPrice, model.originalCurrency)}</span></div>
									{/if}
									{#if model.audioOutputPrice > 0}
										<div class="flex justify-between"><span class="text-gray-500">Audio Out:</span><span class="font-medium text-gray-600">{priceStr(model.audioOutputPrice, model.originalCurrency)}</span></div>
									{/if}
									<!-- Image -->
									{#if model.imageOutputPrice > 0}
										<div class="flex justify-between"><span class="text-gray-500">Image Out:</span><span class="font-medium text-gray-600">{priceStr(model.imageOutputPrice, model.originalCurrency)}</span></div>
									{/if}
									<!-- Conversion -->
									{#if needsConversion(model) && model.inputPrice > 0}
										<div class="flex justify-between border-t border-gray-100 pt-0.5 mt-0.5"><span class="text-gray-400">≈ In:</span><span class="text-gray-400">{getConvertedPrice(model.inputPrice, model.originalCurrency)}</span></div>
										<div class="flex justify-between"><span class="text-gray-400">≈ Out:</span><span class="text-gray-400">{getConvertedPrice(model.outputPrice, model.originalCurrency)}</span></div>
									{/if}
								</div>
							</td>
							<!-- Capabilities -->
							<td>
								<div class="flex flex-wrap gap-0.5 max-w-[140px]">
									{#each model.capabilityCategories.slice(0, 3) as cap}
										<span class="px-1 py-0.5 bg-gray-100 text-gray-600 text-[10px] rounded font-medium">{capLabel(cap)}</span>
									{/each}
									{#if model.capabilityCategories.length > 3}
										<span class="px-1 py-0.5 text-gray-400 text-[10px]">+{model.capabilityCategories.length - 3}</span>
									{/if}
								</div>
							</td>
							<td>
								<div class="flex flex-wrap gap-1">
									{#each model.tags as tag}
										<span class="px-1.5 py-0.5 rounded-full text-[10px] font-semibold {tagStyle(tag)}">{tagEmoji(tag)} {tag}</span>
									{/each}
								</div>
							</td>
							<td>
								{#if model.isActive}
									<span class="px-2 py-0.5 rounded-full text-xs font-semibold bg-green-100 text-green-700">Active</span>
								{:else}
									<span class="px-2 py-0.5 rounded-full text-xs font-semibold bg-gray-100 text-gray-500">Inactive</span>
								{/if}
							</td>
							<td>
								<div class="relative">
									<button onclick={(e) => { e.stopPropagation(); toggleActionMenu(model.id); }} class="p-1.5 rounded-lg hover:bg-gray-100 transition-colors">
										<svg class="w-4 h-4 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 5v.01M12 12v.01M12 19v.01" /></svg>
									</button>
									{#if openActionMenu === model.id}
										<div class="absolute right-0 top-8 z-30 w-44 bg-white rounded-xl shadow-xl border border-gray-100 py-1 animate-scale-in" onclick={(e) => e.stopPropagation()}>
											<button onclick={() => { openEdit(model); openActionMenu = null; }} class="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-50">Edit</button>
											<button onclick={() => { cloneModel(model); openActionMenu = null; }} class="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-50">Clone</button>
											<button onclick={() => { copyJson(model); openActionMenu = null; }} class="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-50">Copy JSON</button>
											<button onclick={() => { apiModel = model; activeApiTab = 'curl'; showApiModal = true; openActionMenu = null; }} class="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-50">API Example</button>
											<button onclick={() => { calcModel = model; calcInput = 1000; calcOutput = 1000; showCalcModal = true; openActionMenu = null; }} class="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-50">Calculator</button>
											<hr class="my-1 border-gray-100" />
											<button onclick={() => { modelsStore.toggleActive(model.id); openActionMenu = null; }} class="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-50">{model.isActive ? 'Disable' : 'Enable'}</button>
											<button onclick={() => { confirmDelete(model); openActionMenu = null; }} class="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50">Delete</button>
										</div>
									{/if}
								</div>
							</td>
						</tr>
					{:else}
						<tr><td colspan="9" class="text-center py-12 text-gray-400">No models found</td></tr>
					{/each}
				</tbody>
			</table>
		</div>
		{#if totalPages > 1}
			<div class="flex items-center justify-between px-4 py-3 border-t border-gray-100">
				<span class="text-xs text-gray-500">Showing {(currentPage - 1) * pageSize + 1}-{Math.min(currentPage * pageSize, filteredModels.length)} of {filteredModels.length}</span>
				<div class="flex gap-1">
					<button onclick={() => currentPage = Math.max(1, currentPage - 1)} disabled={currentPage === 1} class="px-3 py-1.5 text-sm rounded-lg border border-gray-200 hover:bg-gray-50 disabled:opacity-40 transition-all">Prev</button>
					{#each Array.from({ length: Math.min(totalPages, 7) }, (_, i) => i + 1) as p}
						<button onclick={() => currentPage = p} class="px-3 py-1.5 text-sm rounded-lg border transition-all {currentPage === p ? 'bg-primary-50 border-primary-300 text-primary-700 font-semibold' : 'border-gray-200 hover:bg-gray-50'}">{p}</button>
					{/each}
					{#if totalPages > 7}<span class="px-2 py-1.5 text-gray-400">...</span><button onclick={() => currentPage = totalPages} class="px-3 py-1.5 text-sm rounded-lg border border-gray-200 hover:bg-gray-50">{totalPages}</button>{/if}
					<button onclick={() => currentPage = Math.min(totalPages, currentPage + 1)} disabled={currentPage === totalPages} class="px-3 py-1.5 text-sm rounded-lg border border-gray-200 hover:bg-gray-50 disabled:opacity-40 transition-all">Next</button>
				</div>
			</div>
		{/if}
	</div>
</div>

<svelte:window onclick={() => openActionMenu = null} />

<!-- ==================== MODALS ==================== -->

<!-- Create/Edit Modal (tabbed, full fields) -->
{#if showCreateModal}
	<div class="fixed inset-0 z-50 bg-gray-900/60 backdrop-blur-sm flex items-center justify-center p-4" onclick={() => showCreateModal = false}>
		<div class="bg-white rounded-2xl shadow-2xl max-w-4xl w-full animate-scale-in overflow-hidden flex flex-col" style="max-height: 90vh;" onclick={(e) => e.stopPropagation()}>
			<!-- Header -->
			<div class="px-6 py-4 border-b border-gray-200 flex items-center justify-between shrink-0">
				<div class="flex items-center gap-3">
					<h3 class="text-lg font-semibold text-gray-900">{editingModel ? 'Edit Model' : 'Add Model'}</h3>
					{#if !editingModel}
						<label class="cursor-pointer text-xs text-primary-600 hover:text-primary-700 font-medium flex items-center gap-1 px-2 py-1 rounded-lg border border-primary-200 hover:bg-primary-50 transition-all">
							<svg class="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg>
							Load from JSON
							<input type="file" accept=".json" class="hidden" onchange={handleJsonFileUpload} />
						</label>
					{/if}
				</div>
				<button onclick={() => showCreateModal = false} class="text-gray-400 hover:text-gray-600"><svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/></svg></button>
			</div>

			<!-- Section Tabs -->
			<div class="flex border-b border-gray-200 px-6 shrink-0">
				{#each [['basic', 'Basic Info'], ['pricing', 'Pricing'], ['capabilities', 'Capabilities'], ['settings', 'Settings & Tags']] as [key, label]}
					<button onclick={() => formTab = key as any} class="px-4 py-3 text-sm font-medium border-b-2 transition-all {formTab === key ? 'border-primary-600 text-primary-700' : 'border-transparent text-gray-500 hover:text-gray-700'}">{label}</button>
				{/each}
			</div>

			<!-- Form body (scrollable) -->
			<form onsubmit={(e) => { e.preventDefault(); saveModel(); }} class="flex-1 overflow-y-auto">
				<div class="p-6 space-y-5">

					<!-- Tab: Basic Info -->
					{#if formTab === 'basic'}
						<div class="grid grid-cols-2 gap-4">
							<div><label class="{labelCls}">Model Name <span class="text-red-500">*</span></label><input type="text" bind:value={formData.modelName} required class="{inputCls}" /></div>
							<div><label class="{labelCls}">Display Name</label><input type="text" bind:value={formData.displayName} class="{inputCls}" /></div>
							<div><label class="{labelCls}">Provider</label><input type="text" bind:value={formData.provider} class="{inputCls}" /></div>
							<div><label class="{labelCls}">Model Series</label><input type="text" bind:value={formData.modelSeries} class="{inputCls}" /></div>
							<div><label class="{labelCls}">Category</label><select bind:value={formData.category} class="{inputCls}"><option>Text</option><option>Image</option><option>Audio</option><option>Embedding</option></select></div>
							<div><label class="{labelCls}">Tier</label><select bind:value={formData.tier} class="{inputCls}"><option>Premium</option><option>Standard</option><option>Economy</option></select></div>
							<div><label class="{labelCls}">Mode</label><select bind:value={formData.mode} class="{inputCls}"><option value="chat">Chat</option><option value="completion">Completion</option><option value="embedding">Embedding</option><option value="image">Image</option><option value="audio">Audio</option></select></div>
							<div><label class="{labelCls}">Context Window</label><input type="number" bind:value={formData.contextWindow} class="{inputCls}" /></div>
							<div><label class="{labelCls}">Max Output</label><input type="number" bind:value={formData.maxOutput} class="{inputCls}" /></div>
						</div>
						<div><label class="{labelCls}">Description (EN)</label><textarea bind:value={formData.description} rows="2" class="{inputCls}"></textarea></div>
						<div><label class="{labelCls}">Description (中文)</label><textarea bind:value={formData.descriptionZh} rows="2" class="{inputCls}"></textarea></div>

					<!-- Tab: Pricing -->
					{:else if formTab === 'pricing'}
						<div class="p-3 bg-blue-50 rounded-xl text-xs text-blue-700">
							All prices are per <strong>1M tokens</strong>. Use tiered pricing for volume discounts (e.g., 0-128K tokens = $X, 128K+ = $Y).
						</div>
						<div class="grid grid-cols-2 gap-4">
							<div>
								<label class="{labelCls}">Original Currency</label>
								<select bind:value={formData.originalCurrency} class="{inputCls}">
									<option value="USD">USD ($) - Dollar</option>
									<option value="CNY">CNY (¥) - 人民币</option>
								</select>
							</div>
							<div>
								<label class="{labelCls}">Billing Mode</label>
								<select bind:value={formData.billingMode} class="{inputCls}">
									<option value="token_based">Token Based</option>
									<option value="per_request">Per Request</option>
									<option value="duration_based">Duration Based</option>
								</select>
							</div>
						</div>

						<!-- Base Text Pricing -->
						<h5 class="text-xs font-semibold text-gray-700 mt-2">Base Text Pricing ({formData.originalCurrency}/1M tokens)</h5>
						<div class="grid grid-cols-2 gap-4">
							<div><label class="{labelCls}">Input Price</label><input type="number" step="0.001" bind:value={formData.inputPrice} class="{inputCls}" /></div>
							<div><label class="{labelCls}">Output Price</label><input type="number" step="0.001" bind:value={formData.outputPrice} class="{inputCls}" /></div>
							<div><label class="{labelCls}">Cached Read Price</label><input type="number" step="0.001" bind:value={formData.cachedReadPrice} class="{inputCls}" /></div>
							<div><label class="{labelCls}">Cached Write Price</label><input type="number" step="0.001" bind:value={formData.cachedWritePrice} class="{inputCls}" /></div>
						</div>

						<!-- Multimodal Pricing -->
						<h5 class="text-xs font-semibold text-gray-700 mt-2">Multimodal Pricing ({formData.originalCurrency}/1M tokens)</h5>
						<div class="grid grid-cols-2 gap-4">
							<div><label class="{labelCls}">Image Output Price</label><input type="number" step="0.001" bind:value={formData.imageOutputPrice} class="{inputCls}" /></div>
							<div><label class="{labelCls}">Audio Input Price</label><input type="number" step="0.001" bind:value={formData.audioInputPrice} class="{inputCls}" /></div>
							<div><label class="{labelCls}">Audio Output Price</label><input type="number" step="0.001" bind:value={formData.audioOutputPrice} class="{inputCls}" /></div>
							<div><label class="{labelCls}">Audio Cached Read Price</label><input type="number" step="0.001" bind:value={formData.audioCachedReadPrice} class="{inputCls}" /></div>
						</div>

						{#if formData.billingMode === 'per_request'}
							<div class="grid grid-cols-2 gap-4">
								<div><label class="{labelCls}">Cost Per Request ({formData.originalCurrency})</label><input type="number" step="0.001" bind:value={formData.costPerRequest} class="{inputCls}" /></div>
							</div>
						{/if}

						<!-- Tiered Pricing Section -->
						<div class="border-t border-gray-200 pt-4 mt-4">
							<h5 class="text-sm font-semibold text-gray-700 mb-1">Tiered Pricing</h5>
							<p class="text-xs text-gray-500 mb-4">Optional. Define volume-based pricing tiers for each price type. Leave empty to use flat pricing.</p>

							{#each [
								['inputPriceTiers', 'Input (Prompt)'],
								['outputPriceTiers', 'Output (Completion)'],
								['cachedReadPriceTiers', 'Cached Read'],
								['cachedWritePriceTiers', 'Cached Write']
							] as [field, label]}
								{@const tierField = field as TierField}
								<div class="mb-4">
									<div class="flex items-center justify-between mb-2">
										<span class="text-xs font-semibold text-gray-600">{label} Tiers</span>
										<button type="button" onclick={() => addTier(tierField)} class="text-xs text-primary-600 hover:text-primary-700 font-semibold flex items-center gap-1">
											<svg class="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5"><path stroke-linecap="round" stroke-linejoin="round" d="M12 4v16m8-8H4"/></svg>
											Add Tier
										</button>
									</div>
									{#if formData[tierField].length === 0}
										<p class="text-xs text-gray-400 pl-2">No tiers — using flat price above</p>
									{:else}
										<div class="space-y-2">
											{#each formData[tierField] as tier, i}
												<div class="flex items-center gap-2">
													<div class="flex-1 grid grid-cols-2 gap-2">
														<div class="relative">
															<input type="number" value={tier.threshold} onchange={(e) => updateTierThreshold(tierField, i, Number((e.target as HTMLInputElement).value))} class="{inputCls} text-xs pl-8" />
															<span class="absolute left-3 top-1/2 -translate-y-1/2 text-[10px] text-gray-400">≥</span>
														</div>
														<div class="relative">
															<input type="number" step="0.001" value={tier.pricePerMillion} onchange={(e) => updateTierPrice(tierField, i, Number((e.target as HTMLInputElement).value))} class="{inputCls} text-xs pl-8" />
															<span class="absolute left-3 top-1/2 -translate-y-1/2 text-[10px] text-gray-400">{formData.originalCurrency === 'USD' ? '$' : '¥'}</span>
														</div>
													</div>
													<button type="button" onclick={() => removeTier(tierField, i)} class="p-1 text-gray-400 hover:text-red-500 transition-colors shrink-0">
														<svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12"/></svg>
													</button>
												</div>
											{/each}
											<div class="flex gap-2 text-[10px] text-gray-400 pl-2">
												<span class="flex-1">Threshold (tokens)</span>
												<span class="flex-1">Price per 1M tokens</span>
												<span class="w-6"></span>
											</div>
										</div>
									{/if}
								</div>
							{/each}
						</div>

					<!-- Tab: Capabilities -->
					{:else if formTab === 'capabilities'}
						<div>
							<h4 class="text-sm font-semibold text-gray-700 mb-3">Model Capabilities</h4>
							<!-- Preset capabilities -->
							<div class="grid grid-cols-3 gap-2">
								{#each allCapabilities as cap}
									<label class="flex items-center gap-2 p-2 rounded-lg border transition-all cursor-pointer {formData.capabilityCategories.includes(cap) ? 'border-primary-300 bg-primary-50' : 'border-gray-200 hover:bg-gray-50'}">
										<input type="checkbox" checked={formData.capabilityCategories.includes(cap)} onchange={() => toggleCapability(cap)} class="rounded border-gray-300 text-primary-600 focus:ring-primary-500" />
										<span class="text-sm text-gray-700">{capLabel(cap)}</span>
									</label>
								{/each}
							</div>
							<!-- Custom capability input -->
							<div class="flex gap-2 mt-3">
								<input type="text" bind:value={customCapInput} placeholder="Add custom capability..." class="{inputCls}" onkeydown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addCustomCapability(); }}} />
								<button type="button" onclick={addCustomCapability} class="shrink-0 px-3 py-2 bg-primary-600 text-white rounded-xl text-sm font-semibold hover:bg-primary-700 transition-all">+ Add</button>
							</div>
							<!-- Selected capabilities as removable chips -->
							{#if formData.capabilityCategories.length > 0}
								<div class="flex flex-wrap gap-1.5 mt-3">
									{#each formData.capabilityCategories as cap}
										<span class="inline-flex items-center gap-1 px-2.5 py-1 bg-primary-50 text-primary-700 rounded-lg text-xs font-medium border border-primary-200">
											{capLabel(cap)}
											<button type="button" onclick={() => removeCapability(cap)} class="text-primary-400 hover:text-primary-700 ml-0.5">
												<svg class="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="3"><path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12"/></svg>
											</button>
										</span>
									{/each}
								</div>
							{/if}
						</div>

						<div class="grid grid-cols-2 gap-6">
							<div>
								<h4 class="text-sm font-semibold text-gray-700 mb-3">Input Modalities</h4>
								<div class="space-y-2">
									{#each allModalities as mod}
										<label class="flex items-center gap-2 p-2 rounded-lg border transition-all cursor-pointer {formData.inputModalities.includes(mod) ? 'border-primary-300 bg-primary-50' : 'border-gray-200 hover:bg-gray-50'}">
											<input type="checkbox" checked={formData.inputModalities.includes(mod)} onchange={() => toggleInputModality(mod)} class="rounded border-gray-300 text-primary-600 focus:ring-primary-500" />
											<span class="text-sm text-gray-700 capitalize">{mod}</span>
										</label>
									{/each}
								</div>
							</div>
							<div>
								<h4 class="text-sm font-semibold text-gray-700 mb-3">Output Modalities</h4>
								<div class="space-y-2">
									{#each allModalities as mod}
										<label class="flex items-center gap-2 p-2 rounded-lg border transition-all cursor-pointer {formData.outputModalities.includes(mod) ? 'border-primary-300 bg-primary-50' : 'border-gray-200 hover:bg-gray-50'}">
											<input type="checkbox" checked={formData.outputModalities.includes(mod)} onchange={() => toggleOutputModality(mod)} class="rounded border-gray-300 text-primary-600 focus:ring-primary-500" />
											<span class="text-sm text-gray-700 capitalize">{mod}</span>
										</label>
									{/each}
								</div>
							</div>
						</div>

					<!-- Tab: Settings & Tags -->
					{:else if formTab === 'settings'}
						<div class="grid grid-cols-2 gap-6">
							<div>
								<h4 class="text-sm font-semibold text-gray-700 mb-3">Settings</h4>
								<div class="space-y-3">
									<label class="flex items-center gap-3 p-2 rounded-lg border border-gray-200 hover:bg-gray-50 cursor-pointer transition-all">
										<input type="checkbox" bind:checked={formData.isActive} class="rounded border-gray-300 text-primary-600 focus:ring-primary-500" />
										<div><span class="text-sm font-medium text-gray-700">Active</span><p class="text-xs text-gray-500">Model is available for API calls</p></div>
									</label>
									<label class="flex items-center gap-3 p-2 rounded-lg border border-gray-200 hover:bg-gray-50 cursor-pointer transition-all">
										<input type="checkbox" bind:checked={formData.isFree} class="rounded border-gray-300 text-primary-600 focus:ring-primary-500" />
										<div><span class="text-sm font-medium text-gray-700">Free</span><p class="text-xs text-gray-500">No charge for usage</p></div>
									</label>
									<label class="flex items-center gap-3 p-2 rounded-lg border border-gray-200 hover:bg-gray-50 cursor-pointer transition-all">
										<input type="checkbox" bind:checked={formData.isPublic} class="rounded border-gray-300 text-primary-600 focus:ring-primary-500" />
										<div><span class="text-sm font-medium text-gray-700">Public</span><p class="text-xs text-gray-500">Visible in model listing</p></div>
									</label>
								</div>
							</div>
							<div>
								<h4 class="text-sm font-semibold text-gray-700 mb-3">Tags</h4>
								<!-- Preset tags -->
								<div class="space-y-2">
									{#each (['hot', 'recommended', 'new', 'deprecated'] as ModelTag[]) as tag}
										<button type="button" onclick={() => toggleFormTag(tag)} class="flex items-center gap-2 w-full p-2 rounded-lg border transition-all {formData.tags.includes(tag) ? tagStyle(tag) + ' ring-2 ring-offset-1 ring-primary-300 border-transparent' : 'border-gray-200 hover:bg-gray-50'}">
											<span class="text-sm">{tagEmoji(tag)}</span>
											<span class="text-sm font-medium capitalize">{tag}</span>
										</button>
									{/each}
								</div>
								<!-- Custom tag input -->
								<div class="flex gap-2 mt-3">
									<input type="text" bind:value={customTagInput} placeholder="Custom tag..." class="{inputCls}" onkeydown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addCustomTag(); }}} />
									<button type="button" onclick={addCustomTag} class="shrink-0 px-3 py-2 bg-primary-600 text-white rounded-xl text-sm font-semibold hover:bg-primary-700 transition-all">+</button>
								</div>
								<!-- All selected tags as removable chips -->
								{#if formData.tags.length > 0}
									<div class="flex flex-wrap gap-1.5 mt-3">
										{#each formData.tags as tag}
											<span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold {tagStyle(tag)}">
												{tagEmoji(tag)} {tag}
												<button type="button" onclick={() => removeTag(tag)} class="hover:opacity-70 ml-0.5">
													<svg class="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="3"><path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12"/></svg>
												</button>
											</span>
										{/each}
									</div>
								{/if}
							</div>
						</div>
					{/if}
				</div>

				<!-- Footer -->
				<div class="px-6 py-4 border-t border-gray-200 flex items-center justify-between shrink-0">
					<div class="flex gap-2">
						{#if formTab !== 'basic'}
							<button type="button" onclick={() => {
								const tabs = ['basic', 'pricing', 'capabilities', 'settings'];
								formTab = tabs[tabs.indexOf(formTab) - 1] as any;
							}} class="{btnSecondary}">Back</button>
						{/if}
					</div>
					<div class="flex gap-3">
						<button type="button" onclick={() => showCreateModal = false} class="{btnSecondary}">Cancel</button>
						{#if formTab !== 'settings'}
							<button type="button" onclick={() => {
								const tabs = ['basic', 'pricing', 'capabilities', 'settings'];
								formTab = tabs[tabs.indexOf(formTab) + 1] as any;
							}} class="{btnPrimary}">Next</button>
						{:else}
							<button type="submit" class="bg-gradient-to-r from-primary-600 to-primary-500 text-white rounded-xl px-6 py-2 text-sm font-semibold shadow-lg shadow-primary-500/30 hover:from-primary-700 hover:to-primary-600 transition-all">{editingModel ? 'Update Model' : 'Create Model'}</button>
						{/if}
					</div>
				</div>
			</form>
		</div>
	</div>
{/if}

<!-- Import Modal -->
{#if showImportModal}
	<div class="fixed inset-0 z-50 bg-gray-900/60 backdrop-blur-sm flex items-center justify-center p-4" onclick={() => showImportModal = false}>
		<div class="bg-white rounded-2xl shadow-2xl max-w-2xl w-full animate-scale-in overflow-y-auto max-h-[90vh]" onclick={(e) => e.stopPropagation()}>
			<div class="px-6 py-4 border-b border-gray-200">
				<h3 class="text-lg font-semibold text-gray-900">Import Models</h3>
				<p class="text-xs text-gray-500 mt-1">Current site: <strong>{$site === 'domestic' ? '国内站 (CNY)' : '海外站 (USD)'}</strong></p>
			</div>
			<div class="p-6 space-y-4">
				<div class="p-3 bg-blue-50 rounded-xl text-xs text-blue-700 space-y-1">
					<p>Exchange rate: <strong>1 USD = {$exchangeRate} CNY</strong></p>
					<p>Models with the same currency as current site will be imported as-is. Models with different currency will be converted if enabled below.</p>
				</div>

				<!-- File upload + paste -->
				<div class="flex gap-3">
					<label class="flex-1 flex items-center justify-center gap-2 p-4 border-2 border-dashed border-gray-300 rounded-xl cursor-pointer hover:border-primary-400 hover:bg-primary-50/30 transition-all">
						<svg class="w-5 h-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg>
						<span class="text-sm text-gray-600">Upload JSON file</span>
						<input type="file" accept=".json" class="hidden" onchange={handleImportFileUpload} />
					</label>
				</div>

				<div>
					<label class="{labelCls}">Or paste JSON data</label>
					<textarea bind:value={importText} rows="6" placeholder="Paste JSON array of models here..." class="{inputCls} font-mono"></textarea>
				</div>

				<!-- Currency conversion toggle -->
				<label class="flex items-center gap-3 p-3 rounded-xl border border-gray-200 hover:bg-gray-50 cursor-pointer transition-all">
					<input type="checkbox" bind:checked={importConvertCurrency} class="rounded border-gray-300 text-primary-600 focus:ring-primary-500" />
					<div>
						<span class="text-sm font-medium text-gray-700">Convert foreign currency prices</span>
						<p class="text-xs text-gray-500">{$site === 'domestic' ? 'USD models → CNY (×' + $exchangeRate + '), CNY models stay as-is' : 'CNY models → USD (÷' + $exchangeRate + '), USD models stay as-is'}</p>
					</div>
				</label>

				{#if importError}
					<div class="p-3 bg-red-50 rounded-xl text-xs text-red-700">{importError}</div>
				{/if}
				<button type="button" onclick={parseImport} disabled={!importText.trim()} class="{btnSecondary} disabled:opacity-40">Parse & Preview</button>

				{#if importParsed.length > 0}
					<div class="border border-gray-200 rounded-xl overflow-hidden">
						<table class="table">
							<thead><tr><th>Model</th><th>Currency</th><th>Input</th><th>Output</th><th>Convert?</th></tr></thead>
							<tbody>
								{#each importParsed.slice(0, 10) as m}
									{@const siteCurrency = $site === 'domestic' ? 'CNY' : 'USD'}
									{@const willConvert = importConvertCurrency && m.originalCurrency !== siteCurrency}
									<tr>
										<td class="text-sm font-medium">{m.displayName || m.modelName}</td>
										<td><span class="px-2 py-0.5 rounded-full text-xs font-semibold {m.originalCurrency === 'USD' ? 'bg-blue-100 text-blue-700' : 'bg-red-100 text-red-700'}">{m.originalCurrency}</span></td>
										<td class="text-sm">{m.originalCurrency === 'USD' ? '$' : '¥'}{m.inputPrice.toFixed(2)}</td>
										<td class="text-sm">{m.originalCurrency === 'USD' ? '$' : '¥'}{m.outputPrice.toFixed(2)}</td>
										<td>
											{#if willConvert}
												<span class="px-2 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-700">→ {siteCurrency}</span>
											{:else}
												<span class="text-xs text-gray-400">No</span>
											{/if}
										</td>
									</tr>
								{/each}
							</tbody>
						</table>
						{#if importParsed.length > 10}<p class="p-2 text-xs text-gray-500 text-center">...and {importParsed.length - 10} more</p>{/if}
					</div>
					<div class="flex justify-end gap-3">
						<button onclick={() => showImportModal = false} class="{btnSecondary}">Cancel</button>
						<button onclick={executeImport} class="{btnPrimary}">Import {importParsed.length} Models</button>
					</div>
				{/if}
			</div>
		</div>
	</div>
{/if}

<!-- Export Modal -->
{#if showExportModal}
	<div class="fixed inset-0 z-50 bg-gray-900/60 backdrop-blur-sm flex items-center justify-center p-4" onclick={() => showExportModal = false}>
		<div class="bg-white rounded-2xl shadow-2xl max-w-lg w-full animate-scale-in" onclick={(e) => e.stopPropagation()}>
			<div class="px-6 py-4 border-b border-gray-200">
				<h3 class="text-lg font-semibold text-gray-900">Export Models</h3>
			</div>
			<div class="p-6 space-y-4">
				<div class="space-y-2">
					{#each [['all', `All models (${filteredModels.length})`], ['usd', `USD models only (${filteredModels.filter(m => m.originalCurrency === 'USD').length})`], ['cny', `CNY models only (${filteredModels.filter(m => m.originalCurrency === 'CNY').length})`], ['selected', `Selected models (${selectedIds.size})`]] as [val, label]}
						<label class="flex items-center gap-3 p-3 rounded-xl border border-gray-200 hover:bg-gray-50 cursor-pointer transition-all {exportScope === val ? 'border-primary-300 bg-primary-50' : ''}">
							<input type="radio" name="export" value={val} bind:group={exportScope} class="text-primary-600 focus:ring-primary-500" />
							<span class="text-sm text-gray-700">{label}</span>
						</label>
					{/each}
				</div>
				<div class="p-3 bg-gray-50 rounded-xl text-xs text-gray-600">
					Exported JSON preserves original currency and prices. Import on the other site to apply exchange rate conversion.
				</div>
				<div class="flex justify-end gap-3 pt-4 border-t border-gray-200">
					<button onclick={() => showExportModal = false} class="{btnSecondary}">Cancel</button>
					<button onclick={executeExport} disabled={exportScope === 'selected' && selectedIds.size === 0} class="{btnPrimary} disabled:opacity-50">Export JSON</button>
				</div>
			</div>
		</div>
	</div>
{/if}

<!-- Batch Edit Modal -->
{#if showBatchEditModal}
	<div class="fixed inset-0 z-50 bg-gray-900/60 backdrop-blur-sm flex items-center justify-center p-4" onclick={() => showBatchEditModal = false}>
		<div class="bg-white rounded-2xl shadow-2xl max-w-lg w-full animate-scale-in" onclick={(e) => e.stopPropagation()}>
			<div class="px-6 py-4 border-b border-gray-200">
				<h3 class="text-lg font-semibold text-gray-900">Batch Edit ({selectedIds.size} models)</h3>
			</div>
			<div class="p-6 space-y-4">
				<div>
					<label class="{labelCls}">Operation</label>
					<select bind:value={batchField} class="{inputCls}">
						<option value="price_multiplier">Price Multiplier</option>
						<option value="category">Set Category</option>
						<option value="tier">Set Tier</option>
					</select>
				</div>
				{#if batchField === 'price_multiplier'}
					<div><label class="{labelCls}">Multiplier</label><input type="number" step="0.01" bind:value={batchValue} class="{inputCls}" /><p class="text-xs text-gray-500 mt-1">e.g., 1.1 = 10% increase, 0.9 = 10% decrease</p></div>
				{:else if batchField === 'category'}
					<div><select bind:value={batchCategory} class="{inputCls}"><option>Text</option><option>Image</option><option>Audio</option><option>Embedding</option></select></div>
				{:else}
					<div><select bind:value={batchTier} class="{inputCls}"><option>Premium</option><option>Standard</option><option>Economy</option></select></div>
				{/if}
				<div class="flex justify-end gap-3 pt-4 border-t border-gray-200">
					<button onclick={() => showBatchEditModal = false} class="{btnSecondary}">Cancel</button>
					<button onclick={executeBatchEdit} class="{btnPrimary}">Apply</button>
				</div>
			</div>
		</div>
	</div>
{/if}

<!-- API Example Modal -->
{#if showApiModal && apiModel}
	<div class="fixed inset-0 z-50 bg-gray-900/60 backdrop-blur-sm flex items-center justify-center p-4" onclick={() => showApiModal = false}>
		<div class="bg-white rounded-2xl shadow-2xl max-w-2xl w-full animate-scale-in" onclick={(e) => e.stopPropagation()}>
			<div class="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
				<h3 class="text-lg font-semibold text-gray-900">API Example - {apiModel.displayName}</h3>
				<button onclick={() => showApiModal = false} class="text-gray-400 hover:text-gray-600"><svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/></svg></button>
			</div>
			<div class="p-6">
				<div class="flex gap-1 mb-4 bg-gray-100 rounded-xl p-1">
					{#each (['curl', 'python', 'nodejs'] as const) as tab}
						<button onclick={() => activeApiTab = tab} class="flex-1 py-2 px-3 text-sm font-semibold rounded-lg transition-all {activeApiTab === tab ? 'bg-white text-primary-700 shadow-sm' : 'text-gray-600 hover:text-gray-900'}">{tab === 'nodejs' ? 'Node.js' : tab.charAt(0).toUpperCase() + tab.slice(1)}</button>
					{/each}
				</div>
				<div class="relative">
					<pre class="bg-gray-900 text-gray-100 p-4 rounded-xl font-mono text-sm overflow-x-auto whitespace-pre-wrap">{getApiCode(apiModel, activeApiTab)}</pre>
					<button onclick={() => { copyToClipboard(getApiCode(apiModel!, activeApiTab)); toast.success('Copied!'); }} class="absolute top-3 right-3 px-3 py-1.5 bg-gray-700 hover:bg-gray-600 text-gray-200 rounded-lg text-xs font-semibold transition-all">Copy</button>
				</div>
			</div>
		</div>
	</div>
{/if}

<!-- Calculator Modal -->
{#if showCalcModal && calcModel}
	<div class="fixed inset-0 z-50 bg-gray-900/60 backdrop-blur-sm flex items-center justify-center p-4" onclick={() => showCalcModal = false}>
		<div class="bg-white rounded-2xl shadow-2xl max-w-lg w-full animate-scale-in" onclick={(e) => e.stopPropagation()}>
			<div class="px-6 py-4 border-b border-gray-200">
				<h3 class="text-lg font-semibold text-gray-900">Pricing Calculator - {calcModel.displayName}</h3>
				<p class="text-xs text-gray-500">Original currency: <strong>{calcModel.originalCurrency}</strong></p>
			</div>
			<div class="p-6 space-y-4">
				<div class="grid grid-cols-2 gap-4">
					<div><label class="{labelCls}">Input Tokens</label><input type="number" bind:value={calcInput} class="{inputCls}" /></div>
					<div><label class="{labelCls}">Output Tokens</label><input type="number" bind:value={calcOutput} class="{inputCls}" /></div>
				</div>
				<div class="bg-gray-50 rounded-xl p-4 space-y-2">
					<div class="flex justify-between text-sm"><span class="text-gray-600">Input</span><span class="font-medium">{calcModel.originalCurrency === 'USD' ? '$' : '¥'}{calcModel.inputPrice} x {formatNumber(calcInput)} / 1M</span></div>
					<div class="flex justify-between text-sm"><span class="text-gray-600">Output</span><span class="font-medium">{calcModel.originalCurrency === 'USD' ? '$' : '¥'}{calcModel.outputPrice} x {formatNumber(calcOutput)} / 1M</span></div>
					<hr class="border-gray-200" />
					<div class="flex justify-between text-base font-bold">
						<span>Total ({calcModel.originalCurrency})</span>
						<span>{calcModel.originalCurrency === 'USD' ? '$' : '¥'}{((calcInput / 1_000_000) * calcModel.inputPrice + (calcOutput / 1_000_000) * calcModel.outputPrice).toFixed(6)}</span>
					</div>
					<div class="flex justify-between text-sm text-gray-500">
						<span>Converted ({calcModel.originalCurrency === 'USD' ? 'CNY' : 'USD'})</span>
						<span>≈ {calcModel.originalCurrency === 'USD' ? '¥' : '$'}{convertPrice((calcInput / 1_000_000) * calcModel.inputPrice + (calcOutput / 1_000_000) * calcModel.outputPrice, calcModel.originalCurrency, calcModel.originalCurrency === 'USD' ? 'CNY' : 'USD', $exchangeRate).toFixed(6)}</span>
					</div>
				</div>
				<div class="flex justify-end">
					<button onclick={() => showCalcModal = false} class="{btnSecondary}">Close</button>
				</div>
			</div>
		</div>
	</div>
{/if}

<!-- Delete Confirmation -->
{#if showDeleteConfirm}
	<div class="fixed inset-0 z-50 bg-gray-900/60 backdrop-blur-sm flex items-center justify-center p-4" onclick={() => showDeleteConfirm = false}>
		<div class="bg-white rounded-2xl shadow-2xl max-w-md w-full animate-scale-in p-6" onclick={(e) => e.stopPropagation()}>
			<div class="flex items-center gap-3 mb-4">
				<div class="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center"><svg class="w-5 h-5 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z" /></svg></div>
				<div>
					<h3 class="text-lg font-semibold text-gray-900">Delete Model</h3>
					<p class="text-sm text-gray-500">Are you sure you want to delete "{deleteModelName}"?</p>
				</div>
			</div>
			<div class="flex justify-end gap-3">
				<button onclick={() => showDeleteConfirm = false} class="{btnSecondary}">Cancel</button>
				<button onclick={executeDelete} class="bg-red-600 text-white hover:bg-red-700 rounded-xl px-4 py-2 text-sm font-semibold transition-all">Delete</button>
			</div>
		</div>
	</div>
{/if}
