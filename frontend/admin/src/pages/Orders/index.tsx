import type { ActionType, ProColumns } from '@ant-design/pro-components';
import { ProTable } from '@ant-design/pro-components';
import { useSearchParams } from '@umijs/max';
import { Tag } from 'antd';
import { useEffect, useMemo, useRef, useState } from 'react';
import { listOrders, listSites, type OrderRow, type Site } from '@/services/admin';

const STATUS_LABEL: Record<string, string> = {
  pending_payment: '待支付',
  paid: '已支付',
  fulfilled: '已履约',
  cancelled: '已取消',
  refunded: '已退款',
};

const SKU_LABEL: Record<string, string> = {
  subscription: '订阅',
  credit_pack: '积分包',
};

export default function OrdersPage() {
  const actionRef = useRef<ActionType>();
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

  const columns: ProColumns<OrderRow>[] = [
    { title: '订单号', dataIndex: 'id', copyable: true, width: 220, search: false },
    { title: '站点', dataIndex: 'site_name', width: 120, search: false },
    {
      title: '站点',
      dataIndex: 'site_id',
      hideInTable: true,
      valueType: 'select',
      fieldProps: { options: siteOptions, allowClear: true, showSearch: true },
      initialValue: presetSiteId,
    },
    { title: '会员', dataIndex: 'user_email', ellipsis: true, search: false },
    {
      title: '类型',
      dataIndex: 'sku_type',
      width: 100,
      valueType: 'select',
      valueEnum: {
        subscription: { text: '订阅' },
        credit_pack: { text: '积分包' },
      },
      render: (_, row) => SKU_LABEL[row.sku_type] || row.sku_type,
    },
    {
      title: '金额',
      dataIndex: 'amount_cents',
      width: 100,
      search: false,
      render: (_, row) => `${(row.amount_cents / 100).toFixed(2)} ${row.currency}`,
    },
    {
      title: '状态',
      dataIndex: 'status',
      width: 100,
      valueType: 'select',
      valueEnum: {
        pending_payment: { text: '待支付' },
        paid: { text: '已支付' },
        fulfilled: { text: '已履约' },
        cancelled: { text: '已取消' },
        refunded: { text: '已退款' },
      },
      render: (_, row) => <Tag>{STATUS_LABEL[row.status] || row.status}</Tag>,
    },
    {
      title: '创建时间',
      dataIndex: 'created_at',
      width: 180,
      search: false,
      valueType: 'dateTime',
    },
  ];

  return (
    <ProTable<OrderRow>
      headerTitle="订单管理"
      actionRef={actionRef}
      rowKey="id"
      columns={columns}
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
        const res = await listOrders({
          site_id: (params.site_id as string) || undefined,
          status: (params.status as string) || undefined,
          sku_type: (params.sku_type as string) || undefined,
          limit,
          offset: (current - 1) * limit,
        });
        return { data: res.items, success: true, total: res.total };
      }}
    />
  );
}
