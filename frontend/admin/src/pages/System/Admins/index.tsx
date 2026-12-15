import { PlusOutlined } from '@ant-design/icons';
import type { ActionType, ProColumns } from '@ant-design/pro-components';
import {
  ModalForm,
  ProFormDependency,
  ProFormSelect,
  ProFormText,
  ProTable,
} from '@ant-design/pro-components';
import { Button, Space, Tag, message } from 'antd';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  createAdmin,
  listRoles,
  listSites,
  listAdmins,
  updateAdmin,
  type RoleAccount,
  type Site,
  type AdminAccount,
} from '@/services/admin';

const STATUS_OPTIONS = [
  { label: '启用', value: 'active' },
  { label: '停用', value: 'disabled' },
];

export default function AdminsPage() {
  const actionRef = useRef<ActionType>();
  const [roles, setRoles] = useState<RoleAccount[]>([]);
  const [sites, setSites] = useState<Site[]>([]);

  const reloadMeta = () => {
    listRoles()
      .then(setRoles)
      .catch(() => setRoles([]));
    listSites()
      .then(setSites)
      .catch(() => setSites([]));
  };

  useEffect(() => {
    reloadMeta();
  }, []);

  const assignableRoles = useMemo(
    () => roles.filter((r) => r.status === 'active' || r.code === 'super_admin'),
    [roles],
  );
  const roleOptions = useMemo(
    () => assignableRoles.map((r) => ({ label: r.name, value: r.code })),
    [assignableRoles],
  );
  const roleName = useMemo(
    () => Object.fromEntries(roles.map((r) => [r.code, r.name])),
    [roles],
  );
  const siteOptions = useMemo(
    () => sites.map((s) => ({ label: `${s.name}（${s.slug}）`, value: s.id })),
    [sites],
  );
  const siteName = useMemo(
    () => Object.fromEntries(sites.map((s) => [s.id, s.name])),
    [sites],
  );

  const columns: ProColumns<AdminAccount>[] = [
    { title: '邮箱', dataIndex: 'email', copyable: true },
    { title: '密码', dataIndex: 'password', copyable: true, width: 140, ellipsis: true },
    {
      title: '角色',
      dataIndex: 'role',
      width: 120,
      render: (_, row) => roleName[row.role] || row.role,
    },
    {
      title: '站点范围',
      dataIndex: 'site_ids',
      ellipsis: true,
      render: (_, row) =>
        row.role === 'super_admin'
          ? '全部站点'
          : row.site_ids.length
            ? row.site_ids.map((id) => siteName[id] || id).join('、')
            : '未授权',
    },
    {
      title: '状态',
      dataIndex: 'status',
      width: 90,
      render: (_, row) =>
        row.status === 'active' ? <Tag color="green">启用</Tag> : <Tag>停用</Tag>,
    },
    {
      title: '操作',
      valueType: 'option',
      width: 100,
      render: (_, row) => (
        <Space size={8}>
          <ModalForm
            title="编辑管理账号"
            trigger={<a>编辑</a>}
            modalProps={{ destroyOnClose: true }}
            initialValues={{
              role: row.role,
              status: row.status,
              site_ids: row.site_ids,
              password: undefined,
            }}
            onFinish={async (values) => {
              const password = (values.password || '').trim();
              await updateAdmin(row.id, {
                role: values.role,
                status: values.status,
                site_ids: values.role === 'super_admin' ? [] : values.site_ids || [],
                ...(password ? { password } : {}),
              });
              message.success('已保存');
              actionRef.current?.reload();
              return true;
            }}
          >
            <ProFormText name="email" label="邮箱" disabled initialValue={row.email} />
            <ProFormSelect
              name="role"
              label="角色"
              options={roleOptions}
              rules={[{ required: true }]}
            />
            <ProFormDependency name={['role']}>
              {({ role }) =>
                role === 'super_admin' ? null : (
                  <ProFormSelect
                    name="site_ids"
                    label="站点范围"
                    mode="multiple"
                    options={siteOptions}
                  />
                )
              }
            </ProFormDependency>
            <ProFormSelect
              name="status"
              label="状态"
              options={STATUS_OPTIONS}
              rules={[{ required: true }]}
            />
            <ProFormText.Password
              name="password"
              label="重置密码"
              placeholder="留空则不改"
              fieldProps={{ autoComplete: 'new-password' }}
            />
          </ModalForm>
          <a
            onClick={async () => {
              const next = row.status === 'active' ? 'disabled' : 'active';
              try {
                await updateAdmin(row.id, { status: next });
                message.success(next === 'active' ? '已启用' : '已停用');
                actionRef.current?.reload();
              } catch {
                /* request 已提示 */
              }
            }}
          >
            {row.status === 'active' ? '停用' : '启用'}
          </a>
        </Space>
      ),
    },
  ];

  return (
    <ProTable<AdminAccount>
      headerTitle="管理账号"
      actionRef={actionRef}
      rowKey="id"
      search={false}
      columns={columns}
      request={async () => {
        const data = await listAdmins();
        return { data, success: true };
      }}
      toolBarRender={() => [
        <ModalForm
          key="add"
          title="新建管理账号"
          trigger={
            <Button type="primary" icon={<PlusOutlined />}>
              新建
            </Button>
          }
          modalProps={{ destroyOnClose: true }}
          initialValues={{ role: 'site_ops', site_ids: [] }}
          onOpenChange={(open) => {
            if (open) reloadMeta();
          }}
          onFinish={async (values) => {
            await createAdmin({
              email: values.email,
              password: values.password,
              role: values.role,
              site_ids: values.role === 'super_admin' ? [] : values.site_ids || [],
            });
            message.success('已创建');
            actionRef.current?.reload();
            return true;
          }}
        >
          <ProFormText
            name="email"
            label="邮箱"
            rules={[{ required: true, type: 'email', message: '请输入有效邮箱' }]}
          />
          <ProFormText.Password
            name="password"
            label="密码"
            rules={[{ required: true, min: 6, message: '至少 6 位' }]}
            fieldProps={{ autoComplete: 'new-password' }}
          />
          <ProFormSelect name="role" label="角色" options={roleOptions} rules={[{ required: true }]} />
          <ProFormDependency name={['role']}>
            {({ role }) =>
              role === 'super_admin' ? null : (
                <ProFormSelect
                  name="site_ids"
                  label="站点范围"
                  mode="multiple"
                  options={siteOptions}
                />
              )
            }
          </ProFormDependency>
        </ModalForm>,
      ]}
    />
  );
}
