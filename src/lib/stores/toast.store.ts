import { writable } from 'svelte/store';

export interface Toast {
  id: string;
  type: 'success' | 'error' | 'warning' | 'info';
  message: string;
  duration: number;
}

function createToastStore() {
  const { subscribe, update } = writable<Toast[]>([]);
  const timeouts = new Map<string, ReturnType<typeof setTimeout>>();

  function remove(id: string) {
    const timeout = timeouts.get(id);
    if (timeout) { clearTimeout(timeout); timeouts.delete(id); }
    update(toasts => toasts.filter(t => t.id !== id));
  }

  function add(type: Toast['type'], message: string, duration = 4000) {
    const id = Date.now().toString(36) + Math.random().toString(36).slice(2);
    const toast: Toast = { id, type, message, duration };
    update(toasts => [...toasts, toast]);
    if (duration > 0) {
      timeouts.set(id, setTimeout(() => remove(id), duration));
    }
    return id;
  }

  return {
    subscribe,
    add,
    remove,
    clear: () => { timeouts.forEach(t => clearTimeout(t)); timeouts.clear(); update(() => []); },
    success: (msg: string, dur?: number) => add('success', msg, dur),
    error: (msg: string, dur?: number) => add('error', msg, dur),
    warning: (msg: string, dur?: number) => add('warning', msg, dur),
    info: (msg: string, dur?: number) => add('info', msg, dur),
  };
}

export const toast = createToastStore();
