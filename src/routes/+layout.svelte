<script lang="ts">
	import '$lib/styles/global.css';
	let { children } = $props();
</script>

<svelte:head>
	<title>anyint Admin</title>
</svelte:head>

{@render children()}
