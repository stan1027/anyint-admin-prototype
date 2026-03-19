<script lang="ts">
  import { toast } from '$lib/stores/toast.store.js';
  import Toast from './Toast.svelte';

  let toasts = $state<import('$lib/stores/toast.store.js').Toast[]>([]);

  toast.subscribe(v => { toasts = v; });
</script>

<div class="fixed top-4 right-4 z-[60] space-y-3">
  {#each toasts as t (t.id)}
    <Toast toast={t} onclose={(id) => toast.remove(id)} />
  {/each}
</div>
