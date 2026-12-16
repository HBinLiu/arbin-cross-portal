import { PlusOutlined } from '@ant-design/icons';
import type { ActionType, ProColumns } from '@ant-design/pro-components';
import {
  ModalForm,
  ProFormSelect,
  ProFormSwitch,
  ProFormText,
  ProFormTextArea,
  ProTable,
} from '@ant-design/pro-components';
import { Access, history, useAccess } from '@umijs/max';
import { Button, Popconfirm, Space, Table, message } from 'antd';
import { useEffect, useRef, useState } from 'react';
import {
  TOOL_ID_OPTIONS,
  addSiteDomain,
  cloneSite,
  createSite,
  deleteSiteDomain,
  getSiteBrand,
  listDictOptions,
  listSiteDomains,
  listSites,
  updateSiteBrand,
  type DictOption,
  type Site,
  type SiteDomain,
} from '@/services/admin';

export default function SitesPage() {
  const actionRef = useRef<ActionType>();
  const access = useAccess();
  const [categoryOptions, setCategoryOptions] = useState<DictOption[]>([]);
  const [cloneTarget, setCloneTarget] = useState<Site | null>(null);
  const [brandTarget, setBrandTarget] = useState<Site | null>(null);
  const [domainTarget, setDomainTarget] = useState<Site | null>(null);
  const [domains, setDomains] = useState<SiteDomain[]>([]);
  const categoryLabel = Object.fromEntries(categoryOptions.map((o) => [o.value, o.label]));

  useEffect(() => {
    listDictOptions('site_category')
      .then(setCategoryOptions)
      .catch(() => setCategoryOptions([]));
  }, []);

  useEffect(() => {
    if (!domainTarget) {
      setDomains([]);
      return;
    }
    listSiteDomains(domainTarget.id)
      .then(setDomains)
      .catch(() => setDomains([]));
  }, [domainTarget]);

  const columns: ProColumns<Site>[] = [
    { title: '名称', dataIndex: 'name' },
    { title: '标识', dataIndex: 'slug', copyable: true },
    {
      title: '工具',
      dataIndex: 'tool_id',
      width: 120,
      render: (_, row) => row.tool_id || '—',
    },
    {
      title: '类型',
      dataIndex: 'category',
      width: 100,
      render: (_, row) => categoryLabel[row.category] || row.category,
    },
    { title: '说明', dataIndex: 'description', ellipsis: true, search: false },
    { title: '状态', dataIndex: 'status', width: 90, search: false },
    {
      title: '操作',
      valueType: 'option',
      width: 320,
      render: (_, row) => (
        <Space size={8} wrap>
          <Access accessible={access.canCreateSite}>
            <a onClick={() => setCloneTarget(row)}>复制</a>
          </Access>
          <Access accessible={access.canUpdateSite}>
            <a onClick={() => setBrandTarget(row)}>品牌</a>
          </Access>
          <Access accessible={access.canUpdateSite}>
            <a onClick={() => setDomainTarget(row)}>域名</a>
          </Access>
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
              modalProps={{ destroyOnClose: true }}
              initialValues={{
                category: categoryOptions[0]?.value || 'tool',
                tool_id: 'humanizer',
                allow_credits_without_sub: true,
              }}
              onFinish={async (values) => {
                const hosts = String(values.hosts || '')
                  .split(/[\s,]+/)
                  .map((h: string) => h.trim())
                  .filter(Boolean);
                await createSite({
                  name: values.name,
                  slug: values.slug,
                  description: values.description || '',
                  category: values.category || 'tool',
                  tool_id: values.tool_id,
                  hosts,
                  brand: { brand_name: values.name },
                  allow_credits_without_sub: values.allow_credits_without_sub,
                });
                message.success('已创建');
                actionRef.current?.reload();
                return true;
              }}
            >
              <ProFormText
                name="name"
                label="名称"
                rules={[{ required: true, message: '请输入名称' }]}
              />
              <ProFormText
                name="slug"
                label="标识"
                rules={[
                  { required: true, message: '请输入标识' },
                  { pattern: /^[a-z0-9-]+$/, message: '仅小写字母数字与-' },
                ]}
              />
              <ProFormSelect
                name="tool_id"
                label="工具 tool_id"
                options={TOOL_ID_OPTIONS}
                rules={[{ required: true, message: '请选择工具' }]}
              />
              <ProFormSelect
                name="category"
                label="类型"
                options={categoryOptions}
                rules={[{ required: true, message: '请选择类型' }]}
              />
              <ProFormText
                name="hosts"
                label="域名（可选）"
                placeholder="example.com www.example.com，空格或逗号分隔"
              />
              <ProFormSwitch name="allow_credits_without_sub" label="无订阅也可扣积分" />
              <ProFormTextArea name="description" label="说明" fieldProps={{ rows: 3 }} />
            </ModalForm>
          </Access>,
        ]}
      />

      <ModalForm
        title={cloneTarget ? `复制站点：${cloneTarget.name}` : '复制站点'}
        open={!!cloneTarget}
        onOpenChange={(open) => {
          if (!open) setCloneTarget(null);
        }}
        modalProps={{ destroyOnClose: true }}
        initialValues={
          cloneTarget
            ? {
                name: `${cloneTarget.name} Copy`,
                slug: `${cloneTarget.slug}-copy`,
              }
            : undefined
        }
        onFinish={async (values) => {
          if (!cloneTarget) return false;
          const hosts = String(values.hosts || '')
            .split(/[\s,]+/)
            .map((h: string) => h.trim())
            .filter(Boolean);
          await cloneSite(cloneTarget.id, {
            name: values.name,
            slug: values.slug,
            description: values.description || '',
            hosts,
            brand: values.brand_name ? { brand_name: values.brand_name } : undefined,
          });
          message.success('已复制（套餐需另行配置）');
          setCloneTarget(null);
          actionRef.current?.reload();
          return true;
        }}
      >
        <ProFormText name="name" label="新名称" rules={[{ required: true }]} />
        <ProFormText
          name="slug"
          label="新标识"
          rules={[
            { required: true },
            { pattern: /^[a-z0-9-]+$/, message: '仅小写字母数字与-' },
          ]}
        />
        <ProFormText name="brand_name" label="品牌名（可选，默认沿用源站）" />
        <ProFormText name="hosts" label="域名（可选）" placeholder="b.example.com" />
        <ProFormTextArea name="description" label="说明" fieldProps={{ rows: 2 }} />
      </ModalForm>

      <ModalForm
        title={brandTarget ? `品牌：${brandTarget.name}` : '品牌'}
        open={!!brandTarget}
        onOpenChange={(open) => {
          if (!open) setBrandTarget(null);
        }}
        modalProps={{ destroyOnClose: true }}
        request={async () => {
          if (!brandTarget) return {};
          const b = await getSiteBrand(brandTarget.id);
          return {
            brand_name: b.brand_name,
            logo_url: b.logo_url,
            favicon_url: b.favicon_url,
            accent: b.theme?.accent || '',
            locale_default: b.locale_default || 'auto',
          };
        }}
        onFinish={async (values) => {
          if (!brandTarget) return false;
          await updateSiteBrand(brandTarget.id, {
            brand_name: values.brand_name,
            logo_url: values.logo_url || '',
            favicon_url: values.favicon_url || '',
            locale_default: values.locale_default,
            theme: values.accent ? { accent: values.accent } : undefined,
          });
          message.success('品牌已保存');
          setBrandTarget(null);
          return true;
        }}
      >
        <ProFormText name="brand_name" label="品牌名" rules={[{ required: true }]} />
        <ProFormText name="logo_url" label="Logo URL" />
        <ProFormText name="favicon_url" label="Favicon URL" />
        <ProFormText name="accent" label="主色 accent" placeholder="#1f6b45" />
        <ProFormSelect
          name="locale_default"
          label="默认语言"
          options={[
            { label: '自动', value: 'auto' },
            { label: 'English', value: 'en' },
            { label: '中文', value: 'zh' },
          ]}
        />
      </ModalForm>

      <ModalForm
        title={domainTarget ? `域名：${domainTarget.name}` : '域名'}
        open={!!domainTarget}
        onOpenChange={(open) => {
          if (!open) setDomainTarget(null);
        }}
        submitter={{
          searchConfig: { submitText: '添加域名' },
        }}
        modalProps={{ destroyOnClose: true, width: 640 }}
        onFinish={async (values) => {
          if (!domainTarget) return false;
          await addSiteDomain(domainTarget.id, {
            host: values.host,
            is_primary: !!values.is_primary,
          });
          message.success('已添加');
          const next = await listSiteDomains(domainTarget.id);
          setDomains(next);
          return false;
        }}
      >
        <ProFormText
          name="host"
          label="Host"
          placeholder="example.com"
          rules={[{ required: true, message: '请输入 host' }]}
        />
        <ProFormSwitch name="is_primary" label="设为主域" />
        <Table
          size="small"
          rowKey="id"
          pagination={false}
          style={{ marginTop: 16 }}
          dataSource={domains}
          columns={[
            { title: 'Host', dataIndex: 'host' },
            {
              title: '主域',
              dataIndex: 'is_primary',
              width: 80,
              render: (v) => (v ? '是' : ''),
            },
            {
              title: '操作',
              width: 80,
              render: (_, row) => (
                <Popconfirm
                  title="删除该域名？"
                  onConfirm={async () => {
                    if (!domainTarget) return;
                    await deleteSiteDomain(domainTarget.id, row.id);
                    setDomains(await listSiteDomains(domainTarget.id));
                    message.success('已删除');
                  }}
                >
                  <a>删除</a>
                </Popconfirm>
              ),
            },
          ]}
        />
        <p style={{ marginTop: 12, color: '#888', fontSize: 12 }}>
          DNS / TLS 仍由运维配置；此处只登记 Host ↔ 站点映射。www 与 apex 请各加一条。
        </p>
      </ModalForm>
    </>
  );
}
