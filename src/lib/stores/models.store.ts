import { writable, get } from 'svelte/store';
import { mockModels } from './mock-data.js';
import type { Model, ModelTag } from '$lib/types/index.js';

function createModelsStore() {
  const { subscribe, set, update } = writable<Model[]>([...mockModels]);

  return {
    subscribe,
    add: (model: Model) => update(models => [...models, { ...model, id: 'model-' + Date.now(), createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }]),
    update: (id: string, changes: Partial<Model>) => update(models => models.map(m => m.id === id ? { ...m, ...changes, updatedAt: new Date().toISOString() } : m)),
    delete: (id: string) => update(models => models.filter(m => m.id !== id)),
    toggleActive: (id: string) => update(models => models.map(m => m.id === id ? { ...m, isActive: !m.isActive, updatedAt: new Date().toISOString() } : m)),
    batchToggleActive: (ids: string[], active: boolean) => update(models => models.map(m => ids.includes(m.id) ? { ...m, isActive: active, updatedAt: new Date().toISOString() } : m)),
    batchUpdateField: (ids: string[], field: string, value: any) => update(models => models.map(m => ids.includes(m.id) ? { ...m, [field]: value, updatedAt: new Date().toISOString() } : m)),
    batchMultiplyPrice: (ids: string[], fields: string[], multiplier: number) => update(models => models.map(m => {
      if (!ids.includes(m.id)) return m;
      const updated = { ...m, updatedAt: new Date().toISOString() };
      for (const field of fields) {
        if (field in updated && typeof (updated as any)[field] === 'number') {
          (updated as any)[field] = Math.round((updated as any)[field] * multiplier * 100) / 100;
        }
      }
      return updated;
    })),
    importModels: (incoming: Model[]) => update(models => {
      const existingNames = new Set(models.map(m => m.modelName));
      const toAdd = incoming.filter(m => !existingNames.has(m.modelName)).map(m => ({ ...m, id: 'model-' + Date.now() + Math.random().toString(36).slice(2, 6) }));
      const toUpdate = incoming.filter(m => existingNames.has(m.modelName));
      let result = [...models];
      for (const upd of toUpdate) {
        result = result.map(m => m.modelName === upd.modelName ? { ...m, ...upd, id: m.id, updatedAt: new Date().toISOString() } : m);
      }
      return [...result, ...toAdd];
    }),
    reset: () => set([...mockModels]),
  };
}

export const modelsStore = createModelsStore();
