import { PlusOutlined } from '@ant-design/icons';
import type { ActionType, ProColumns } from '@ant-design/pro-components';
import {
  ModalForm,
  ProFormSelect,
  ProFormText,
  ProFormTextArea,
  ProTable,
} from '@ant-design/pro-components';
import { Access, history, useAccess } from '@umijs/max';
import { Button, Space, message } from 'antd';
import { useEffect, useRef, useState } from 'react';
import {
  createSite,
  listDictOptions,
  listSites,
  type DictOption,
  type Site,
} from '@/services/admin';

export default function SitesPage() {
  const actionRef = useRef<ActionType>();
  const access = useAccess();
  const [categoryOptions, setCategoryOptions] = useState<DictOption[]>([]);
  const categoryLabel = Object.fromEntries(categoryOptions.map((o) => [o.value, o.label]));

  useEffect(() => {
    listDictOptions('site_category')
      .then(setCategoryOptions)
      .catch(() => setCategoryOptions([]));
  }, []);

  const columns: ProColumns<Site>[] = [
    { title: '名称', dataIndex: 'name' },
    { title: '标识', dataIndex: 'slug', copyable: true },
    {
      title: '类型',
      dataIndex: 'category',
      width: 100,
      render: (_, row) => categoryLabel[row.category] || row.category,
    },
    { title: '说明', dataIndex: 'description', ellipsis: true },
    { title: '状态', dataIndex: 'status', width: 100 },
    {
      title: '操作',
      valueType: 'option',
      width: 200,
      render: (_, row) => (
        <Space size={8}>
          <Access accessible={access.canManagePlans}>
            <a onClick={() => history.push(`/sites/${row.id}/plans`)}>套餐</a>
          </Access>
          <Access accessible={access.canReadMembers}>
            <a onClick={() => history.push(`/members?site_id=${row.id}`)}>会员</a>
          </Access>
          <Access accessible={access.canReadOrders}>
            <a onClick={() => history.push(`/orders?site_id=${row.id}`)}>订单</a>
          </Access>
        </Space>
      ),
    },
  ];

  return (
    <ProTable<Site>
      headerTitle="站点列表"
      actionRef={actionRef}
      rowKey="id"
      search={false}
      columns={columns}
      request={async () => {
        const data = await listSites();
        return { data, success: true };
      }}
      toolBarRender={() => [
        <Access key="create" accessible={access.canCreateSite}>
          <ModalForm
            title="创建站点"
            trigger={
              <Button type="primary" icon={<PlusOutlined />}>
                新建站点
              </Button>
            }
            modalProps={{ destroyOnClose: true }}
            initialValues={{ category: categoryOptions[0]?.value || 'tool' }}
            onFinish={async (values) => {
              await createSite({
                name: values.name,
                slug: values.slug,
                description: values.description || '',
                category: values.category || 'tool',
              });
              message.success('已创建');
              actionRef.current?.reload();
              return true;
            }}
          >
            <ProFormText
              name="name"
              label="名称"
              placeholder="站点显示名称"
              rules={[{ required: true, message: '请输入名称' }]}
            />
            <ProFormText
              name="slug"
              label="标识"
              placeholder="如 my-tools"
              rules={[
                { required: true, message: '请输入标识' },
                { pattern: /^[a-z0-9-]+$/, message: '仅小写字母数字与-' },
              ]}
            />
            <ProFormSelect
              name="category"
              label="类型"
              options={categoryOptions}
              rules={[{ required: true, message: '请选择类型' }]}
              fieldProps={{
                notFoundContent: categoryOptions.length
                  ? undefined
                  : '暂无字典项，请先维护 site_category',
              }}
            />
            <ProFormTextArea
              name="description"
              label="说明"
              placeholder="站点用途简述（可选）"
              fieldProps={{ rows: 3, maxLength: 500, showCount: true }}
            />
          </ModalForm>
        </Access>,
      ]}
    />
  );
}
