import type { ActionType, ProColumns } from '@ant-design/pro-components';
import { ProTable } from '@ant-design/pro-components';
import { Access, useAccess, useSearchParams } from '@umijs/max';
import { Tag, message } from 'antd';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  listMembers,
  listSites,
  updateMember,
  type Member,
  type Site,
} from '@/services/admin';

export default function MembersPage() {
  const actionRef = useRef<ActionType>();
  const access = useAccess();
  const [searchParams] = useSearchParams();
  const [sites, setSites] = useState<Site[]>([]);

  useEffect(() => {
    listSites()
      .then(setSites)
      .catch(() => setSites([]));
  }, []);

  const siteOptions = useMemo(
    () => sites.map((s) => ({ label: s.name, value: s.id })),
    [sites],
  );

  const presetSiteId = searchParams.get('site_id') || undefined;

  const columns: ProColumns<Member>[] = [
    {
      title: '邮箱',
      dataIndex: 'email',
      copyable: true,
      fieldProps: { placeholder: '模糊搜索' },
    },
    {
      title: '密码',
      dataIndex: 'password',
      copyable: true,
      width: 120,
      ellipsis: true,
      search: false,
    },
    { title: '站点', dataIndex: 'site_name', width: 140, search: false },
    {
      title: '站点',
      dataIndex: 'site_id',
      hideInTable: true,
      valueType: 'select',
      fieldProps: { options: siteOptions, allowClear: true, showSearch: true },
      initialValue: presetSiteId,
    },
    {
      title: '状态',
      dataIndex: 'status',
      width: 90,
      valueType: 'select',
      valueEnum: {
        active: { text: '启用' },
        disabled: { text: '停用' },
      },
      render: (_, row) =>
        row.status === 'active' ? <Tag color="green">启用</Tag> : <Tag>停用</Tag>,
    },
    {
      title: '积分',
      dataIndex: 'credit_balance',
      width: 90,
      search: false,
    },
    {
      title: '注册时间',
      dataIndex: 'created_at',
      width: 180,
      search: false,
      valueType: 'dateTime',
    },
    {
      title: '操作',
      valueType: 'option',
      width: 80,
      search: false,
      render: (_, row) => (
        <Access accessible={access.canWriteMembers}>
          <a
            onClick={async () => {
              const next = row.status === 'active' ? 'disabled' : 'active';
              await updateMember(row.id, { status: next });
              message.success(next === 'active' ? '已启用' : '已停用');
              actionRef.current?.reload();
            }}
          >
            {row.status === 'active' ? '停用' : '启用'}
          </a>
        </Access>
      ),
    },
  ];

  return (
    <ProTable<Member>
      headerTitle="会员管理"
      actionRef={actionRef}
      rowKey="id"
      columns={columns}
      form={{ syncToUrl: false }}
      search={{
        span: 6,
        labelWidth: 'auto',
        collapsed: false,
        collapseRender: false,
      }}
      pagination={{ defaultPageSize: 20 }}
      request={async (params) => {
        const limit = params.pageSize || 20;
        const current = params.current || 1;
        const res = await listMembers({
          site_id: (params.site_id as string) || undefined,
          q: (params.email as string) || undefined,
          status: (params.status as string) || undefined,
          limit,
          offset: (current - 1) * limit,
        });
        return { data: res.items, success: true, total: res.total };
      }}
    />
  );
}
