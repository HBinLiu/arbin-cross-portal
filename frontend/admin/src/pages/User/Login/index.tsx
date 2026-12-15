import { LockOutlined, UserOutlined } from '@ant-design/icons';
import { LoginForm, ProFormText } from '@ant-design/pro-components';
import { history } from '@umijs/max';
import { message } from 'antd';
import { login } from '@/services/admin';

export default function LoginPage() {
  return (
    <div style={{ height: '100vh', display: 'grid', placeItems: 'center', background: '#f5f5f5' }}>
      <LoginForm
        title="Arbin 站群中台"
        subTitle="平台员工登录（与站点会员分离）"
        onFinish={async (values) => {
          const res = await login(values.email, values.password);
          localStorage.setItem('arbin_admin_token', res.access_token);
          message.success('登录成功');
          history.push('/sites');
          window.location.reload();
          return true;
        }}
      >
        <ProFormText
          name="email"
          fieldProps={{ size: 'large', prefix: <UserOutlined /> }}
          placeholder="邮箱"
          rules={[{ required: true, message: '请输入邮箱' }]}
        />
        <ProFormText.Password
          name="password"
          fieldProps={{ size: 'large', prefix: <LockOutlined /> }}
          placeholder="密码"
          rules={[{ required: true, message: '请输入密码' }]}
        />
      </LoginForm>
    </div>
  );
}
