import { PageContainer, ModalForm, ProFormDigit, ProFormSelect, ProFormText } from '@ant-design/pro-components';
import { useParams } from '@umijs/max';
import { Button, Card, Space, message } from 'antd';
import { createCreditPack, createPlan } from '@/services/admin';

export default function SitePlansPage() {
  const { siteId = '' } = useParams<{ siteId: string }>();

  return (
    <PageContainer title="套餐与积分包">
      <Space direction="vertical" size="large" style={{ width: '100%' }}>
        <Card title="创建订阅套餐">
          <ModalForm
            title="新建套餐"
            trigger={<Button type="primary">新建月/季/年套餐</Button>}
            onFinish={async (values) => {
              await createPlan(siteId, {
                name: values.name,
                period: values.period,
                price_cents: values.price_cents,
              });
              message.success('套餐已创建');
              return true;
            }}
          >
            <ProFormText name="name" label="名称" rules={[{ required: true }]} />
            <ProFormSelect
              name="period"
              label="周期"
              options={[
                { label: '月', value: 'month' },
                { label: '季', value: 'quarter' },
                { label: '年', value: 'year' },
              ]}
              rules={[{ required: true }]}
            />
            <ProFormDigit
              name="price_cents"
              label="价格（分）"
              min={0}
              rules={[{ required: true }]}
            />
          </ModalForm>
        </Card>

        <Card title="创建积分包">
          <ModalForm
            title="新建积分包"
            trigger={<Button>新建积分包</Button>}
            onFinish={async (values) => {
              await createCreditPack(siteId, {
                name: values.name,
                credits: values.credits,
                price_cents: values.price_cents,
              });
              message.success('积分包已创建');
              return true;
            }}
          >
            <ProFormText name="name" label="名称" rules={[{ required: true }]} />
            <ProFormDigit name="credits" label="积分数" min={1} rules={[{ required: true }]} />
            <ProFormDigit
              name="price_cents"
              label="价格（分）"
              min={0}
              rules={[{ required: true }]}
            />
          </ModalForm>
        </Card>
      </Space>
    </PageContainer>
  );
}
