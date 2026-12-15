import type { StaffMe } from './services/admin';

export default function access(initialState: { currentUser?: StaffMe }) {
  const perms = new Set(initialState?.currentUser?.permissions || []);
  const has = (code: string) => perms.has(code);
  return {
    canViewSites: has('site.update') || has('site.create') || has('order.read'),
    canCreateSite: has('site.create'),
    canManageDomain: has('site.domain.manage'),
    canManagePlans: has('plan.manage'),
  };
}
