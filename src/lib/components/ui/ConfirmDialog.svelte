<script lang="ts">
  import Modal from './Modal.svelte';
  import Button from './Button.svelte';

  interface Props {
    show?: boolean;
    title?: string;
    message?: string;
    confirmLabel?: string;
    cancelLabel?: string;
    variant?: 'danger' | 'primary' | 'success';
    onconfirm?: () => void;
    oncancel?: () => void;
  }

  let {
    show = false,
    title = 'Confirm',
    message = 'Are you sure?',
    confirmLabel = 'Confirm',
    cancelLabel = 'Cancel',
    variant = 'danger',
    onconfirm,
    oncancel,
  }: Props = $props();

  const iconColors: Record<string, string> = {
    danger: 'text-red-500 bg-red-100',
    primary: 'text-primary-500 bg-primary-100',
    success: 'text-emerald-500 bg-emerald-100',
  };

  const buttonVariants: Record<string, 'danger' | 'primary' | 'success'> = {
    danger: 'danger',
    primary: 'primary',
    success: 'success',
  };
</script>

<Modal {show} size="sm" onclose={oncancel}>
  <div class="text-center">
    <div class="mx-auto flex items-center justify-center w-12 h-12 rounded-full {iconColors[variant]} mb-4">
      <svg class="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
        <path stroke-linecap="round" stroke-linejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
      </svg>
    </div>
    <h3 class="text-lg font-semibold text-gray-900 mb-2">{title}</h3>
    <p class="text-sm text-gray-600 mb-6">{message}</p>
    <div class="flex gap-3 justify-center">
      <Button variant="secondary" onclick={oncancel}>{cancelLabel}</Button>
      <Button variant={buttonVariants[variant]} onclick={onconfirm}>{confirmLabel}</Button>
    </div>
  </div>
</Modal>
