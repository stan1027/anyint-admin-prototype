import { writable } from 'svelte/store';
import { browser } from '$app/environment';

type Theme = 'light' | 'dark';

function createThemeStore() {
  const { subscribe, set } = writable<Theme>('light');

  return {
    subscribe,
    toggle: () => {
      const current = browser ? document.documentElement.classList.contains('dark') ? 'dark' : 'light' : 'light';
      const next: Theme = current === 'dark' ? 'light' : 'dark';
      if (browser) {
        document.documentElement.classList.toggle('dark', next === 'dark');
        localStorage.setItem('theme', next);
      }
      set(next);
    },
    init: () => {
      if (!browser) return;
      const saved = localStorage.getItem('theme') as Theme | null;
      const preferred = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
      const theme = saved || preferred;
      document.documentElement.classList.toggle('dark', theme === 'dark');
      set(theme);
    },
    set: (theme: Theme) => {
      if (browser) {
        document.documentElement.classList.toggle('dark', theme === 'dark');
        localStorage.setItem('theme', theme);
      }
      set(theme);
    }
  };
}

export const theme = createThemeStore();
