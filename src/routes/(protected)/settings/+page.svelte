<script lang="ts">
	import { siteStore } from '$lib/stores/site.store.js';
	import { mockSnapshots } from '$lib/stores/mock-data.js';
	import { toast } from '$lib/stores/toast.store.js';
	import { formatDate } from '$lib/utils/format.js';
	import type { ConfigSnapshot } from '$lib/types/index.js';

	const { site, exchangeRate, siteLabel, localCurrency } = siteStore;

	let snapshots = $state<ConfigSnapshot[]>([...mockSnapshots]);
	let rateInput = $state('');
	let snapshotDescription = $state('');
	let showRollbackConfirm = $state(false);
	let rollbackTarget = $state<ConfigSnapshot | null>(null);

	// Sync exchange rate to input
	$effect(() => {
		const unsub = exchangeRate.subscribe(v => { rateInput = v.toString(); });
		return unsub;
	});

	function saveRate() {
		const val = parseFloat(rateInput);
		if (isNaN(val) || val <= 0) {
			toast.error('Exchange rate must be a positive number');
			return;
		}
		siteStore.setExchangeRate(val);
		toast.success(`Exchange rate updated to ${val}`);
	}

	function recalculateAllPrices() {
		toast.info('Recalculating all prices based on new exchange rate...');
		setTimeout(() => {
			toast.success('All prices recalculated successfully');
		}, 1000);
	}

	function takeSnapshot() {
		if (!snapshotDescription.trim()) {
			toast.error('Please enter a description for the snapshot');
			return;
		}
		const newSnapshot: ConfigSnapshot = {
			id: 'snap-' + Date.now(),
			timestamp: new Date().toISOString(),
			user: 'admin',
			description: snapshotDescription,
			modelCount: 38
		};
		snapshots = [newSnapshot, ...snapshots];
		snapshotDescription = '';
		toast.success('Configuration snapshot created');
	}

	function confirmRollback(snapshot: ConfigSnapshot) {
		rollbackTarget = snapshot;
		showRollbackConfirm = true;
	}

	function executeRollback() {
		if (rollbackTarget) {
			toast.success(`Rolled back to "${rollbackTarget.description}"`);
		}
		showRollbackConfirm = false;
		rollbackTarget = null;
	}
</script>

<div class="space-y-6 animate-fade-in">
	<!-- Header -->
	<div>
		<h1 class="text-2xl font-bold text-gray-900">Settings</h1>
		<p class="text-sm text-gray-500 mt-1">Platform configuration and history</p>
	</div>

	<!-- Site Configuration -->
	<div class="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
		<h3 class="text-base font-bold text-gray-900 mb-4">Site Configuration</h3>
		<div class="space-y-4">
			<div class="grid grid-cols-1 md:grid-cols-3 gap-4">
				<div class="p-4 bg-gray-50 rounded-xl">
					<label class="block text-xs font-medium text-gray-500 mb-1">Current Site</label>
					<p class="text-sm font-semibold text-gray-900">{$siteLabel}</p>
				</div>
				<div class="p-4 bg-gray-50 rounded-xl">
					<label class="block text-xs font-medium text-gray-500 mb-1">Currency</label>
					<p class="text-sm font-semibold text-gray-900">{$localCurrency}</p>
				</div>
				<div class="p-4 bg-gray-50 rounded-xl">
					<label class="block text-xs font-medium text-gray-500 mb-1">Site Mode</label>
					<p class="text-sm font-semibold text-gray-900">{$site === 'domestic' ? 'Domestic (CN)' : 'Overseas (Global)'}</p>
				</div>
			</div>

			<div class="border-t border-gray-100 pt-4">
				<h4 class="text-sm font-semibold text-gray-700 mb-3">Exchange Rate (USD/CNY)</h4>
				<div class="flex items-center gap-3">
					<input
						type="number"
						step="0.01"
						bind:value={rateInput}
						class="w-32 px-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
					/>
					<button onclick={saveRate} class="bg-primary-600 text-white hover:bg-primary-700 rounded-xl px-4 py-2 text-sm font-semibold transition-all">
						Save
					</button>
					<button onclick={recalculateAllPrices} class="bg-white text-gray-700 border border-gray-200 hover:bg-gray-50 rounded-xl px-4 py-2 text-sm font-semibold transition-all">
						Recalculate All Prices
					</button>
				</div>
			</div>
		</div>
	</div>

	<!-- Config History -->
	<div class="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
		<div class="flex items-center justify-between mb-4">
			<h3 class="text-base font-bold text-gray-900">Config History</h3>
		</div>

		<!-- Take Snapshot -->
		<div class="flex items-center gap-3 mb-4 p-4 bg-gray-50 rounded-xl">
			<input
				type="text"
				bind:value={snapshotDescription}
				placeholder="Snapshot description..."
				class="flex-1 px-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 bg-white"
			/>
			<button onclick={takeSnapshot} class="bg-primary-600 text-white hover:bg-primary-700 rounded-xl px-4 py-2 text-sm font-semibold transition-all whitespace-nowrap">
				Take Snapshot
			</button>
		</div>

		<!-- Snapshots Table -->
		<div class="overflow-x-auto">
			<table class="table">
				<thead>
					<tr>
						<th>Timestamp</th>
						<th>User</th>
						<th>Description</th>
						<th>Models</th>
						<th>Actions</th>
					</tr>
				</thead>
				<tbody>
					{#each snapshots as snapshot (snapshot.id)}
						<tr>
							<td class="text-xs text-gray-500 whitespace-nowrap">{formatDate(snapshot.timestamp)}</td>
							<td class="text-sm">{snapshot.user}</td>
							<td class="font-medium text-sm">{snapshot.description}</td>
							<td>{snapshot.modelCount}</td>
							<td>
								<button
									onclick={() => confirmRollback(snapshot)}
									class="text-amber-600 hover:text-amber-700 text-sm font-medium"
								>
									Rollback
								</button>
							</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	</div>
</div>

<!-- Rollback Confirmation -->
{#if showRollbackConfirm}
	<div class="fixed inset-0 z-50 flex items-center justify-center p-4" onclick={() => showRollbackConfirm = false}>
		<div class="modal-overlay absolute inset-0"></div>
		<div class="modal-content relative max-w-sm w-full p-6" onclick={(e) => e.stopPropagation()}>
			<h2 class="text-lg font-bold text-gray-900 mb-2">Rollback Configuration</h2>
			<p class="text-sm text-gray-600 mb-2">Are you sure you want to rollback to:</p>
			<div class="p-3 bg-amber-50 rounded-xl mb-4">
				<p class="text-sm font-semibold text-amber-800">{rollbackTarget?.description}</p>
				<p class="text-xs text-amber-600 mt-1">{rollbackTarget ? formatDate(rollbackTarget.timestamp) : ''} - {rollbackTarget?.modelCount} models</p>
			</div>
			<p class="text-xs text-red-600 mb-4">This will revert all model configurations to this snapshot. This action cannot be undone.</p>
			<div class="flex justify-end gap-3">
				<button onclick={() => showRollbackConfirm = false} class="bg-white text-gray-700 border border-gray-200 hover:bg-gray-50 rounded-xl px-4 py-2 text-sm font-semibold">Cancel</button>
				<button onclick={executeRollback} class="bg-amber-600 text-white hover:bg-amber-700 rounded-xl px-4 py-2 text-sm font-semibold">Rollback</button>
			</div>
		</div>
	</div>
{/if}
