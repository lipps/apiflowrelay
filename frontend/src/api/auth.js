import apiClient from './client';

export const login = async (username, password) => {
  const response = await apiClient.post('/auth/login', { username, password });
  return response;
};

export const getProfile = async () => {
  return await apiClient.get('/auth/profile');
};

export const logout = () => {
  localStorage.removeItem('token');
};
