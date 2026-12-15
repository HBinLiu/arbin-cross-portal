import { request } from '@umijs/max';

export type StaffMe = {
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
  app_type: string;
  status: string;
};

export async function login(email: string, password: string) {
  return request<{ access_token: string }>('/api/v1/admin/login', {
    method: 'POST',
    data: { email, password },
  });
}

export async function fetchMe() {
  return request<StaffMe>('/api/v1/admin/me', { method: 'GET' });
}

export async function listSites() {
  return request<Site[]>('/api/v1/admin/sites', { method: 'GET' });
}

export async function createSite(body: { slug: string; name: string; app_type?: string }) {
  return request<Site>('/api/v1/admin/sites', { method: 'POST', data: body });
}

export async function bindDomain(siteId: string, host: string, isPrimary = true) {
  return request<{ id: string; host: string; dns_status: string }>(
    `/api/v1/admin/sites/${siteId}/domains`,
    { method: 'POST', data: { host, is_primary: isPrimary } },
  );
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
