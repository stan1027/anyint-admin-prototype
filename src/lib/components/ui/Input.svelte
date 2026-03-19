<script lang="ts">
  import { cn } from '$lib/utils/cn.js';

  interface Props {
    type?: string;
    value?: string | number;
    placeholder?: string;
    label?: string;
    error?: string;
    id?: string;
    disabled?: boolean;
    required?: boolean;
    class?: string;
    oninput?: (e: Event) => void;
    min?: number | string;
    max?: number | string;
    step?: number | string;
    [key: string]: unknown;
  }

  let {
    type = 'text',
    value = $bindable(''),
    placeholder,
    label,
    error,
    id,
    disabled = false,
    required = false,
    class: className,
    oninput,
    min,
    max,
    step,
    ...rest
  }: Props = $props();

  let inputId = $derived(id || (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined));

  let inputClasses = $derived(
    cn(
      'w-full px-4 py-2.5 border rounded-xl text-sm transition-all duration-200 bg-white focus:outline-none focus:ring-2',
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
    <label for={inputId} class="block text-sm font-medium text-gray-700 mb-1.5">
      {label}
      {#if required}<span class="text-red-500 ml-0.5">*</span>{/if}
    </label>
  {/if}
  <input
    {type}
    id={inputId}
    bind:value
    {placeholder}
    {disabled}
    {required}
    {min}
    {max}
    {step}
    class={inputClasses}
    {oninput}
    {...rest}
  />
  {#if error}
    <p class="mt-1 text-sm text-red-600">{error}</p>
  {/if}
</div>
