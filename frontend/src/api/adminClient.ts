import { apiClient } from './client';
import type { AdminUser } from '../types';

export async function adminLogin(email: string, password: string): Promise<AdminUser> {
  const { data } = await apiClient.post<{ admin: AdminUser }>('/admin/login', { email, password });
  return data.admin;
}

export async function adminLogout(): Promise<void> {
  await apiClient.post('/admin/logout');
}

export async function fetchAdminMe(): Promise<AdminUser> {
  const { data } = await apiClient.get<{ admin: AdminUser }>('/admin/me');
  return data.admin;
}
