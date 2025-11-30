import React, { useEffect, useState } from 'react';
import { Row, Col, Card, Statistic, Table, Spin } from 'antd';
import {
  UserOutlined,
  ShoppingCartOutlined,
  GiftOutlined,
  TrophyOutlined
} from '@ant-design/icons';
import { getDashboardStats } from '../api/admin';

const Dashboard = () => {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState(null);

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    try {
      const data = await getDashboardStats();
      setStats(data.data);
    } catch (error) {
      console.error('加载统计数据失败:', error);
    } finally {
      setLoading(false);
    }
  };

  const providerColumns = [
    {
      title: '渠道名称',
      dataIndex: 'name',
      key: 'name'
    },
    {
      title: '类型',
      dataIndex: 'type',
      key: 'type'
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (status) => (
        <span style={{ color: status === 'active' ? '#52c41a' : '#ff4d4f' }}>
          {status === 'active' ? '正常' : '异常'}
        </span>
      )
    },
    {
      title: '成功率',
      dataIndex: ['stats', 'successRate'],
      key: 'successRate',
      render: (rate) => `${rate}%`
    },
    {
      title: '平均响应时间',
      dataIndex: ['stats', 'avgResponseTime'],
      key: 'avgResponseTime',
      render: (time) => `${time}ms`
    }
  ];

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '100px' }}>
        <Spin size="large" />
      </div>
    );
  }

  return (
    <div>
      <h1 style={{ fontSize: 24, fontWeight: 'bold', marginBottom: 24 }}>
        仪表板
      </h1>

      <Row gutter={[16, 16]}>
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title="总用户数"
              value={stats?.users?.total || 0}
              prefix={<UserOutlined />}
              valueStyle={{ color: '#1890ff' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title="活跃用户"
              value={stats?.users?.active || 0}
              prefix={<UserOutlined />}
              valueStyle={{ color: '#52c41a' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title="订单总数"
              value={stats?.orders?.total || 0}
              prefix={<ShoppingCartOutlined />}
              valueStyle={{ color: '#722ed1' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title="总收入"
              value={stats?.orders?.revenue || 0}
              prefix={<TrophyOutlined />}
              precision={2}
              valueStyle={{ color: '#faad14' }}
            />
          </Card>
        </Col>
      </Row>

      <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
        <Col xs={24} sm={12}>
          <Card>
            <Statistic
              title="卡密总数"
              value={stats?.cards?.total || 0}
              prefix={<GiftOutlined />}
            />
            <div style={{ marginTop: 16 }}>
              <p>已使用: {stats?.cards?.used || 0}</p>
              <p>未使用: {stats?.cards?.unused || 0}</p>
            </div>
          </Card>
        </Col>
      </Row>

      <Card
        title="上游渠道状态"
        style={{ marginTop: 16 }}
      >
        <Table
          columns={providerColumns}
          dataSource={stats?.providers || []}
          rowKey="name"
          pagination={false}
        />
      </Card>
    </div>
  );
};

export default Dashboard;
