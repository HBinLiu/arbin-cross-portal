import { defineConfig } from '@umijs/max';

export default defineConfig({
  title: 'Arbin 站群中台',
  favicons: ['/favicon.ico'],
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
      name: '站点管理',
      icon: 'ClusterOutlined',
      component: './Sites',
      access: 'canViewSites',
    },
    {
      path: '/sites/:siteId/plans',
      name: '套餐配置',
      hideInMenu: true,
      component: './Sites/Plans',
      access: 'canManagePlans',
    },
    {
      path: '/members',
      name: '会员管理',
      icon: 'UserOutlined',
      component: './Members',
      access: 'canReadMembers',
    },
    {
      path: '/orders',
      name: '订单管理',
      icon: 'ShoppingOutlined',
      component: './Orders',
      access: 'canReadOrders',
    },
    {
      path: '/system/roles',
      name: '角色权限',
      icon: 'SafetyOutlined',
      component: './System/Roles',
      access: 'canManageAdmins',
    },

    {
      path: '/system/admins',
      name: '管理账号',
      icon: 'TeamOutlined',
      component: './System/Admins',
      access: 'canManageAdmins',
    },
    {
      path: '/system/dicts',
      name: '数据字典',
      icon: 'BookOutlined',
      component: './System/Dicts',
      access: 'canManageDicts',
    },
    { path: '*', layout: false, component: './404' },
  ],
  npmClient: 'pnpm',
});
