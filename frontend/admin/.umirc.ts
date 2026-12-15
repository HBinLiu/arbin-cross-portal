import { defineConfig } from '@umijs/max';

export default defineConfig({
  antd: {},
  access: {},
  model: {},
  initialState: {},
  request: {},
  layout: {
    title: 'Arbin 站群中台',
    locale: false,
  },
  // 管理后台默认 PORT=8001（见 scripts/start-admin.sh），避免与 API:8000 冲突
  proxy: {
    '/api': {
      target: 'http://127.0.0.1:8000',
      changeOrigin: true,
    },
  },
  routes: [
    { path: '/user/login', layout: false, component: './User/Login' },
    { path: '/', redirect: '/sites' },
    {
      path: '/sites',
      name: '站点',
      icon: 'ClusterOutlined',
      component: './Sites',
      access: 'canViewSites',
    },
    {
      path: '/sites/:siteId/plans',
      name: '套餐',
      hideInMenu: true,
      component: './Sites/Plans',
      access: 'canManagePlans',
    },
    { path: '*', layout: false, component: './404' },
  ],
  npmClient: 'pnpm',
});
