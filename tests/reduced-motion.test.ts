import { afterEach, describe, expect, it, vi } from 'vitest';
import { createApp, h, nextTick } from 'vue';
import { useSmoothValue } from '~/composables/useAnimationFrame';

function mountValue() {
  const app = createApp({
    setup() {
      const { currentValue, setValue } = useSmoothValue(0);
      return () => h('button', { onClick: () => setValue(10) }, currentValue.value);
    },
  });
  const root = document.createElement('div');
  app.mount(root);
  return { app, button: root.querySelector('button')! };
}

describe('reduced motion', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('shows the target value without scheduling an animation frame', async () => {
    const query = Object.assign(new EventTarget(), { matches: true });
    vi.stubGlobal('matchMedia', vi.fn(() => query));
    const request = vi.fn(() => 1);
    vi.stubGlobal('requestAnimationFrame', request);
    const { app, button } = mountValue();
    try {
      button.click();
      await nextTick();
      expect(button.textContent).toBe('10');
      expect(request).not.toHaveBeenCalled();
    } finally {
      app.unmount();
    }
  });

  it('finishes an active interpolation and listens only while mounted', async () => {
    const query = Object.assign(new EventTarget(), { matches: false });
    const remove = vi.spyOn(query, 'removeEventListener');
    const matchMedia = vi.fn(() => query);
    vi.stubGlobal('matchMedia', matchMedia);
    vi.stubGlobal('requestAnimationFrame', vi.fn(() => 42));
    const cancel = vi.fn();
    vi.stubGlobal('cancelAnimationFrame', cancel);
    const { app, button } = mountValue();
    try {
      expect(matchMedia).toHaveBeenCalledWith('(prefers-reduced-motion: reduce)');
      button.click();
      expect(button.textContent).toBe('0');
      query.matches = true;
      query.dispatchEvent(new Event('change'));
      await nextTick();
      expect(cancel).toHaveBeenCalledWith(42);
      expect(button.textContent).toBe('10');
    } finally {
      app.unmount();
    }
    expect(remove).toHaveBeenCalledWith('change', expect.any(Function));
  });
});
