<script lang="ts">
	import { toast } from '$lib/stores/toast.store.js';
	import { siteStore } from '$lib/stores/site.store.js';
	import { formatCurrency, formatDate } from '$lib/utils/format.js';

	const { localCurrency } = siteStore;

	// Form state
	let walletAddress = $state('');
	let amount = $state(0);
	let reason = $state('');
	let showResult = $state(false);
	let result = $state({ userId: '', balanceBefore: 0, balanceAfter: 0 });

	// Mock recent transactions
	let recentTransactions = $state([
		{ id: 1, userId: 'usr-101', walletAddress: 'alice@example.com', amount: 10.00, reason: 'Welcome bonus', balanceBefore: 5.00, balanceAfter: 15.00, timestamp: '2026-03-18T09:00:00Z' },
		{ id: 2, userId: 'usr-205', walletAddress: '0x1a2b...9f8e', amount: 50.00, reason: 'Refund for failed requests', balanceBefore: 12.50, balanceAfter: 62.50, timestamp: '2026-03-17T16:30:00Z' },
		{ id: 3, userId: 'usr-089', walletAddress: 'bob@company.com', amount: 25.00, reason: 'Enterprise credit top-up', balanceBefore: 100.00, balanceAfter: 125.00, timestamp: '2026-03-17T14:00:00Z' },
		{ id: 4, userId: 'usr-312', walletAddress: 'charlie@dev.io', amount: 5.00, reason: 'Beta tester reward', balanceBefore: 0, balanceAfter: 5.00, timestamp: '2026-03-16T11:00:00Z' },
		{ id: 5, userId: 'usr-420', walletAddress: '0x5c6d...3a2b', amount: 100.00, reason: 'Compensation - service outage', balanceBefore: 45.00, balanceAfter: 145.00, timestamp: '2026-03-15T08:00:00Z' },
	]);

	function addBalance() {
		if (!walletAddress.trim()) {
			toast.error('Please enter a wallet address or email');
			return;
		}
		if (amount <= 0) {
			toast.error('Amount must be greater than 0');
			return;
		}

		// Mock response
		const mockBefore = Math.round(Math.random() * 100 * 100) / 100;
		result = {
			userId: 'usr-' + Math.floor(Math.random() * 1000),
			balanceBefore: mockBefore,
			balanceAfter: mockBefore + amount
		};
		showResult = true;

		// Add to recent transactions
		recentTransactions = [{
			id: Date.now(),
			userId: result.userId,
			walletAddress: walletAddress,
			amount: amount,
			reason: reason || 'Manual balance addition',
			balanceBefore: result.balanceBefore,
			balanceAfter: result.balanceAfter,
			timestamp: new Date().toISOString()
		}, ...recentTransactions].slice(0, 10);

		toast.success(`Added ${formatCurrency(amount, $localCurrency)} to ${walletAddress}`);

		// Reset form
		walletAddress = '';
		amount = 0;
		reason = '';
	}
</script>

<div class="space-y-6 animate-fade-in">
	<!-- Header -->
	<div>
		<h1 class="text-2xl font-bold text-gray-900">User Balance</h1>
		<p class="text-sm text-gray-500 mt-1">Add credits to user accounts</p>
	</div>

	<div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
		<!-- Add Balance Form -->
		<div class="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
			<h3 class="text-base font-bold text-gray-900 mb-4">Add Balance</h3>
			<div class="space-y-4">
				<div>
					<label class="block text-sm font-medium text-gray-700 mb-1">Wallet Address / Email</label>
					<input type="text" bind:value={walletAddress} class="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-500" placeholder="Enter wallet address or email" />
				</div>
				<div>
					<label class="block text-sm font-medium text-gray-700 mb-1">Amount ({$localCurrency})</label>
					<input type="number" step="0.01" bind:value={amount} min="0.01" class="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-500" placeholder="0.00" />
				</div>
				<div>
					<label class="block text-sm font-medium text-gray-700 mb-1">Reason</label>
					<textarea bind:value={reason} rows={3} class="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 resize-none" placeholder="Reason for adding balance"></textarea>
				</div>
				<button onclick={addBalance} class="w-full bg-primary-600 text-white hover:bg-primary-700 rounded-xl px-4 py-2.5 text-sm font-semibold transition-all">
					Add Balance
				</button>
			</div>
		</div>

		<!-- Result -->
		<div class="space-y-6">
			{#if showResult}
				<div class="bg-white rounded-2xl border border-green-200 p-6 shadow-sm animate-scale-in">
					<div class="flex items-center gap-3 mb-4">
						<div class="w-10 h-10 rounded-full bg-green-100 flex items-center justify-center">
							<svg class="w-5 h-5 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" /></svg>
						</div>
						<h3 class="text-base font-bold text-green-700">Balance Added Successfully</h3>
					</div>
					<div class="space-y-2">
						<div class="flex justify-between text-sm">
							<span class="text-gray-500">User ID</span>
							<span class="font-mono font-semibold">{result.userId}</span>
						</div>
						<div class="flex justify-between text-sm">
							<span class="text-gray-500">Balance Before</span>
							<span class="font-semibold">{formatCurrency(result.balanceBefore, $localCurrency)}</span>
						</div>
						<div class="flex justify-between text-sm">
							<span class="text-gray-500">Balance After</span>
							<span class="font-semibold text-green-600">{formatCurrency(result.balanceAfter, $localCurrency)}</span>
						</div>
					</div>
				</div>
			{/if}

			<!-- Info card -->
			<div class="bg-blue-50 rounded-2xl border border-blue-100 p-5">
				<div class="flex gap-3">
					<svg class="w-5 h-5 text-blue-600 shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
					<div>
						<p class="text-sm font-medium text-blue-800 mb-1">How it works</p>
						<p class="text-xs text-blue-600">Enter the user's wallet address or email and the amount to add. The balance will be credited immediately and an audit log entry will be created.</p>
					</div>
				</div>
			</div>
		</div>
	</div>

	<!-- Recent Transactions -->
	<div class="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
		<h3 class="text-base font-bold text-gray-900 mb-4">Recent Transactions</h3>
		<div class="overflow-x-auto">
			<table class="table">
				<thead>
					<tr>
						<th>User ID</th>
						<th>Address/Email</th>
						<th>Amount</th>
						<th>Reason</th>
						<th>Before</th>
						<th>After</th>
						<th>Time</th>
					</tr>
				</thead>
				<tbody>
					{#each recentTransactions as tx (tx.id)}
						<tr>
							<td><span class="font-mono text-xs">{tx.userId}</span></td>
							<td class="text-sm max-w-[150px] truncate">{tx.walletAddress}</td>
							<td class="font-semibold text-green-600">+{formatCurrency(tx.amount, $localCurrency)}</td>
							<td class="text-sm text-gray-500 max-w-[200px] truncate">{tx.reason}</td>
							<td class="text-sm">{formatCurrency(tx.balanceBefore, $localCurrency)}</td>
							<td class="text-sm font-semibold">{formatCurrency(tx.balanceAfter, $localCurrency)}</td>
							<td class="text-xs text-gray-400">{formatDate(tx.timestamp)}</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	</div>
</div>
