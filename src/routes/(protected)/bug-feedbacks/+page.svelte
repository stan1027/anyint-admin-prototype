<script lang="ts">
	import { mockFeedbacks } from '$lib/stores/mock-data.js';
	import { toast } from '$lib/stores/toast.store.js';
	import { formatDate } from '$lib/utils/format.js';
	import type { BugFeedback } from '$lib/types/index.js';

	let feedbacks = $state<BugFeedback[]>([...mockFeedbacks]);
	let expandedId = $state<string | null>(null);

	// Filters
	let filterSeverity = $state('all');
	let filterStatus = $state('all');

	let filteredFeedbacks = $derived(
		feedbacks.filter(f => {
			if (filterSeverity !== 'all' && f.severity !== filterSeverity) return false;
			if (filterStatus !== 'all' && f.status !== filterStatus) return false;
			return true;
		})
	);

	// Stats
	let totalFeedbacks = $derived(feedbacks.length);
	let openFeedbacks = $derived(feedbacks.filter(f => f.status === 'open').length);
	let inProgressFeedbacks = $derived(feedbacks.filter(f => f.status === 'in_progress').length);
	let resolvedFeedbacks = $derived(feedbacks.filter(f => f.status === 'resolved' || f.status === 'closed').length);

	function severityBadgeClass(severity: string) {
		switch (severity) {
			case 'low': return 'bg-gray-100 text-gray-600';
			case 'medium': return 'bg-yellow-100 text-yellow-700';
			case 'high': return 'bg-orange-100 text-orange-700';
			case 'critical': return 'bg-red-100 text-red-700';
			default: return 'bg-gray-100 text-gray-600';
		}
	}

	function statusBadgeClass(status: string) {
		switch (status) {
			case 'open': return 'bg-blue-100 text-blue-700';
			case 'in_progress': return 'bg-yellow-100 text-yellow-700';
			case 'resolved': return 'bg-green-100 text-green-700';
			case 'closed': return 'bg-gray-100 text-gray-600';
			default: return 'bg-gray-100 text-gray-600';
		}
	}

	const statuses: Array<BugFeedback['status']> = ['open', 'in_progress', 'resolved', 'closed'];

	function changeStatus(feedback: BugFeedback, newStatus: string) {
		feedbacks = feedbacks.map(f =>
			f.id === feedback.id ? { ...f, status: newStatus as BugFeedback['status'] } : f
		);
		toast.success(`Status changed to ${newStatus.replace(/_/g, ' ')}`);
	}

	function toggleExpand(id: string) {
		expandedId = expandedId === id ? null : id;
	}
</script>

<div class="space-y-6 animate-fade-in">
	<!-- Header -->
	<div>
		<h1 class="text-2xl font-bold text-gray-900">Bug Feedbacks</h1>
		<p class="text-sm text-gray-500 mt-1">Review and manage user-submitted bugs and feedback</p>
	</div>

	<!-- Stats -->
	<div class="grid grid-cols-1 md:grid-cols-4 gap-4">
		<div class="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
			<span class="text-xs font-medium text-gray-500">Total</span>
			<p class="text-2xl font-bold text-gray-900 mt-1">{totalFeedbacks}</p>
		</div>
		<div class="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
			<span class="text-xs font-medium text-gray-500">Open</span>
			<p class="text-2xl font-bold text-blue-600 mt-1">{openFeedbacks}</p>
		</div>
		<div class="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
			<span class="text-xs font-medium text-gray-500">In Progress</span>
			<p class="text-2xl font-bold text-yellow-600 mt-1">{inProgressFeedbacks}</p>
		</div>
		<div class="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
			<span class="text-xs font-medium text-gray-500">Resolved</span>
			<p class="text-2xl font-bold text-green-600 mt-1">{resolvedFeedbacks}</p>
		</div>
	</div>

	<!-- Filters -->
	<div class="bg-white rounded-2xl border border-gray-100 p-4 shadow-sm flex flex-wrap gap-4 items-center">
		<div class="flex items-center gap-2">
			<label class="text-sm font-medium text-gray-700">Severity:</label>
			<select bind:value={filterSeverity} class="px-3 py-1.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-500">
				<option value="all">All</option>
				<option value="low">Low</option>
				<option value="medium">Medium</option>
				<option value="high">High</option>
				<option value="critical">Critical</option>
			</select>
		</div>
		<div class="flex items-center gap-2">
			<label class="text-sm font-medium text-gray-700">Status:</label>
			<select bind:value={filterStatus} class="px-3 py-1.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-500">
				<option value="all">All</option>
				<option value="open">Open</option>
				<option value="in_progress">In Progress</option>
				<option value="resolved">Resolved</option>
				<option value="closed">Closed</option>
			</select>
		</div>
		<span class="text-xs text-gray-400 ml-auto">{filteredFeedbacks.length} result(s)</span>
	</div>

	<!-- Table -->
	<div class="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
		<div class="overflow-x-auto">
			<table class="table">
				<thead>
					<tr>
						<th></th>
						<th>Type</th>
						<th>Description</th>
						<th>Severity</th>
						<th>Status</th>
						<th>Contact</th>
						<th>Created</th>
					</tr>
				</thead>
				<tbody>
					{#each filteredFeedbacks as feedback (feedback.id)}
						<tr class="cursor-pointer" onclick={() => toggleExpand(feedback.id)}>
							<td class="w-8">
								<svg class="w-4 h-4 text-gray-400 transition-transform {expandedId === feedback.id ? 'rotate-90' : ''}" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M9 5l7 7-7 7" /></svg>
							</td>
							<td>
								<span class="px-2 py-0.5 rounded-full text-xs font-semibold {feedback.bugType === 'Feature Request' ? 'bg-purple-100 text-purple-700' : 'bg-blue-100 text-blue-700'}">
									{feedback.bugType}
								</span>
							</td>
							<td class="max-w-[300px] truncate text-sm">{feedback.description}</td>
							<td>
								<span class="px-2 py-0.5 rounded-full text-xs font-semibold {severityBadgeClass(feedback.severity)}">
									{feedback.severity}
								</span>
							</td>
							<td onclick={(e) => e.stopPropagation()}>
								<select
									value={feedback.status}
									onchange={(e) => changeStatus(feedback, (e.target as HTMLSelectElement).value)}
									class="px-2 py-1 border border-gray-200 rounded-lg text-xs font-medium focus:outline-none focus:ring-2 focus:ring-primary-500 {statusBadgeClass(feedback.status)}"
								>
									{#each statuses as s}
										<option value={s}>{s.replace(/_/g, ' ')}</option>
									{/each}
								</select>
							</td>
							<td class="text-sm text-gray-500">{feedback.contactInfo}</td>
							<td class="text-xs text-gray-400">{formatDate(feedback.createdAt)}</td>
						</tr>
						{#if expandedId === feedback.id}
							<tr>
								<td colspan="7" class="bg-gray-50 !border-b-2 !border-gray-200">
									<div class="p-4">
										<h4 class="text-sm font-semibold text-gray-700 mb-2">Full Description</h4>
										<p class="text-sm text-gray-600 whitespace-pre-wrap">{feedback.description}</p>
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
