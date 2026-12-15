import { PlusOutlined } from '@ant-design/icons';
import type { ActionType, ProColumns } from '@ant-design/pro-components';
import {
  ModalForm,
  ProFormDigit,
  ProFormSelect,
  ProFormText,
  ProTable,
} from '@ant-design/pro-components';
import { Button, Space, Tag, message } from 'antd';
import { useEffect, useRef, useState } from 'react';
import {
  createDictItem,
  listDictItems,
  listDictTypes,
  updateDictItem,
  updateDictType,
  type DictItem,
  type DictType,
} from '@/services/admin';

const STATUS_OPTIONS = [
  { label: '启用', value: 'active' },
  { label: '停用', value: 'disabled' },
];

export default function DictsPage() {
  const typeRef = useRef<ActionType>();
  const itemRef = useRef<ActionType>();
  const [active, setActive] = useState<DictType | null>(null);

  useEffect(() => {
    itemRef.current?.reload();
  }, [active?.code]);

  const typeColumns: ProColumns<DictType>[] = [
    { title: '编码', dataIndex: 'code', copyable: true, width: 160 },
    { title: '名称', dataIndex: 'name' },
    { title: '说明', dataIndex: 'description', ellipsis: true },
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
      width: 72,
      render: (_, row) => (
        <span onClick={(e) => e.stopPropagation()}>
          <ModalForm
            title="编辑字典类型"
            trigger={<a>编辑</a>}
            modalProps={{ destroyOnClose: true }}
            initialValues={{
              name: row.name,
              description: row.description,
              status: row.status,
            }}
            onFinish={async (values) => {
              const updated = await updateDictType(row.id, {
                name: values.name,
                description: values.description ?? '',
                status: values.status,
              });
              message.success('已保存');
              if (active?.id === row.id) setActive(updated);
              typeRef.current?.reload();
              return true;
            }}
          >
            <ProFormText name="code" label="编码" disabled initialValue={row.code} />
            <ProFormText name="name" label="名称" rules={[{ required: true }]} />
            <ProFormText name="description" label="说明" />
            <ProFormSelect name="status" label="状态" options={STATUS_OPTIONS} rules={[{ required: true }]} />
          </ModalForm>
        </span>
      ),
    },
  ];

  const itemColumns: ProColumns<DictItem>[] = [
    { title: '值', dataIndex: 'value', copyable: true, width: 120 },
    { title: '标签', dataIndex: 'label' },
    { title: '排序', dataIndex: 'sort', width: 80 },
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
            title="编辑字典项"
            trigger={<a>编辑</a>}
            modalProps={{ destroyOnClose: true }}
            initialValues={{
              label: row.label,
              sort: row.sort,
              remark: row.remark,
              status: row.status,
            }}
            onFinish={async (values) => {
              await updateDictItem(row.id, {
                label: values.label,
                sort: values.sort ?? 0,
                remark: values.remark || '',
                status: values.status,
              });
              message.success('已保存');
              itemRef.current?.reload();
              return true;
            }}
          >
            <ProFormText name="value" label="值" disabled initialValue={row.value} />
            <ProFormText name="label" label="标签" rules={[{ required: true }]} />
            <ProFormDigit name="sort" label="排序" min={0} />
            <ProFormText name="remark" label="备注" />
            <ProFormSelect name="status" label="状态" options={STATUS_OPTIONS} rules={[{ required: true }]} />
          </ModalForm>
          <a
            onClick={async () => {
              const next = row.status === 'active' ? 'disabled' : 'active';
              await updateDictItem(row.id, { status: next });
              message.success(next === 'active' ? '已启用' : '已停用');
              itemRef.current?.reload();
            }}
          >
            {row.status === 'active' ? '停用' : '启用'}
          </a>
        </Space>
      ),
    },
  ];

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.2fr', gap: 16 }}>
      <ProTable<DictType>
        headerTitle="字典类型"
        actionRef={typeRef}
        rowKey="id"
        search={false}
        columns={typeColumns}
        pagination={false}
        rowClassName={(row) => (row.id === active?.id ? 'ant-table-row-selected' : '')}
        onRow={(row) => ({
          onClick: () => setActive(row),
          style: { cursor: 'pointer' },
        })}
        request={async () => {
          const data = await listDictTypes();
          if (!active && data.length) setActive(data[0]!);
          return { data, success: true };
        }}
      />

      <ProTable<DictItem>
        headerTitle={active ? `字典项 — ${active.name}（${active.code}）` : '字典项'}
        actionRef={itemRef}
        rowKey="id"
        search={false}
        columns={itemColumns}
        toolBarRender={() =>
          active
            ? [
                <ModalForm
                  key="add"
                  title="新增字典项"
                  trigger={
                    <Button type="primary" icon={<PlusOutlined />}>
                      新增项
                    </Button>
                  }
                  modalProps={{ destroyOnClose: true }}
                  onFinish={async (values) => {
                    await createDictItem(active.code, {
                      value: values.value,
                      label: values.label,
                      sort: values.sort ?? 0,
                      remark: values.remark || '',
                    });
                    message.success('已新增');
                    itemRef.current?.reload();
                    return true;
                  }}
                >
                  <ProFormText
                    name="value"
                    label="值"
                    extra="写入业务字段的编码，创建后不可改"
                    rules={[{ required: true }]}
                  />
                  <ProFormText name="label" label="标签" rules={[{ required: true }]} />
                  <ProFormDigit name="sort" label="排序" initialValue={0} min={0} />
                  <ProFormText name="remark" label="备注" />
                </ModalForm>,
              ]
            : []
        }
        request={async () => {
          if (!active) return { data: [], success: true };
          const data = await listDictItems(active.code);
          return { data, success: true };
        }}
      />
    </div>
  );
}
