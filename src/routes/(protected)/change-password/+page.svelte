<script lang="ts">
	import { toast } from '$lib/stores/toast.store.js';

	let currentPassword = $state('');
	let newPassword = $state('');
	let confirmPassword = $state('');
	let showCurrent = $state(false);
	let showNew = $state(false);
	let showConfirm = $state(false);
	let isSubmitting = $state(false);

	// Password strength
	let hasMinLength = $derived(newPassword.length >= 8);
	let hasUppercase = $derived(/[A-Z]/.test(newPassword));
	let hasLowercase = $derived(/[a-z]/.test(newPassword));
	let hasNumber = $derived(/[0-9]/.test(newPassword));
	let strengthScore = $derived([hasMinLength, hasUppercase, hasLowercase, hasNumber].filter(Boolean).length);
	let strengthLabel = $derived(
		strengthScore === 0 ? '' :
		strengthScore === 1 ? 'Weak' :
		strengthScore === 2 ? 'Fair' :
		strengthScore === 3 ? 'Good' :
		'Strong'
	);
	let strengthColor = $derived(
		strengthScore <= 1 ? 'bg-red-500' :
		strengthScore === 2 ? 'bg-yellow-500' :
		strengthScore === 3 ? 'bg-blue-500' :
		'bg-green-500'
	);
	let passwordsMatch = $derived(newPassword === confirmPassword && confirmPassword.length > 0);

	async function handleSubmit() {
		if (!currentPassword) {
			toast.error('Please enter your current password');
			return;
		}
		if (!newPassword) {
			toast.error('Please enter a new password');
			return;
		}
		if (strengthScore < 3) {
			toast.error('Password is not strong enough');
			return;
		}
		if (!passwordsMatch) {
			toast.error('Passwords do not match');
			return;
		}

		isSubmitting = true;
		// Mock API call
		await new Promise(resolve => setTimeout(resolve, 1000));
		isSubmitting = false;

		toast.success('Password changed successfully');
		currentPassword = '';
		newPassword = '';
		confirmPassword = '';
	}
</script>

<div class="space-y-6 animate-fade-in max-w-lg">
	<!-- Header -->
	<div>
		<h1 class="text-2xl font-bold text-gray-900">Change Password</h1>
		<p class="text-sm text-gray-500 mt-1">Update your admin account password</p>
	</div>

	<!-- Form -->
	<div class="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
		<div class="space-y-5">
			<!-- Current Password -->
			<div>
				<label class="block text-sm font-medium text-gray-700 mb-1">Current Password</label>
				<div class="relative">
					<input
						type={showCurrent ? 'text' : 'password'}
						bind:value={currentPassword}
						class="w-full px-3 py-2 pr-10 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
						placeholder="Enter current password"
					/>
					<button
						type="button"
						onclick={() => showCurrent = !showCurrent}
						class="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
					>
						{#if showCurrent}
							<svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" /></svg>
						{:else}
							<svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path stroke-linecap="round" stroke-linejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>
						{/if}
					</button>
				</div>
			</div>

			<!-- New Password -->
			<div>
				<label class="block text-sm font-medium text-gray-700 mb-1">New Password</label>
				<div class="relative">
					<input
						type={showNew ? 'text' : 'password'}
						bind:value={newPassword}
						class="w-full px-3 py-2 pr-10 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
						placeholder="Enter new password"
					/>
					<button
						type="button"
						onclick={() => showNew = !showNew}
						class="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
					>
						{#if showNew}
							<svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" /></svg>
						{:else}
							<svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path stroke-linecap="round" stroke-linejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>
						{/if}
					</button>
				</div>

				<!-- Strength Indicator -->
				{#if newPassword.length > 0}
					<div class="mt-2">
						<div class="flex items-center gap-2 mb-1.5">
							<div class="flex-1 flex gap-1">
								{#each [1, 2, 3, 4] as i}
									<div class="h-1.5 flex-1 rounded-full {i <= strengthScore ? strengthColor : 'bg-gray-200'} transition-colors"></div>
								{/each}
							</div>
							<span class="text-xs font-medium {strengthScore <= 1 ? 'text-red-600' : strengthScore === 2 ? 'text-yellow-600' : strengthScore === 3 ? 'text-blue-600' : 'text-green-600'}">{strengthLabel}</span>
						</div>
						<div class="space-y-1">
							<div class="flex items-center gap-2 text-xs">
								<svg class="w-3.5 h-3.5 {hasMinLength ? 'text-green-500' : 'text-gray-300'}" fill="currentColor" viewBox="0 0 20 20"><path fill-rule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clip-rule="evenodd" /></svg>
								<span class="{hasMinLength ? 'text-green-700' : 'text-gray-500'}">At least 8 characters</span>
							</div>
							<div class="flex items-center gap-2 text-xs">
								<svg class="w-3.5 h-3.5 {hasUppercase ? 'text-green-500' : 'text-gray-300'}" fill="currentColor" viewBox="0 0 20 20"><path fill-rule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clip-rule="evenodd" /></svg>
								<span class="{hasUppercase ? 'text-green-700' : 'text-gray-500'}">Uppercase letter</span>
							</div>
							<div class="flex items-center gap-2 text-xs">
								<svg class="w-3.5 h-3.5 {hasLowercase ? 'text-green-500' : 'text-gray-300'}" fill="currentColor" viewBox="0 0 20 20"><path fill-rule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clip-rule="evenodd" /></svg>
								<span class="{hasLowercase ? 'text-green-700' : 'text-gray-500'}">Lowercase letter</span>
							</div>
							<div class="flex items-center gap-2 text-xs">
								<svg class="w-3.5 h-3.5 {hasNumber ? 'text-green-500' : 'text-gray-300'}" fill="currentColor" viewBox="0 0 20 20"><path fill-rule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clip-rule="evenodd" /></svg>
								<span class="{hasNumber ? 'text-green-700' : 'text-gray-500'}">Number</span>
							</div>
						</div>
					</div>
				{/if}
			</div>

			<!-- Confirm Password -->
			<div>
				<label class="block text-sm font-medium text-gray-700 mb-1">Confirm Password</label>
				<div class="relative">
					<input
						type={showConfirm ? 'text' : 'password'}
						bind:value={confirmPassword}
						class="w-full px-3 py-2 pr-10 border rounded-xl text-sm focus:outline-none focus:ring-2
							{confirmPassword.length > 0 ? (passwordsMatch ? 'border-green-300 focus:ring-green-500' : 'border-red-300 focus:ring-red-500') : 'border-gray-200 focus:ring-primary-500'}"
						placeholder="Confirm new password"
					/>
					<button
						type="button"
						onclick={() => showConfirm = !showConfirm}
						class="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
					>
						{#if showConfirm}
							<svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" /></svg>
						{:else}
							<svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path stroke-linecap="round" stroke-linejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>
						{/if}
					</button>
				</div>
				{#if confirmPassword.length > 0 && !passwordsMatch}
					<p class="text-xs text-red-600 mt-1">Passwords do not match</p>
				{/if}
			</div>

			<!-- Submit -->
			<button
				onclick={handleSubmit}
				disabled={isSubmitting}
				class="w-full bg-primary-600 text-white hover:bg-primary-700 rounded-xl px-4 py-2.5 text-sm font-semibold transition-all disabled:opacity-50 disabled:cursor-not-allowed"
			>
				{#if isSubmitting}
					<span class="inline-flex items-center gap-2">
						<span class="spinner spinner-sm text-white"></span>
						Changing Password...
					</span>
				{:else}
					Change Password
				{/if}
			</button>
		</div>
	</div>
</div>
