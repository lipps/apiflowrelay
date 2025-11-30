import apiClient from './client';

export const getDashboardStats = async () => {
  return await apiClient.get('/admin/dashboard');
};

export const getUsers = async (params) => {
  return await apiClient.get('/admin/users', { params });
};

export const updateUser = async (userId, data) => {
  return await apiClient.put(`/admin/users/${userId}`, data);
};

export const getAnalytics = async (period = '7d') => {
  return await apiClient.get('/admin/analytics', { params: { period } });
};

export const getSystemHealth = async () => {
  return await apiClient.get('/admin/health');
};
