import { toTabRoot } from '../src/navigation/tab-root';

const tabs = (...screens: string[]) => ({
  routes: [
    { name: 'home', state: { key: 'stack-home', index: screens.length - 1, routes: screens.map(name => ({ name })) } },
    { name: 'rides' },
  ],
});

describe('touching a tab', () => {
  it('closes the screens opened over the first one', () => {
    expect(toTabRoot(tabs('Feed', 'Schedule'), 'home')).toMatchObject({ type: 'POP_TO_TOP', target: 'stack-home' });
  });

  it('puts the first screen when the tab was opened straight on another', () => {
    expect(toTabRoot(tabs('Schedule'), 'home')).toMatchObject({
      type: 'RESET', target: 'stack-home', payload: { index: 0, routes: [{ name: 'Feed' }] },
    });
  });

  it('does nothing on the first screen, or in a tab not opened yet', () => {
    expect(toTabRoot(tabs('Feed'), 'home')).toBeNull();
    expect(toTabRoot(tabs('Feed'), 'rides')).toBeNull();
  });
});
