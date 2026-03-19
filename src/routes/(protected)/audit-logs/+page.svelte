<script lang="ts">
	import { mockAuditLogs } from '$lib/stores/mock-data.js';
	import { formatDate } from '$lib/utils/format.js';
	import type { AuditLogEntry } from '$lib/types/index.js';

	let logs = $state<AuditLogEntry[]>([...mockAuditLogs]);
	let expandedId = $state<string | null>(null);

	// Filters
	let filterAction = $state('all');
	let filterEntityType = $state('all');
	let filterSearch = $state('');
	let filterDateFrom = $state('');
	let filterDateTo = $state('');

	let filteredLogs = $derived(
		logs.filter(log => {
			if (filterAction !== 'all' && log.action !== filterAction) return false;
			if (filterEntityType !== 'all' && log.entityType !== filterEntityType) return false;
			if (filterSearch && !log.details.toLowerCase().includes(filterSearch.toLowerCase()) && !log.user.toLowerCase().includes(filterSearch.toLowerCase()) && !log.entityId.toLowerCase().includes(filterSearch.toLowerCase())) return false;
			if (filterDateFrom && new Date(log.timestamp) < new Date(filterDateFrom)) return false;
			if (filterDateTo && new Date(log.timestamp) > new Date(filterDateTo + 'T23:59:59')) return false;
			return true;
		})
	);

	const actionTypes = [...new Set(mockAuditLogs.map(l => l.action))];
	const entityTypes = [...new Set(mockAuditLogs.map(l => l.entityType))];

	function actionBadgeClass(action: string) {
		if (action === 'create') return 'bg-green-100 text-green-700';
		if (action.startsWith('update') || action === 'batch_edit' || action === 'apply_template' || action === 'update_tags') return 'bg-blue-100 text-blue-700';
		if (action === 'delete') return 'bg-red-100 text-red-700';
		if (action === 'batch_import' || action === 'export') return 'bg-purple-100 text-purple-700';
		if (action === 'toggle_active') return 'bg-yellow-100 text-yellow-700';
		if (action === 'send_notification') return 'bg-cyan-100 text-cyan-700';
		if (action === 'add_balance') return 'bg-emerald-100 text-emerald-700';
		if (action === 'snapshot') return 'bg-indigo-100 text-indigo-700';
		return 'bg-gray-100 text-gray-600';
	}

	function toggleExpand(id: string) {
		expandedId = expandedId === id ? null : id;
	}
</script>

<div class="space-y-6 animate-fade-in">
	<!-- Header -->
	<div>
		<h1 class="text-2xl font-bold text-gray-900">Audit Logs</h1>
		<p class="text-sm text-gray-500 mt-1">View all administrative actions and changes</p>
	</div>

	<!-- Filters -->
	<div class="bg-white rounded-2xl border border-gray-100 p-4 shadow-sm">
		<div class="flex flex-wrap gap-4 items-end">
			<div>
				<label class="block text-xs font-medium text-gray-500 mb-1">Date From</label>
				<input type="date" bind:value={filterDateFrom} class="px-3 py-1.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-500" />
			</div>
			<div>
				<label class="block text-xs font-medium text-gray-500 mb-1">Date To</label>
				<input type="date" bind:value={filterDateTo} class="px-3 py-1.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-500" />
			</div>
			<div>
				<label class="block text-xs font-medium text-gray-500 mb-1">Action</label>
				<select bind:value={filterAction} class="px-3 py-1.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-500">
					<option value="all">All Actions</option>
					{#each actionTypes as action}
						<option value={action}>{action.replace(/_/g, ' ')}</option>
					{/each}
				</select>
			</div>
			<div>
				<label class="block text-xs font-medium text-gray-500 mb-1">Entity Type</label>
				<select bind:value={filterEntityType} class="px-3 py-1.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-500">
					<option value="all">All Types</option>
					{#each entityTypes as type}
						<option value={type}>{type}</option>
					{/each}
				</select>
			</div>
			<div class="flex-1 min-w-[200px]">
				<label class="block text-xs font-medium text-gray-500 mb-1">Search</label>
				<input type="text" bind:value={filterSearch} placeholder="Search logs..." class="w-full px-3 py-1.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-500" />
			</div>
			<span class="text-xs text-gray-400 self-center">{filteredLogs.length} log(s)</span>
		</div>
	</div>

	<!-- Table -->
	<div class="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
		<div class="overflow-x-auto">
			<table class="table">
				<thead>
					<tr>
						<th></th>
						<th>Timestamp</th>
						<th>User</th>
						<th>Action</th>
						<th>Entity Type</th>
						<th>Entity ID</th>
						<th>Details</th>
					</tr>
				</thead>
				<tbody>
					{#each filteredLogs as log (log.id)}
						<tr class="cursor-pointer" onclick={() => toggleExpand(log.id)}>
							<td class="w-8">
								{#if log.changes}
									<svg class="w-4 h-4 text-gray-400 transition-transform {expandedId === log.id ? 'rotate-90' : ''}" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M9 5l7 7-7 7" /></svg>
								{/if}
							</td>
							<td class="text-xs text-gray-500 whitespace-nowrap">{formatDate(log.timestamp)}</td>
							<td class="text-sm font-medium">{log.user}</td>
							<td>
								<span class="px-2 py-0.5 rounded-full text-xs font-semibold {actionBadgeClass(log.action)}">
									{log.action.replace(/_/g, ' ')}
								</span>
							</td>
							<td class="text-sm text-gray-500">{log.entityType}</td>
							<td><span class="font-mono text-xs text-gray-500">{log.entityId}</span></td>
							<td class="max-w-[250px] truncate text-sm text-gray-600">{log.details}</td>
						</tr>
						{#if expandedId === log.id && log.changes}
							<tr>
								<td colspan="7" class="bg-gray-50 !border-b-2 !border-gray-200">
									<div class="p-4">
										<h4 class="text-sm font-semibold text-gray-700 mb-3">Change Details</h4>
										<div class="space-y-2">
											{#each Object.entries(log.changes) as [field, change]}
												<div class="flex items-center gap-4 text-sm">
													<span class="font-medium text-gray-600 w-32">{field}</span>
													<div class="flex items-center gap-2">
														<span class="px-2 py-0.5 rounded bg-red-50 text-red-700 font-mono text-xs line-through">{change.old}</span>
														<svg class="w-4 h-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M14 5l7 7m0 0l-7 7m7-7H3" /></svg>
														<span class="px-2 py-0.5 rounded bg-green-50 text-green-700 font-mono text-xs">{change.new}</span>
													</div>
												</div>
											{/each}
										</div>
									</div>
								</td>
							</tr>
						{/if}
					{/each}
				</tbody>
			</table>
		</div>
	</div>
</div>
