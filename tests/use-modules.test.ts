import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useProgressStore } from '~/stores/progress';
import { createTestPinia } from './helpers/pinia';

function mockConfigs() {
  const request = vi.fn(async (path: string) => {
    const id = path.split('/').at(-2);
    return Response.json({ id, name: id, difficulty: 'beginner' });
  });
  vi.stubGlobal('fetch', request);
  return request;
}

describe('module configs', () => {
  beforeEach(() => {
    vi.resetModules();
    createTestPinia();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it('reuses configs across pages but reads current progress', async () => {
    const { useModules } = await import('~/composables/useModules');
    const request = mockConfigs();
    const overview = useModules();
    const ids = Object.keys(overview.MODULE_REGISTRY);
    await overview.getAllDomains();
    expect(request).toHaveBeenCalledTimes(ids.length);

    useProgressStore().completedModules = ['linear-regression'];
    const progress = useModules();
    const items = await progress.getAllModuleNavItems();
    expect(items.find(item => item.id === 'linear-regression')?.completed).toBe(true);
    expect(request).toHaveBeenCalledTimes(ids.length);
  });

  it('starts all navigation requests together and preserves registry order', async () => {
    const { useModules } = await import('~/composables/useModules');
    const request = mockConfigs();
    const { getAllModuleNavItems, MODULE_REGISTRY } = useModules();
    const ids = Object.keys(MODULE_REGISTRY);
    let release!: (response: Response) => void;
    request.mockReturnValueOnce(new Promise<Response>(resolve => { release = resolve; }));

    const items = getAllModuleNavItems();
    const started = request.mock.calls.length;
    release(Response.json({ name: ids[0], difficulty: 'beginner' }));
    expect((await items).map(item => item.name)).toEqual(ids);
    expect(started).toBe(ids.length);
  });

  it('shares a pending request and retries after failure', async () => {
    const { useModules } = await import('~/composables/useModules');
    const request = mockConfigs().mockResolvedValueOnce(new Response(null, { status: 503 }));
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const load = () => useModules().loadModuleConfig('linear-regression');

    expect(await Promise.all([load(), load()])).toEqual([null, null]);
    expect(request).toHaveBeenCalledTimes(1);
    expect(await load()).toMatchObject({ id: 'linear-regression' });
    expect(request).toHaveBeenCalledTimes(2);
  });
});
