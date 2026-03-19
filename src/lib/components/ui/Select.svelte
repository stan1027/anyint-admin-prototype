<script lang="ts">
  import { cn } from '$lib/utils/cn.js';

  interface SelectOption {
    value: string;
    label: string;
  }

  interface Props {
    value?: string;
    options?: SelectOption[];
    label?: string;
    error?: string;
    id?: string;
    disabled?: boolean;
    onchange?: (e: Event) => void;
    class?: string;
  }

  let {
    value = $bindable(''),
    options = [],
    label,
    error,
    id,
    disabled = false,
    onchange,
    class: className,
  }: Props = $props();

  let selectId = $derived(id || (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined));

  let selectClasses = $derived(
    cn(
      'w-full px-4 py-2.5 border rounded-xl text-sm transition-all duration-200 bg-white focus:outline-none focus:ring-2 appearance-none cursor-pointer',
      error
        ? 'border-red-300 focus:border-red-500 focus:ring-red-500'
        : 'border-gray-200 hover:border-gray-300 focus:border-primary-600 focus:ring-primary-600',
      disabled && 'opacity-50 cursor-not-allowed bg-gray-50',
      className
    )
  );
</script>

<div class="w-full">
  {#if label}
    <label for={selectId} class="block text-sm font-medium text-gray-700 mb-1.5">
      {label}
    </label>
  {/if}
  <div class="relative">
    <select
      id={selectId}
      bind:value
      {disabled}
      class={selectClasses}
      {onchange}
    >
      {#each options as option}
        <option value={option.value}>{option.label}</option>
      {/each}
    </select>
    <div class="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3">
      <svg class="h-4 w-4 text-gray-400" viewBox="0 0 20 20" fill="currentColor">
        <path fill-rule="evenodd" d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z" clip-rule="evenodd" />
      </svg>
    </div>
  </div>
  {#if error}
    <p class="mt-1 text-sm text-red-600">{error}</p>
  {/if}
</div>
