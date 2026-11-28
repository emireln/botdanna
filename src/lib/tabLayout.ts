// Where the tabs sit for a profile. A profile without a layout, or with one the app does not know, keeps the tabs at the
// bottom, as they always were.
import { TAB_LAYOUTS, type TabLayout } from './types';

export const DEFAULT_TAB_LAYOUT: TabLayout = 'bottom';

export function tabLayoutOf(profile: { tab_layout?: unknown } | null | undefined): TabLayout {
  const value = profile?.tab_layout;
  return (TAB_LAYOUTS as readonly unknown[]).includes(value) ? (value as TabLayout) : DEFAULT_TAB_LAYOUT;
}
