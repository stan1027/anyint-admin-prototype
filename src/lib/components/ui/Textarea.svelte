<script lang="ts">
  import { cn } from '$lib/utils/cn.js';

  interface Props {
    value?: string;
    placeholder?: string;
    label?: string;
    error?: string;
    id?: string;
    disabled?: boolean;
    required?: boolean;
    rows?: number;
    class?: string;
  }

  let {
    value = $bindable(''),
    placeholder,
    label,
    error,
    id,
    disabled = false,
    required = false,
    rows = 3,
    class: className,
  }: Props = $props();

  let textareaId = $derived(id || (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined));

  let textareaClasses = $derived(
    cn(
      'w-full px-4 py-2.5 border rounded-xl text-sm transition-all duration-200 bg-white focus:outline-none focus:ring-2 resize-y',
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
    <label for={textareaId} class="block text-sm font-medium text-gray-700 mb-1.5">
      {label}
      {#if required}<span class="text-red-500 ml-0.5">*</span>{/if}
    </label>
  {/if}
  <textarea
    id={textareaId}
    bind:value
    {placeholder}
    {disabled}
    {required}
    {rows}
    class={textareaClasses}
  ></textarea>
  {#if error}
    <p class="mt-1 text-sm text-red-600">{error}</p>
  {/if}
</div>
