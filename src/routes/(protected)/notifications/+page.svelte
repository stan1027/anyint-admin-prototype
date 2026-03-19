<script lang="ts">
	import { mockNotifications } from '$lib/stores/mock-data.js';
	import { toast } from '$lib/stores/toast.store.js';
	import { formatDate, formatNumber } from '$lib/utils/format.js';
	import type { Notification } from '$lib/types/index.js';

	let notifications = $state<Notification[]>([...mockNotifications]);

	// Stats
	let totalNotifs = $derived(notifications.length);
	let sentNotifs = $derived(notifications.filter(n => n.status === 'sent').length);
	let scheduledNotifs = $derived(notifications.filter(n => n.status === 'scheduled').length);
	let draftNotifs = $derived(notifications.filter(n => n.status === 'draft').length);

	// Modal state
	let showModal = $state(false);
	let showDeleteConfirm = $state(false);
	let showScheduleModal = $state(false);
	let editingNotif = $state<Notification | null>(null);
	let deleteTarget = $state<Notification | null>(null);
	let scheduleTarget = $state<Notification | null>(null);

	// Form
	let formTitle = $state('');
	let formContent = $state('');
	let formType = $state<'activity_promotion' | 'system_announcement'>('system_announcement');
	let formTarget = $state<'all' | 'specific'>('all');
	let formTargetUserIds = $state('');
	let formScheduleDate = $state('');

	const types: Array<'activity_promotion' | 'system_announcement'> = ['system_announcement', 'activity_promotion'];

	function openCreate() {
		editingNotif = null;
		formTitle = '';
		formContent = '';
		formType = 'system_announcement';
		formTarget = 'all';
		formTargetUserIds = '';
		showModal = true;
	}

	function openEdit(notif: Notification) {
		editingNotif = notif;
		formTitle = notif.title;
		formContent = notif.content;
		formType = notif.type;
		formTarget = notif.target;
		formTargetUserIds = notif.targetUserIds?.join(', ') || '';
		showModal = true;
	}

	function saveNotification() {
		if (!formTitle.trim() || !formContent.trim()) {
			toast.error('Title and content are required');
			return;
		}
		if (editingNotif) {
			notifications = notifications.map(n =>
				n.id === editingNotif!.id
					? { ...n, title: formTitle, content: formContent, type: formType, target: formTarget, targetUserIds: formTarget === 'specific' ? formTargetUserIds.split(',').map(s => s.trim()).filter(Boolean) : undefined }
					: n
			);
			toast.success(`Notification "${formTitle}" updated`);
		} else {
			const newNotif: Notification = {
				id: 'n-' + Date.now(),
				title: formTitle,
				content: formContent,
				type: formType,
				target: formTarget,
				targetUserIds: formTarget === 'specific' ? formTargetUserIds.split(',').map(s => s.trim()).filter(Boolean) : undefined,
				status: 'draft',
				recipientCount: 0,
				createdAt: new Date().toISOString()
			};
			notifications = [...notifications, newNotif];
			toast.success(`Notification "${formTitle}" created as draft`);
		}
		showModal = false;
	}

	function sendNotification(notif: Notification) {
		notifications = notifications.map(n =>
			n.id === notif.id
				? { ...n, status: 'sent' as const, sentAt: new Date().toISOString(), recipientCount: notif.target === 'all' ? 12450 : (notif.targetUserIds?.length || 0) }
				: n
		);
		toast.success(`"${notif.title}" sent successfully`);
	}

	function openSchedule(notif: Notification) {
		scheduleTarget = notif;
		formScheduleDate = '';
		showScheduleModal = true;
	}

	function scheduleNotification() {
		if (!formScheduleDate || !scheduleTarget) {
			toast.error('Please select a date and time');
			return;
		}
		notifications = notifications.map(n =>
			n.id === scheduleTarget!.id
				? { ...n, status: 'scheduled' as const, scheduledAt: new Date(formScheduleDate).toISOString() }
				: n
		);
		toast.success(`"${scheduleTarget.title}" scheduled`);
		showScheduleModal = false;
	}

	function confirmDelete(notif: Notification) {
		deleteTarget = notif;
		showDeleteConfirm = true;
	}

	function executeDelete() {
		if (deleteTarget) {
			notifications = notifications.filter(n => n.id !== deleteTarget!.id);
			toast.success(`Notification deleted`);
		}
		showDeleteConfirm = false;
		deleteTarget = null;
	}

	function typeBadgeClass(type: string) {
		return type === 'system_announcement' ? 'bg-blue-100 text-blue-700' : 'bg-purple-100 text-purple-700';
	}

	function statusBadgeClass(status: string) {
		switch (status) {
			case 'sent': return 'bg-green-100 text-green-700';
			case 'scheduled': return 'bg-yellow-100 text-yellow-700';
			case 'draft': return 'bg-gray-100 text-gray-600';
			case 'cancelled': return 'bg-red-100 text-red-700';
			default: return 'bg-gray-100 text-gray-600';
		}
	}

	function typeLabel(type: string) {
		return type.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
	}
</script>

<div class="space-y-6 animate-fade-in">
	<!-- Header -->
	<div class="flex items-center justify-between">
		<div>
			<h1 class="text-2xl font-bold text-gray-900">Notifications</h1>
			<p class="text-sm text-gray-500 mt-1">Create and manage user notifications</p>
		</div>
		<button onclick={openCreate} class="bg-primary-600 text-white hover:bg-primary-700 rounded-xl px-4 py-2 text-sm font-semibold transition-all">
			+ New Notification
		</button>
	</div>

	<!-- Stats -->
	<div class="grid grid-cols-1 md:grid-cols-4 gap-4">
		<div class="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
			<span class="text-xs font-medium text-gray-500">Total</span>
			<p class="text-2xl font-bold text-gray-900 mt-1">{totalNotifs}</p>
		</div>
		<div class="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
			<span class="text-xs font-medium text-gray-500">Sent</span>
			<p class="text-2xl font-bold text-green-600 mt-1">{sentNotifs}</p>
		</div>
		<div class="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
			<span class="text-xs font-medium text-gray-500">Scheduled</span>
			<p class="text-2xl font-bold text-yellow-600 mt-1">{scheduledNotifs}</p>
		</div>
		<div class="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
			<span class="text-xs font-medium text-gray-500">Draft</span>
			<p class="text-2xl font-bold text-gray-500 mt-1">{draftNotifs}</p>
		</div>
	</div>

	<!-- Table -->
	<div class="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
		<div class="overflow-x-auto">
			<table class="table">
				<thead>
					<tr>
						<th>Title</th>
						<th>Type</th>
						<th>Target</th>
						<th>Status</th>
						<th>Recipients</th>
						<th>Created</th>
						<th>Actions</th>
					</tr>
				</thead>
				<tbody>
					{#each notifications as notif (notif.id)}
						<tr>
							<td class="font-medium max-w-[200px] truncate">{notif.title}</td>
							<td><span class="px-2 py-0.5 rounded-full text-xs font-semibold {typeBadgeClass(notif.type)}">{typeLabel(notif.type)}</span></td>
							<td class="text-sm text-gray-500">{notif.target === 'all' ? 'All Users' : 'Specific'}</td>
							<td><span class="px-2 py-0.5 rounded-full text-xs font-semibold {statusBadgeClass(notif.status)}">{notif.status}</span></td>
							<td>{formatNumber(notif.recipientCount)}</td>
							<td class="text-xs text-gray-400">{formatDate(notif.createdAt)}</td>
							<td>
								<div class="flex items-center gap-2">
									<button onclick={() => openEdit(notif)} class="text-primary-600 hover:text-primary-700 text-sm font-medium">Edit</button>
									{#if notif.status === 'draft'}
										<button onclick={() => sendNotification(notif)} class="text-green-600 hover:text-green-700 text-sm font-medium">Send</button>
										<button onclick={() => openSchedule(notif)} class="text-yellow-600 hover:text-yellow-700 text-sm font-medium">Schedule</button>
									{/if}
									<button onclick={() => confirmDelete(notif)} class="text-red-600 hover:text-red-700 text-sm font-medium">Delete</button>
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
			<h2 class="text-lg font-bold text-gray-900 mb-4">{editingNotif ? 'Edit Notification' : 'Create Notification'}</h2>
			<div class="space-y-4">
				<div>
					<label class="block text-sm font-medium text-gray-700 mb-1">Title</label>
					<input type="text" bind:value={formTitle} class="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-500" placeholder="Notification title" />
				</div>
				<div>
					<label class="block text-sm font-medium text-gray-700 mb-1">Content</label>
					<textarea bind:value={formContent} rows={4} class="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 resize-none" placeholder="Notification content"></textarea>
				</div>
				<div class="grid grid-cols-2 gap-4">
					<div>
						<label class="block text-sm font-medium text-gray-700 mb-1">Type</label>
						<select bind:value={formType} class="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-500">
							{#each types as t}
								<option value={t}>{typeLabel(t)}</option>
							{/each}
						</select>
					</div>
					<div>
						<label class="block text-sm font-medium text-gray-700 mb-1">Target</label>
						<select bind:value={formTarget} class="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-500">
							<option value="all">All Users</option>
							<option value="specific">Specific Users</option>
						</select>
					</div>
				</div>
				{#if formTarget === 'specific'}
					<div>
						<label class="block text-sm font-medium text-gray-700 mb-1">Target User IDs (comma-separated)</label>
						<input type="text" bind:value={formTargetUserIds} class="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-500" placeholder="user-1, user-2, user-3" />
					</div>
				{/if}
			</div>
			<div class="flex justify-end gap-3 mt-6">
				<button onclick={() => showModal = false} class="bg-white text-gray-700 border border-gray-200 hover:bg-gray-50 rounded-xl px-4 py-2 text-sm font-semibold">Cancel</button>
				<button onclick={saveNotification} class="bg-primary-600 text-white hover:bg-primary-700 rounded-xl px-4 py-2 text-sm font-semibold">
					{editingNotif ? 'Update' : 'Create'}
				</button>
			</div>
		</div>
	</div>
{/if}

<!-- Schedule Modal -->
{#if showScheduleModal}
	<div class="fixed inset-0 z-50 flex items-center justify-center p-4" onclick={() => showScheduleModal = false}>
		<div class="modal-overlay absolute inset-0"></div>
		<div class="modal-content relative max-w-sm w-full p-6" onclick={(e) => e.stopPropagation()}>
			<h2 class="text-lg font-bold text-gray-900 mb-4">Schedule Notification</h2>
			<p class="text-sm text-gray-600 mb-4">Schedule "{scheduleTarget?.title}" for later delivery.</p>
			<div>
				<label class="block text-sm font-medium text-gray-700 mb-1">Date & Time</label>
				<input type="datetime-local" bind:value={formScheduleDate} class="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-500" />
			</div>
			<div class="flex justify-end gap-3 mt-6">
				<button onclick={() => showScheduleModal = false} class="bg-white text-gray-700 border border-gray-200 hover:bg-gray-50 rounded-xl px-4 py-2 text-sm font-semibold">Cancel</button>
				<button onclick={scheduleNotification} class="bg-yellow-500 text-white hover:bg-yellow-600 rounded-xl px-4 py-2 text-sm font-semibold">Schedule</button>
			</div>
		</div>
	</div>
{/if}

<!-- Delete Confirmation -->
{#if showDeleteConfirm}
	<div class="fixed inset-0 z-50 flex items-center justify-center p-4" onclick={() => showDeleteConfirm = false}>
		<div class="modal-overlay absolute inset-0"></div>
		<div class="modal-content relative max-w-sm w-full p-6" onclick={(e) => e.stopPropagation()}>
			<h2 class="text-lg font-bold text-gray-900 mb-2">Delete Notification</h2>
			<p class="text-sm text-gray-600 mb-6">Are you sure you want to delete "<strong>{deleteTarget?.title}</strong>"?</p>
			<div class="flex justify-end gap-3">
				<button onclick={() => showDeleteConfirm = false} class="bg-white text-gray-700 border border-gray-200 hover:bg-gray-50 rounded-xl px-4 py-2 text-sm font-semibold">Cancel</button>
				<button onclick={executeDelete} class="bg-red-600 text-white hover:bg-red-700 rounded-xl px-4 py-2 text-sm font-semibold">Delete</button>
			</div>
		</div>
	</div>
{/if}
