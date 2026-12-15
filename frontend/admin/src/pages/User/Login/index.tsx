import { history } from '@umijs/max';
import { Button, Checkbox, Form, Input, message } from 'antd';
import { useEffect, useState } from 'react';
import { login } from '@/services/admin';
import './index.less';

const REMEMBER_KEY = 'arbin_admin_remember_email';

export default function LoginPage() {
  const remembered = localStorage.getItem(REMEMBER_KEY) || undefined;
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    document.title = '登录 - Arbin 站群中台';
  }, []);

  return (
    <div className="loginPage">
      <div className="loginCard">
        <div className="brand">
          <img className="logo" src="/logo.png" alt="Arbin" />
          <h1 className="title">Arbin 站群中台</h1>
        </div>

        <Form
          layout="vertical"
          requiredMark
          initialValues={{
            email: remembered,
            remember: Boolean(remembered),
          }}
          onFinish={async (values) => {
            setLoading(true);
            try {
              const res = await login(values.email.trim(), values.password);
              localStorage.setItem('arbin_admin_token', res.access_token);
              if (values.remember) {
                localStorage.setItem(REMEMBER_KEY, values.email.trim());
              } else {
                localStorage.removeItem(REMEMBER_KEY);
              }
              message.success('登录成功');
              history.push('/sites');
              window.location.reload();
            } catch {
              message.error('登录失败，请检查用户名或密码');
            } finally {
              setLoading(false);
            }
          }}
        >
          <Form.Item
            label="用户名"
            name="email"
            rules={[{ required: true, message: '请输入用户名' }]}
          >
            <Input size="large" placeholder="admin@example.com" autoComplete="username" />
          </Form.Item>

          <Form.Item
            label="密码"
            name="password"
            rules={[{ required: true, message: '请输入密码' }]}
          >
            <Input.Password size="large" placeholder="请输入密码" autoComplete="current-password" />
          </Form.Item>

          <div className="extraRow">
            <Form.Item name="remember" valuePropName="checked" noStyle>
              <Checkbox>记住我</Checkbox>
            </Form.Item>
            <Button
              type="link"
              className="forgotLink"
              onClick={() => message.info('请联系超级管理员重置密码')}
            >
              忘记密码
            </Button>
          </div>

          <Form.Item style={{ marginBottom: 0 }}>
            <Button type="primary" htmlType="submit" block size="large" loading={loading} className="submitBtn">
              登录
            </Button>
          </Form.Item>
        </Form>
      </div>
    </div>
  );
}
