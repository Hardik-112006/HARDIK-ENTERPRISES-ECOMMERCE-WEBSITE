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

export async function adminFetchProductImages(productId: number) {
  const { data } = await apiClient.get(`/admin/products/${productId}/images`);
  return data.images;
}

export async function adminCreateProductImage(productId: number, payload: any) {
  const { data } = await apiClient.post(`/admin/products/${productId}/images`, payload);
  return data.image;
}

export async function adminUpdateProductImage(imageId: number, payload: any) {
  const { data } = await apiClient.put(`/admin/images/${imageId}`, payload);
  return data.image;
}

export async function adminDeleteProductImage(imageId: number): Promise<void> {
  await apiClient.delete(`/admin/images/${imageId}`);
}

export async function adminFetchSettings(): Promise<SiteSettings | null> {
  const { data } = await apiClient.get<{ settings: SiteSettings | null }>('/admin/settings');
  return data.settings;
}

export async function adminUpdateSettings(payload: Partial<SiteSettings>): Promise<SiteSettings> {
  const { data } = await apiClient.put<{ settings: SiteSettings }>('/admin/settings', payload);
  return data.settings;
}

export async function adminFetchDashboard() {
  const { data } = await apiClient.get('/admin/dashboard');
  return data;
}

export async function adminFetchEnquiries(params: { status?: string; q?: string; from?: string; to?: string } = {}) {
  const { data } = await apiClient.get('/admin/enquiries', { params });
  return data.enquiries;
}

export async function adminFetchEnquiryDetail(id: number) {
  const { data } = await apiClient.get(`/admin/enquiries/${id}`);
  return data.enquiry;
}

export async function adminUpdateEnquiryStatus(id: number, status: string) {
  const { data } = await apiClient.patch(`/admin/enquiries/${id}`, { status });
  return data.enquiry;
}

export async function adminFetchCustomers() {
  const { data } = await apiClient.get('/admin/customers');
  return data.customers;
}

export function getEnquiriesCsvUrl(params: { status?: string; from?: string; to?: string } = {}) {
  const base = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';
  const qs = new URLSearchParams();
  if (params.status) qs.set('status', params.status);
  if (params.from) qs.set('from', params.from);
  if (params.to) qs.set('to', params.to);
  const query = qs.toString();
  return `${base}/admin/reports/enquiries.csv${query ? `?${query}` : ''}`;
}

export async function adminCreateQuotation(enquiryId: number, payload: any) {
  const { data } = await apiClient.post(`/admin/enquiries/${enquiryId}/quotations`, payload);
  return data;
}

export async function adminFetchQuotation(quotationId: number) {
  const { data } = await apiClient.get(`/admin/quotations/${quotationId}`);
  return data;
}

export function getQuotationPdfUrl(quotationId: number) {
  const base = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';
  return `${base}/admin/quotations/${quotationId}/pdf`;
}

export async function adminSendQuotationWhatsApp(quotationId: number) {
  const { data } = await apiClient.post(`/admin/quotations/${quotationId}/send-whatsapp`);
  return data;
}

export async function adminSendQuotationEmail(quotationId: number) {
  const { data } = await apiClient.post(`/admin/quotations/${quotationId}/send-email`);
  return data;
}

export async function adminUpdateQuotationResponse(
  quotationId: number,
  payload: { customerResponse: string; status?: 'accepted' | 'rejected' }
) {
  const { data } = await apiClient.patch(`/admin/quotations/${quotationId}/response`, payload);
  return data;
}
