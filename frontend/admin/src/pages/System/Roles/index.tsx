import { PlusOutlined } from '@ant-design/icons';
import type { ActionType, ProColumns } from '@ant-design/pro-components';
import {
  ModalForm,
  ProFormSelect,
  ProFormText,
  ProFormTextArea,
  ProTable,
} from '@ant-design/pro-components';
import { Button, Modal, Space, Tag, Tree, message } from 'antd';
import type { DataNode } from 'antd/es/tree';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  createRole,
  listPermissionCatalog,
  listRoles,
  updateRole,
  type PermissionGroup,
  type RoleAccount,
} from '@/services/admin';

const STATUS_OPTIONS = [
  { label: '启用', value: 'active' },
  { label: '停用', value: 'disabled' },
];

function RoleBasicFields({ code }: { code?: string }) {
  return (
    <>
      <ProFormText
        name="code"
        label="编码"
        disabled={!!code}
        initialValue={code}
        extra={code ? undefined : '小写字母开头，仅字母数字下划线'}
        rules={
          code
            ? undefined
            : [
                { required: true },
                { pattern: /^[a-z][a-z0-9_]*$/, message: '格式不正确' },
              ]
        }
      />
      <ProFormText name="name" label="名称" rules={[{ required: true }]} />
      <ProFormTextArea name="description" label="说明" fieldProps={{ rows: 2 }} />
      {code ? (
        <ProFormSelect name="status" label="状态" options={STATUS_OPTIONS} rules={[{ required: true }]} />
      ) : null}
    </>
  );
}

function buildPermTree(groups: PermissionGroup[]): DataNode[] {
  return groups.map((g) => ({
    key: `group:${g.group}`,
    title: g.group,
    children: g.permissions.map((p) => ({
      key: p.code,
      title: p.label,
    })),
  }));
}

function leafKeysOf(groups: PermissionGroup[]): string[] {
  return groups.flatMap((g) => g.permissions.map((p) => p.code));
}

export default function RolesPage() {
  const actionRef = useRef<ActionType>();
  const [groups, setGroups] = useState<PermissionGroup[]>([]);
  const [permRole, setPermRole] = useState<RoleAccount | null>(null);
  const [checkedKeys, setCheckedKeys] = useState<string[]>([]);
  const [permSaving, setPermSaving] = useState(false);

  useEffect(() => {
    listPermissionCatalog()
      .then(setGroups)
      .catch(() => setGroups([]));
  }, []);

  const treeData = useMemo(() => buildPermTree(groups), [groups]);
  const allLeafKeys = useMemo(() => leafKeysOf(groups), [groups]);

  const openPermModal = (row: RoleAccount) => {
    setPermRole(row);
    setCheckedKeys([...row.permissions]);
  };

  const columns: ProColumns<RoleAccount>[] = [
    {
      title: '编码',
      dataIndex: 'code',
      copyable: true,
      width: 160,
      render: (_, row) => (
        <Space>
          <span>{row.code}</span>
          {row.is_system ? <Tag color="blue">系统</Tag> : null}
        </Space>
      ),
    },
    { title: '名称', dataIndex: 'name', width: 120 },
    { title: '说明', dataIndex: 'description', ellipsis: true },
    {
      title: '权限数',
      width: 80,
      render: (_, row) => row.permissions.length,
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
      width: 200,
      render: (_, row) => (
        <Space size={8}>
          {row.is_system ? (
            <span style={{ color: 'rgba(0,0,0,0.45)' }}>系统内置</span>
          ) : (
            <>
              <ModalForm
                title="编辑角色"
                trigger={<a>编辑</a>}
                modalProps={{ destroyOnClose: true }}
                initialValues={{
                  code: row.code,
                  name: row.name,
                  description: row.description,
                  status: row.status,
                }}
                onFinish={async (values) => {
                  await updateRole(row.code, {
                    name: values.name,
                    description: values.description || '',
                    status: values.status,
                  });
                  message.success('已保存');
                  actionRef.current?.reload();
                  return true;
                }}
              >
                <RoleBasicFields code={row.code} />
              </ModalForm>
              <a onClick={() => openPermModal(row)}>权限</a>
              <a
                onClick={async () => {
                  const next = row.status === 'active' ? 'disabled' : 'active';
                  await updateRole(row.code, { status: next });
                  message.success(next === 'active' ? '已启用' : '已停用');
                  actionRef.current?.reload();
                }}
              >
                {row.status === 'active' ? '停用' : '启用'}
              </a>
            </>
          )}
        </Space>
      ),
    },
  ];

  return (
    <>
      <ProTable<RoleAccount>
        headerTitle="角色权限"
        actionRef={actionRef}
        rowKey="code"
        search={false}
        columns={columns}
        request={async () => {
          const data = await listRoles();
          return { data, success: true };
        }}
        toolBarRender={() => [
          <ModalForm
            key="add"
            title="新建角色"
            trigger={
              <Button type="primary" icon={<PlusOutlined />}>
                新建
              </Button>
            }
            modalProps={{ destroyOnClose: true }}
            initialValues={{ status: 'active' }}
            onFinish={async (values) => {
              await createRole({
                code: values.code,
                name: values.name,
                description: values.description || '',
                permissions: [],
              });
              message.success('已创建，请继续设置权限');
              actionRef.current?.reload();
              return true;
            }}
          >
            <RoleBasicFields />
          </ModalForm>,
        ]}
      />

      <Modal
        title={permRole ? `权限 — ${permRole.name}` : '权限'}
        open={!!permRole}
        width={560}
        destroyOnClose
        confirmLoading={permSaving}
        onCancel={() => setPermRole(null)}
        onOk={async () => {
          if (!permRole) return;
          setPermSaving(true);
          try {
            const leafSet = new Set(allLeafKeys);
            const permissions = checkedKeys.filter((k) => leafSet.has(k));
            await updateRole(permRole.code, { permissions });
            message.success('权限已保存');
            setPermRole(null);
            actionRef.current?.reload();
          } finally {
            setPermSaving(false);
          }
        }}
      >
        <div style={{ marginBottom: 12 }}>
          <Space>
            <a
              onClick={() => setCheckedKeys(allLeafKeys)}
            >
              全选
            </a>
            <a onClick={() => setCheckedKeys([])}>全不选</a>
          </Space>
        </div>
        <Tree
          checkable
          defaultExpandAll
          treeData={treeData}
          checkedKeys={checkedKeys}
          onCheck={(keys) => {
            const list = Array.isArray(keys) ? keys : keys.checked;
            setCheckedKeys(list.map(String));
          }}
          style={{ maxHeight: 420, overflow: 'auto' }}
        />
      </Modal>
    </>
  );
}
