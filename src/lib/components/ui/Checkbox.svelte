<script lang="ts">
  interface Props {
    checked?: boolean;
    label?: string;
    disabled?: boolean;
    onchange?: (e: Event) => void;
  }

  let {
    checked = $bindable(false),
    label,
    disabled = false,
    onchange,
  }: Props = $props();
</script>

<label class="inline-flex items-center gap-2 cursor-pointer {disabled ? 'opacity-50 cursor-not-allowed' : ''}">
  <input
    type="checkbox"
    bind:checked
    {disabled}
    {onchange}
    class="w-4 h-4 rounded border-gray-300 text-primary-600 focus:ring-primary-500 focus:ring-2 transition-colors"
  />
  {#if label}
    <span class="text-sm text-gray-700 select-none">{label}</span>
  {/if}
</label>
