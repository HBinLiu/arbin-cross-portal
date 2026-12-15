import type { AdminMe } from './services/admin';

export default function access(initialState: { currentUser?: AdminMe }) {
  const perms = new Set(initialState?.currentUser?.permissions || []);
  const has = (code: string) => perms.has(code);
  return {
    canViewSites:
      has('site.update') || has('site.create') || has('order.read') || has('member.read'),
    canCreateSite: has('site.create'),
    canManagePlans: has('plan.manage'),
    canManageDicts: has('dict.manage'),
    canManageAdmins: has('admin.manage'),
    canReadMembers: has('member.read'),
    canWriteMembers: has('member.write'),
    canReadOrders: has('order.read'),
  };
}
