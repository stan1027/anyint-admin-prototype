<script lang="ts">
  import type { ModelTag } from '$lib/types/index.js';

  interface Props {
    tag: ModelTag;
  }

  let { tag }: Props = $props();

  const config: Record<ModelTag, { label: string; icon: string; classes: string }> = {
    hot: {
      label: 'Hot',
      icon: '🔥',
      classes: 'bg-gradient-to-r from-red-50 to-orange-50 text-red-700 border border-red-200/50',
    },
    recommended: {
      label: 'Recommended',
      icon: '⭐',
      classes: 'bg-gradient-to-r from-emerald-50 to-green-50 text-emerald-700 border border-emerald-200/50',
    },
    new: {
      label: 'New',
      icon: '✨',
      classes: 'bg-gradient-to-r from-blue-50 to-sky-50 text-blue-700 border border-blue-200/50',
    },
    deprecated: {
      label: 'Deprecated',
      icon: '⚠️',
      classes: 'bg-gradient-to-r from-gray-50 to-slate-50 text-gray-600 border border-gray-200/50',
    },
  };

  let c = $derived(config[tag]);
</script>

<span class="inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium rounded-full {c.classes}">
  <span>{c.icon}</span>
  {c.label}
</span>
