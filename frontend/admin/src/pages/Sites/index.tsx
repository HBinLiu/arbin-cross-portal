import { PlusOutlined } from '@ant-design/icons';
import type { ActionType, ProColumns } from '@ant-design/pro-components';
import { ModalForm, ProFormText, ProTable } from '@ant-design/pro-components';
import { Access, history, useAccess } from '@umijs/max';
import { Button, Form, Input, Modal, Space, message } from 'antd';
import { useRef, useState } from 'react';
import { bindDomain, createSite, listSites, type Site } from '@/services/admin';

export default function SitesPage() {
  const actionRef = useRef<ActionType>();
  const access = useAccess();
  const [domainSite, setDomainSite] = useState<Site | null>(null);
  const [domainForm] = Form.useForm();

  const columns: ProColumns<Site>[] = [
    { title: '名称', dataIndex: 'name' },
    { title: 'Slug', dataIndex: 'slug', copyable: true },
    { title: '类型', dataIndex: 'app_type', width: 120 },
    { title: '状态', dataIndex: 'status', width: 100 },
    { title: 'ID', dataIndex: 'id', ellipsis: true, copyable: true },
    {
      title: '操作',
      valueType: 'option',
      width: 220,
      render: (_, row) => (
        <Space>
          <Access accessible={access.canManagePlans}>
            <a onClick={() => history.push(`/sites/${row.id}/plans`)}>套餐</a>
          </Access>
          <Access accessible={access.canManageDomain}>
            <a onClick={() => setDomainSite(row)}>绑域名</a>
          </Access>
        </Space>
      ),
    },
  ];

  return (
    <>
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
              onFinish={async (values) => {
                await createSite({
                  slug: values.slug,
                  name: values.name,
                  app_type: values.app_type || 'tool',
                });
                message.success('已创建');
                actionRef.current?.reload();
                return true;
              }}
            >
              <ProFormText name="name" label="名称" rules={[{ required: true }]} />
              <ProFormText
                name="slug"
                label="Slug"
                rules={[{ required: true }, { pattern: /^[a-z0-9-]+$/, message: '仅小写字母数字与-' }]}
              />
              <ProFormText name="app_type" label="app_type" initialValue="tool" />
            </ModalForm>
          </Access>,
        ]}
      />

      <Modal
        title={domainSite ? `绑定域名 — ${domainSite.name}` : '绑定域名'}
        open={!!domainSite}
        onCancel={() => setDomainSite(null)}
        onOk={async () => {
          const v = await domainForm.validateFields();
          if (!domainSite) return;
          await bindDomain(domainSite.id, v.host, true);
          message.success('已绑定（请自行配置 DNS / 证书）');
          setDomainSite(null);
          domainForm.resetFields();
        }}
      >
        <Form form={domainForm} layout="vertical">
          <Form.Item
            name="host"
            label="域名"
            rules={[{ required: true, message: '如 tools.example.com' }]}
          >
            <Input placeholder="tools.example.com" />
          </Form.Item>
        </Form>
      </Modal>
    </>
  );
}
