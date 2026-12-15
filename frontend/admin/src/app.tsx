import type { RequestConfig, RunTimeLayoutConfig } from '@umijs/max';
import { history } from '@umijs/max';
import { message } from 'antd';
import { fetchMe, type StaffMe } from './services/admin';

const loginPath = '/user/login';

export async function getInitialState(): Promise<{
  currentUser?: StaffMe;
  fetchUserInfo?: () => Promise<StaffMe | undefined>;
}> {
  const fetchUserInfo = async () => {
    try {
      return await fetchMe();
    } catch {
      return undefined;
    }
  };

  const { location } = history;
  if (location.pathname !== loginPath) {
    const currentUser = await fetchUserInfo();
    return { fetchUserInfo, currentUser };
  }
  return { fetchUserInfo };
}

export const layout: RunTimeLayoutConfig = ({ initialState }) => ({
  logo: 'https://gw.alipayobjects.com/zos/rmsportal/KDpgvguMpGfqaHPjicRK.svg',
  menu: { locale: false },
  logout: () => {
    localStorage.removeItem('arbin_admin_token');
    history.push(loginPath);
  },
  onPageChange: () => {
    if (!initialState?.currentUser && history.location.pathname !== loginPath) {
      history.push(loginPath);
    }
  },
  avatarProps: {
    title: initialState?.currentUser?.email,
    render: (_, dom) => dom,
  },
});

export const request: RequestConfig = {
  timeout: 15000,
  requestInterceptors: [
    (url, options) => {
      const token = localStorage.getItem('arbin_admin_token');
      const headers = {
        ...(options.headers || {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      };
      return { url, options: { ...options, headers } };
    },
  ],
  errorConfig: {
    errorHandler(error: any) {
      const msg =
        error?.response?.data?.detail ||
        error?.message ||
        '请求失败';
      message.error(typeof msg === 'string' ? msg : JSON.stringify(msg));
      throw error;
    },
  },
};
