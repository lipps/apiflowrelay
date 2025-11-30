import React, { useEffect, useState } from 'react';
import { Table, Card, Tag, Button, Space, Modal, message } from 'antd';
import { getUsers, updateUser } from '../api/admin';

const Users = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [pagination, setPagination] = useState({
    current: 1,
    pageSize: 10,
    total: 0
  });

  useEffect(() => {
    loadUsers();
  }, [pagination.current, pagination.pageSize]);

  const loadUsers = async () => {
    setLoading(true);
    try {
      const data = await getUsers({
        page: pagination.current,
        limit: pagination.pageSize
      });
      setUsers(data.data.users);
      setPagination({
        ...pagination,
        total: data.data.pagination.total
      });
    } catch (error) {
      message.error('加载用户列表失败');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateUser = (user) => {
    Modal.confirm({
      title: '更新用户状态',
      content: `确定要${user.isActive ? '禁用' : '启用'}用户 ${user.username} 吗？`,
      onOk: async () => {
        try {
          await updateUser(user._id, { isActive: !user.isActive });
          message.success('更新成功');
          loadUsers();
        } catch (error) {
          message.error('更新失败');
        }
      }
    });
  };

  const columns = [
    {
      title: '用户名',
      dataIndex: 'username',
      key: 'username'
    },
    {
      title: '邮箱',
      dataIndex: 'email',
      key: 'email'
    },
    {
      title: '角色',
      dataIndex: 'role',
      key: 'role',
      render: (role) => {
        const colors = {
          admin: 'red',
          user: 'blue',
          support: 'green'
        };
        const labels = {
          admin: '管理员',
          user: '用户',
          support: '客服'
        };
        return <Tag color={colors[role]}>{labels[role]}</Tag>;
      }
    },
    {
      title: '余额',
      dataIndex: 'balance',
      key: 'balance',
      render: (balance) => `¥${balance.toFixed(2)}`
    },
    {
      title: '状态',
      dataIndex: 'isActive',
      key: 'isActive',
      render: (isActive) => (
        <Tag color={isActive ? 'green' : 'red'}>
          {isActive ? '正常' : '禁用'}
        </Tag>
      )
    },
    {
      title: '注册时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      render: (date) => new Date(date).toLocaleDateString()
    },
    {
      title: '操作',
      key: 'action',
      render: (_, record) => (
        <Space>
          <Button
            size="small"
            type={record.isActive ? 'danger' : 'primary'}
            onClick={() => handleUpdateUser(record)}
          >
            {record.isActive ? '禁用' : '启用'}
          </Button>
        </Space>
      )
    }
  ];

  return (
    <Card title="用户管理">
      <Table
        columns={columns}
        dataSource={users}
        rowKey="_id"
        loading={loading}
        pagination={{
          current: pagination.current,
          pageSize: pagination.pageSize,
          total: pagination.total,
          onChange: (page, size) => {
            setPagination({ ...pagination, current: page, pageSize: size || 10 });
          }
        }}
      />
    </Card>
  );
};

export default Users;
