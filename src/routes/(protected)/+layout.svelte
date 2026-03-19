<script lang="ts">
	import { goto } from '$app/navigation';
	import { page } from '$app/stores';
	import { auth } from '$lib/stores/auth.store.js';
	import { theme } from '$lib/stores/theme.store.js';
	import { siteStore } from '$lib/stores/site.store.js';
	import { toast } from '$lib/stores/toast.store.js';
	import ToastContainer from '$lib/components/ui/ToastContainer.svelte';
	import SidebarIcon from '$lib/components/ui/SidebarIcon.svelte';
	import type { Snippet } from 'svelte';

	interface Props { children: Snippet; }
	let { children }: Props = $props();

	let collapsed = $state(false);
	let authChecked = $state(false);
	let editingRate = $state(false);
	let rateInput = $state('7.25');

	// Auth guard
	$effect(() => {
		auth.checkAuth().then(ok => {
			if (!ok) goto('/login', { replaceState: true });
			authChecked = true;
		});
	});

	// Theme init
	$effect(() => { theme.init(); });

	const { site, exchangeRate, siteLabel, localCurrency } = siteStore;

	// Sync rate input
	$effect(() => {
		const unsub = exchangeRate.subscribe(v => { rateInput = v.toString(); });
		return unsub;
	});

	function saveRate() {
		const val = parseFloat(rateInput);
		if (!isNaN(val) && val > 0) {
			siteStore.setExchangeRate(val);
			toast.success(`Exchange rate updated to ${val}`);
		}
		editingRate = false;
	}

	function toggleSite() {
		let currentSite: string = 'overseas';
		const unsub = site.subscribe(v => { currentSite = v; });
		unsub();
		const next = currentSite === 'overseas' ? 'domestic' : 'overseas';
		siteStore.setSite(next as 'domestic' | 'overseas');
		toast.info(`Switched to ${next === 'domestic' ? '国内站' : '海外站'}`);
	}

	const navGroups = [
		{
			label: 'Main',
			items: [
				{ path: '/', label: 'Dashboard', icon: 'Home' },
			]
		},
		{
			label: 'Model Management',
			items: [
				{ path: '/models', label: 'Models', icon: 'Cpu' },
				{ path: '/model-quotas', label: 'Model Quotas', icon: 'RefreshCw' },
				{ path: '/price-templates', label: 'Price Templates', icon: 'Tag' },
			]
		},
		{
			label: 'Operations',
			items: [
				{ path: '/operations', label: 'Operations', icon: 'Zap' },
				{ path: '/batch-campaigns', label: 'Campaigns', icon: 'CurrencyDollar' },
			]
		},
		{
			label: 'Users',
			items: [
				{ path: '/user-balance', label: 'User Balance', icon: 'Users' },
				{ path: '/notifications', label: 'Notifications', icon: 'Bell' },
				{ path: '/bug-feedbacks', label: 'Feedback', icon: 'ChatBubble' },
			]
		},
		{
			label: 'System',
			items: [
				{ path: '/audit-logs', label: 'Audit Logs', icon: 'ClipboardList' },
				{ path: '/settings', label: 'Settings', icon: 'Settings' },
			]
		},
	];

	function isActive(path: string): boolean {
		const current = $page.url.pathname;
		if (path === '/') return current === '/';
		return current.startsWith(path);
	}
</script>

{#if !authChecked}
	<div class="min-h-screen flex items-center justify-center">
		<div class="spinner spinner-lg text-primary-600"></div>
	</div>
{:else}
	<div class="flex h-screen overflow-hidden">
		<!-- Sidebar -->
		<aside class="flex flex-col {collapsed ? 'w-16' : 'w-64'} bg-slate-50 border-r border-slate-200/80 transition-all duration-300 shrink-0 relative">

			<!-- Logo -->
			<div class="flex items-center h-16 px-4 border-b border-slate-200/80">
				<div class="flex items-center justify-center w-8 h-8 rounded-lg bg-gradient-to-br from-primary-600 to-primary-700 shadow-md shadow-primary-500/20 shrink-0">
					<svg class="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5">
						<path stroke-linecap="round" stroke-linejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
					</svg>
				</div>
				{#if !collapsed}
					<span class="ml-3 text-lg font-bold gradient-text">anyint</span>
					<span class="ml-1 text-xs text-gray-400 font-medium">Admin</span>
				{/if}
			</div>

			<!-- Nav -->
			<nav class="flex-1 overflow-y-auto py-4 px-2 space-y-6">
				{#each navGroups as group}
					{#if !collapsed}
						<div class="px-2">
							<p class="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-2">{group.label}</p>
						</div>
					{/if}
					<div class="space-y-0.5">
						{#each group.items as item}
							<a
								href={item.path}
								class="flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium transition-all duration-200
									{isActive(item.path) ? 'sidebar-active text-primary-700' : 'text-gray-600 hover:bg-slate-100 hover:text-gray-900'}"
							>
								<SidebarIcon name={item.icon} class="w-5 h-5 shrink-0 {isActive(item.path) ? 'text-primary-600' : 'text-gray-400'}" />
								{#if !collapsed}
									<span>{item.label}</span>
								{/if}
							</a>
						{/each}
					</div>
				{/each}
			</nav>

			<!-- Bottom -->
			<div class="border-t border-slate-200/80 p-3 space-y-2">
				<!-- Theme toggle -->
				<button onclick={() => theme.toggle()} class="flex items-center gap-3 w-full px-3 py-2 rounded-xl text-sm text-gray-600 hover:bg-slate-100 transition-all">
					<svg class="w-5 h-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
						<path stroke-linecap="round" stroke-linejoin="round" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
					</svg>
					{#if !collapsed}<span>Theme</span>{/if}
				</button>

				<!-- Collapse -->
				<button onclick={() => collapsed = !collapsed} class="flex items-center gap-3 w-full px-3 py-2 rounded-xl text-sm text-gray-600 hover:bg-slate-100 transition-all">
					<SidebarIcon name={collapsed ? 'Menu' : 'ChevronLeft'} class="w-5 h-5 text-gray-400" />
					{#if !collapsed}<span>Collapse</span>{/if}
				</button>

				<!-- Logout -->
				<button onclick={() => { auth.logout(); goto('/login'); }} class="flex items-center gap-3 w-full px-3 py-2 rounded-xl text-sm text-red-600 hover:bg-red-50 transition-all">
					<SidebarIcon name="Exit" class="w-5 h-5" />
					{#if !collapsed}<span>Logout</span>{/if}
				</button>
			</div>
		</aside>

		<!-- Main area -->
		<div class="flex-1 flex flex-col overflow-hidden">
			<!-- Top bar -->
			<header class="h-14 bg-white border-b border-slate-200/80 flex items-center justify-between px-6 shrink-0">
				<!-- Site indicator -->
				<div class="flex items-center gap-3">
					<button onclick={toggleSite} class="flex items-center gap-2 px-3 py-1.5 rounded-lg transition-all hover:scale-105 active:scale-95
						{$site === 'domestic' ? 'bg-red-50 text-red-700 border border-red-200' : 'bg-blue-50 text-blue-700 border border-blue-200'}">
						<span class="w-2 h-2 rounded-full {$site === 'domestic' ? 'bg-red-500' : 'bg-blue-500'}"></span>
						<span class="text-xs font-semibold">{$siteLabel}</span>
					</button>
				</div>

				<!-- Exchange rate -->
				<div class="flex items-center gap-2">
					<span class="text-xs text-gray-500">USD/CNY:</span>
					{#if editingRate}
						<input
							type="number"
							step="0.01"
							bind:value={rateInput}
							onkeydown={(e) => { if (e.key === 'Enter') saveRate(); if (e.key === 'Escape') editingRate = false; }}
							onblur={saveRate}
							class="w-20 px-2 py-1 text-xs border border-primary-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
						/>
					{:else}
						<button onclick={() => editingRate = true} class="text-sm font-semibold text-gray-900 hover:text-primary-600 transition-colors cursor-pointer">
							{$exchangeRate}
						</button>
						<button onclick={() => editingRate = true} class="text-gray-400 hover:text-primary-600 transition-colors">
							<svg class="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
								<path stroke-linecap="round" stroke-linejoin="round" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
							</svg>
						</button>
					{/if}
				</div>

				<!-- Right section -->
				<div class="flex items-center gap-3">
					<span class="text-xs text-gray-500">{$localCurrency}</span>
					<div class="w-8 h-8 rounded-full bg-gradient-to-br from-primary-500 to-primary-700 flex items-center justify-center text-white text-xs font-bold shadow-md">
						A
					</div>
				</div>
			</header>

			<!-- Content -->
			<main class="flex-1 overflow-auto p-6 lg:p-8 bg-slate-100">
				{@render children()}
			</main>
		</div>
	</div>

	<ToastContainer />
{/if}
