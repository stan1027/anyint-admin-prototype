<script lang="ts">
  import { cn } from '$lib/utils/cn.js';
  import Chart from 'chart.js/auto';
  import type { ChartType, ChartData, ChartOptions } from 'chart.js';

  interface Props {
    type: ChartType;
    data: ChartData;
    options?: ChartOptions;
    class?: string;
  }

  let {
    type,
    data,
    options = {},
    class: className,
  }: Props = $props();

  let canvas: HTMLCanvasElement;
  let chart: Chart | undefined;

  const defaultOptions: ChartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        labels: {
          font: { family: 'Inter, system-ui, sans-serif' },
          color: '#6b7280',
        },
      },
    },
    scales: {
      x: {
        ticks: { color: '#9ca3af', font: { size: 12 } },
        grid: { color: '#f3f4f6' },
      },
      y: {
        ticks: { color: '#9ca3af', font: { size: 12 } },
        grid: { color: '#f3f4f6' },
      },
    },
  };

  $effect(() => {
    if (!canvas) return;

    if (chart) {
      chart.data = data;
      chart.options = { ...defaultOptions, ...options };
      chart.update();
    } else {
      chart = new Chart(canvas, {
        type,
        data,
        options: { ...defaultOptions, ...options },
      });
    }

    return () => {
      chart?.destroy();
      chart = undefined;
    };
  });
</script>

<div class={cn('relative w-full h-full', className)}>
  <canvas bind:this={canvas}></canvas>
</div>
