// The tab layout on the page: under the screen, in the title bar, or in a column of icons at the left. The choice is saved
// on the profile, in the account or on this device when there is no account (see lib/tabLayout.ts), so the page follows
// the profile and it is the same on every device of the account.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, type ReactNode } from 'react';
import { clearLegacyTabLayout, readLegacyTabLayout } from '../lib/preferences';
import { DEFAULT_TAB_LAYOUT, tabLayoutOf } from '../lib/tabLayout';
import type { TabLayout } from '../lib/types';
import { useAppData } from './appData';

interface TabLayoutValue {
  layout: TabLayout;
  /** Saves the layout to the profile. It rejects when the save fails, so the caller can tell the learner. */
  setLayout: (next: TabLayout) => Promise<void>;
}

// Without a provider (a page rendered on its own, or a test) the tabs stay where the default puts them.
const FALLBACK: TabLayoutValue = { layout: DEFAULT_TAB_LAYOUT, setLayout: async () => undefined };

const TabLayoutContext = createContext<TabLayoutValue | null>(null);

export function TabLayoutProvider({ children }: { children: ReactNode }) {
  const { profile, patchProfile } = useAppData();
  const layout = tabLayoutOf(profile);

  // A choice an older version kept on this device moves into the profile once, when the profile has loaded. It is
  // removed only after the save worked, so a failed save is tried again the next time the app opens.
  const moved = useRef(false);
  useEffect(() => {
    if (!profile || moved.current) return;
    moved.current = true;
    const legacy = readLegacyTabLayout();
    if (!legacy) return;
    if (legacy === tabLayoutOf(profile)) {
      clearLegacyTabLayout();
      return;
    }
    patchProfile({ tab_layout: legacy }).then(
      () => clearLegacyTabLayout(),
      () => undefined,
    );
  }, [profile, patchProfile]);

  const setLayout = useCallback((next: TabLayout) => patchProfile({ tab_layout: next }).then(() => undefined), [patchProfile]);
  const value = useMemo(() => ({ layout, setLayout }), [layout, setLayout]);
  return <TabLayoutContext.Provider value={value}>{children}</TabLayoutContext.Provider>;
}

export function useTabLayout(): TabLayoutValue {
  return useContext(TabLayoutContext) ?? FALLBACK;
}
