import { LogoutOutlined } from '@ant-design/icons';
import type { RequestConfig, RunTimeLayoutConfig } from '@umijs/max';
import { history } from '@umijs/max';
import { Dropdown, message } from 'antd';
import { fetchMe, type AdminMe } from './services/admin';
import './global.less';

const loginPath = '/user/login';

function doLogout() {
  localStorage.removeItem('arbin_admin_token');
  history.push(loginPath);
}

export async function getInitialState(): Promise<{
  currentUser?: AdminMe;
  fetchUserInfo?: () => Promise<AdminMe | undefined>;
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
  title: 'Arbin 站群中台',
  logo: '/logo.png',
  menu: { locale: false },
  // false：不渲染侧栏底部第二块 actions（否则会多出一截空白）
  rightContentRender: false,
  onPageChange: () => {
    if (!initialState?.currentUser && history.location.pathname !== loginPath) {
      history.push(loginPath);
    }
  },
  avatarProps: {
    src: '/avatar.png',
    size: 'small',
    title: initialState?.currentUser?.email,
    render: (_props, dom) => (
      <Dropdown
        menu={{
          items: [
            {
              key: 'logout',
              icon: <LogoutOutlined />,
              label: '退出登录',
              onClick: doLogout,
            },
          ],
        }}
        placement="topLeft"
      >
        <div className="siderAccount" role="button" tabIndex={0}>
          {dom}
        </div>
      </Dropdown>
    ),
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
