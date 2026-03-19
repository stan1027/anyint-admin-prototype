import type { Model } from '$lib/types/index.js';

export function exportModelsToJson(models: Model[], filename: string): void {
  const data = JSON.stringify(models, null, 2);
  const blob = new Blob([data], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function parseImportJson(jsonString: string): Model[] {
  const data = JSON.parse(jsonString);
  if (Array.isArray(data)) return data;
  if (data.models && Array.isArray(data.models)) return data.models;
  throw new Error('Invalid format: expected array of models');
}
