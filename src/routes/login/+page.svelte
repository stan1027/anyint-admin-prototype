<script lang="ts">
	import { goto } from '$app/navigation';
	import { auth } from '$lib/stores/auth.store.js';

	let username = $state('');
	let password = $state('');
	let error = $state('');
	let loading = $state(false);

	async function handleLogin(e: Event) {
		e.preventDefault();
		error = '';
		loading = true;
		const result = await auth.login(username, password);
		loading = false;
		if (result.success) {
			goto('/');
		} else {
			error = result.message || 'Login failed';
		}
	}
</script>

<div class="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-50 via-blue-50/30 to-gray-100 p-4">
	<div class="w-full max-w-md">
		<!-- Logo -->
		<div class="text-center mb-8">
			<div class="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-primary-600 to-primary-700 shadow-lg shadow-primary-500/30 mb-4">
				<svg class="w-8 h-8 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
					<path stroke-linecap="round" stroke-linejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
				</svg>
			</div>
			<h1 class="text-3xl font-bold text-gray-900">anyint</h1>
			<p class="text-gray-500 mt-1">Admin Console</p>
		</div>

		<!-- Login Card -->
		<div class="bg-white/80 backdrop-blur-xl rounded-2xl shadow-xl border border-white/50 p-8">
			<h2 class="text-xl font-semibold text-gray-900 mb-6">Sign In</h2>

			{#if error}
				<div class="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
					{error}
				</div>
			{/if}

			<form onsubmit={handleLogin} class="space-y-5">
				<div>
					<label for="username" class="block text-sm font-medium text-gray-700 mb-1.5">Username</label>
					<input
						id="username"
						type="text"
						bind:value={username}
						placeholder="admin"
						required
						class="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition-all"
					/>
				</div>

				<div>
					<label for="password" class="block text-sm font-medium text-gray-700 mb-1.5">Password</label>
					<input
						id="password"
						type="password"
						bind:value={password}
						placeholder="admin"
						required
						class="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition-all"
					/>
				</div>

				<button
					type="submit"
					disabled={loading}
					class="w-full py-2.5 px-4 bg-gradient-to-r from-primary-600 to-primary-500 text-white font-semibold rounded-xl shadow-lg shadow-primary-500/30 hover:from-primary-700 hover:to-primary-600 transition-all duration-200 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed"
				>
					{#if loading}
						<span class="spinner spinner-sm mr-2"></span>
						Signing in...
					{:else}
						Sign In
					{/if}
				</button>
			</form>

			<p class="mt-4 text-center text-xs text-gray-400">
				Demo: admin / admin
			</p>
		</div>
	</div>
</div>
