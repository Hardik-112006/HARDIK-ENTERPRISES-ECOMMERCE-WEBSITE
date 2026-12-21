import { apiClient } from './client';
import type { AdminUser, Category, Product, ProductVariant, SiteSettings } from '../types';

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

export async function adminFetchProducts(): Promise<Product[]> {
  const { data } = await apiClient.get<{ products: Product[] }>('/admin/products');
  return data.products;
}

export async function adminCreateProduct(payload: Partial<Product>): Promise<Product> {
  const { data } = await apiClient.post<{ product: Product }>('/admin/products', payload);
  return data.product;
}

export async function adminUpdateProduct(id: number, payload: Partial<Product>): Promise<Product> {
  const { data } = await apiClient.put<{ product: Product }>(`/admin/products/${id}`, payload);
  return data.product;
}

export async function adminDeactivateProduct(id: number): Promise<void> {
  await apiClient.delete(`/admin/products/${id}`);
}

export async function adminFetchCategories(): Promise<Category[]> {
  const { data } = await apiClient.get<{ categories: Category[] }>('/admin/categories');
  return data.categories;
}

export async function adminCreateCategory(payload: Partial<Category>): Promise<Category> {
  const { data } = await apiClient.post<{ category: Category }>('/admin/categories', payload);
  return data.category;
}

export async function adminUpdateCategory(id: number, payload: Partial<Category>): Promise<Category> {
  const { data } = await apiClient.put<{ category: Category }>(`/admin/categories/${id}`, payload);
  return data.category;
}

export async function adminFetchVariants(productId: number): Promise<ProductVariant[]> {
  const { data } = await apiClient.get<{ variants: ProductVariant[] }>(`/admin/products/${productId}/variants`);
  return data.variants;
}

export async function adminCreateVariant(
  productId: number,
  payload: Omit<ProductVariant, 'id' | 'product_id'>
): Promise<ProductVariant> {
  const { data } = await apiClient.post<{ variant: ProductVariant }>(
    `/admin/products/${productId}/variants`,
    payload
  );
  return data.variant;
}

export async function adminUpdateVariant(
  variantId: number,
  payload: Omit<ProductVariant, 'id' | 'product_id'>
): Promise<ProductVariant> {
  const { data } = await apiClient.put<{ variant: ProductVariant }>(`/admin/variants/${variantId}`, payload);
  return data.variant;
}

export async function adminDeleteVariant(variantId: number): Promise<void> {
  await apiClient.delete(`/admin/variants/${variantId}`);
}

export async function adminFetchSettings(): Promise<SiteSettings | null> {
  const { data } = await apiClient.get<{ settings: SiteSettings | null }>('/admin/settings');
  return data.settings;
}

export async function adminUpdateSettings(payload: Partial<SiteSettings>): Promise<SiteSettings> {
  const { data } = await apiClient.put<{ settings: SiteSettings }>('/admin/settings', payload);
  return data.settings;
}
