import { request } from '@umijs/max';

export type AdminMe = {
  id: string;
  email: string;
  role: string;
  permissions: string[];
  site_scopes: string[];
};

export type Site = {
  id: string;
  slug: string;
  name: string;
  description?: string;
  category: string;
  tool_id?: string;
  status: string;
  allow_credits_without_sub?: boolean;
};

export type SiteBrand = {
  brand_name: string;
  logo_url: string;
  favicon_url: string;
  theme: Record<string, string>;
  copy: Record<string, unknown>;
  locale_default: string;
};

export type SiteDomain = {
  id: string;
  host: string;
  is_primary: boolean;
  site_id: string;
};

export const TOOL_ID_OPTIONS = [
  { label: 'humanizer', value: 'humanizer' },
  { label: 'detector', value: 'detector' },
  { label: 'tone_shift', value: 'tone_shift' },
  { label: 'summarizer', value: 'summarizer' },
  { label: 'seo_meta', value: 'seo_meta' },
];

export async function login(email: string, password: string) {
  return request<{ access_token: string }>('/api/v1/admin/login', {
    method: 'POST',
    data: { email, password },
  });
}

export async function fetchMe() {
  return request<AdminMe>('/api/v1/admin/me', { method: 'GET' });
}

export async function listSites() {
  return request<Site[]>('/api/v1/admin/sites', { method: 'GET' });
}

export async function createSite(body: {
  slug: string;
  name: string;
  description?: string;
  category?: string;
  tool_id?: string;
  hosts?: string[];
  brand?: Partial<SiteBrand>;
  allow_credits_without_sub?: boolean;
}) {
  return request<Site>('/api/v1/admin/sites', { method: 'POST', data: body });
}

export async function cloneSite(
  siteId: string,
  body: {
    slug: string;
    name: string;
    description?: string;
    hosts?: string[];
    brand?: Partial<SiteBrand>;
  },
) {
  return request<Site>(`/api/v1/admin/sites/${siteId}/clone`, { method: 'POST', data: body });
}

export async function getSiteBrand(siteId: string) {
  return request<SiteBrand>(`/api/v1/admin/sites/${siteId}/brand`, { method: 'GET' });
}

export async function updateSiteBrand(siteId: string, body: Partial<SiteBrand>) {
  return request<SiteBrand>(`/api/v1/admin/sites/${siteId}/brand`, { method: 'PUT', data: body });
}

export async function listSiteDomains(siteId: string) {
  return request<SiteDomain[]>(`/api/v1/admin/sites/${siteId}/domains`, { method: 'GET' });
}

export async function addSiteDomain(siteId: string, body: { host: string; is_primary?: boolean }) {
  return request<SiteDomain>(`/api/v1/admin/sites/${siteId}/domains`, {
    method: 'POST',
    data: body,
  });
}

export async function deleteSiteDomain(siteId: string, domainId: string) {
  return request<{ ok: boolean }>(`/api/v1/admin/sites/${siteId}/domains/${domainId}`, {
    method: 'DELETE',
  });
}

export async function createPlan(
  siteId: string,
  body: { name: string; period: string; price_cents: number; currency?: string },
) {
  return request(`/api/v1/admin/sites/${siteId}/plans`, { method: 'POST', data: body });
}

export async function createCreditPack(
  siteId: string,
  body: { name: string; credits: number; price_cents: number; currency?: string },
) {
  return request(`/api/v1/admin/sites/${siteId}/credit-packs`, {
    method: 'POST',
    data: body,
  });
}

/** 数据字典（类型 + 字典项，参考若依式维护） */
export type DictType = {
  id: string;
  code: string;
  name: string;
  description: string;
  status: string;
};

export type DictItem = {
  id: string;
  type_code: string;
  value: string;
  label: string;
  sort: number;
  status: string;
  remark: string;
};

export type DictOption = { label: string; value: string };

export async function listDictOptions(code: string) {
  return request<DictOption[]>(`/api/v1/admin/dicts/${code}/options`, { method: 'GET' });
}

export async function listDictTypes() {
  return request<DictType[]>('/api/v1/admin/dicts', { method: 'GET' });
}

export async function listDictItems(code: string) {
  return request<DictItem[]>(`/api/v1/admin/dicts/${code}/items`, { method: 'GET' });
}

export async function updateDictType(
  typeId: string,
  body: { name?: string; description?: string; status?: string },
) {
  return request<DictType>(`/api/v1/admin/dicts/types/${typeId}`, { method: 'PATCH', data: body });
}

export async function createDictItem(
  code: string,
  body: { value: string; label: string; sort?: number; remark?: string },
) {
  return request<DictItem>(`/api/v1/admin/dicts/${code}/items`, { method: 'POST', data: body });
}

export async function updateDictItem(
  itemId: string,
  body: { label?: string; sort?: number; status?: string; remark?: string },
) {
  return request<DictItem>(`/api/v1/admin/dicts/items/${itemId}`, { method: 'PATCH', data: body });
}

/** 管理账号 / 角色权限 */
export type PermissionGroup = {
  group: string;
  permissions: { code: string; label: string }[];
};

export type RoleAccount = {
  code: string;
  name: string;
  description: string;
  status: string;
  is_system: boolean;
  permissions: string[];
};

export type AdminAccount = {
  id: string;
  email: string;
  password: string;
  role: string;
  status: string;
  site_ids: string[];
};

export async function listPermissionCatalog() {
  return request<PermissionGroup[]>('/api/v1/admin/permissions', { method: 'GET' });
}

export async function listRoles() {
  return request<RoleAccount[]>('/api/v1/admin/roles', { method: 'GET' });
}

export async function createRole(body: {
  code: string;
  name: string;
  description?: string;
  permissions?: string[];
}) {
  return request<RoleAccount>('/api/v1/admin/roles', { method: 'POST', data: body });
}

export async function updateRole(
  code: string,
  body: { name?: string; description?: string; status?: string; permissions?: string[] },
) {
  return request<RoleAccount>(`/api/v1/admin/roles/${code}`, { method: 'PATCH', data: body });
}

export async function listAdmins() {
  return request<AdminAccount[]>('/api/v1/admin/admins', { method: 'GET' });
}

export async function createAdmin(body: {
  email: string;
  password: string;
  role: string;
  site_ids?: string[];
}) {
  return request<AdminAccount>('/api/v1/admin/admins', { method: 'POST', data: body });
}

export async function updateAdmin(
  adminId: string,
  body: { role?: string; status?: string; password?: string; site_ids?: string[] },
) {
  return request<AdminAccount>(`/api/v1/admin/admins/${adminId}`, { method: 'PATCH', data: body });
}

/** 会员 / 订单 */
export type PageResult<T> = {
  items: T[];
  total: number;
  limit: number;
  offset: number;
};

export type Member = {
  id: string;
  site_id: string;
  site_name: string;
  email: string;
  password: string;
  status: string;
  credit_balance: number;
  created_at: string;
};

export type OrderRow = {
  id: string;
  site_id: string;
  site_name: string;
  user_id: string;
  user_email: string;
  sku_type: string;
  sku_id: string;
  amount_cents: number;
  currency: string;
  status: string;
  created_at: string;
};

export async function listMembers(params: {
  site_id?: string;
  q?: string;
  status?: string;
  limit?: number;
  offset?: number;
}) {
  return request<PageResult<Member>>('/api/v1/admin/members', { method: 'GET', params });
}

export async function updateMember(userId: string, body: { status: string }) {
  return request<Member>(`/api/v1/admin/members/${userId}`, { method: 'PATCH', data: body });
}

export async function listOrders(params: {
  site_id?: string;
  status?: string;
  sku_type?: string;
  limit?: number;
  offset?: number;
}) {
  return request<PageResult<OrderRow>>('/api/v1/admin/orders', { method: 'GET', params });
}
