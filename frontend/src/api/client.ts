import axios from 'axios';
import type { Category, EnquiryResult, EnquirySubmissionPayload, Product, SiteSettings } from '../types';

export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ||
  (import.meta.env.PROD ? '/api' : 'http://localhost:5000/api');

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

export async function fetchCategories(): Promise<Category[]> {
  const { data } = await apiClient.get<{ categories: Category[] }>('/categories');
  return data.categories;
}

export async function fetchCategoryBySlug(slug: string): Promise<{ category: Category; products: Product[] }> {
  const { data } = await apiClient.get<{ category: Category; products: Product[] }>(`/categories/${slug}`);
  return data;
}

export interface ProductQueryParams {
  q?: string;
  category?: string;
  size?: string;
  colour?: string;
  sort?: string;
  minPrice?: string;
  maxPrice?: string;
  inStock?: boolean;
  featured?: boolean;
  page?: number;
  limit?: number;
}

export async function fetchProducts(params: ProductQueryParams = {}) {
  const queryParams: Record<string, string | number> = {};
  if (params.q) queryParams.q = params.q;
  if (params.category) queryParams.category = params.category;
  if (params.size) queryParams.size = params.size;
  if (params.colour) queryParams.colour = params.colour;
  if (params.sort) queryParams.sort = params.sort;
  if (params.minPrice) queryParams.minPrice = params.minPrice;
  if (params.maxPrice) queryParams.maxPrice = params.maxPrice;
  if (params.inStock) queryParams.inStock = 'true';
  if (params.featured) queryParams.featured = 'true';
  if (params.page) queryParams.page = params.page;
  if (params.limit) queryParams.limit = params.limit;

  const { data } = await apiClient.get<{
    products: Product[];
    facets?: { sizes: string[]; colours: string[] };
    pagination: { total: number; page: number; limit: number; totalPages: number };
  }>('/products', { params: queryParams });

  return data;
}

export async function fetchProductBySlug(slug: string): Promise<Product> {
  const { data } = await apiClient.get<{ product: Product }>(`/products/${slug}`);
  return data.product;
}

export async function fetchPublicSettings(): Promise<SiteSettings> {
  const { data } = await apiClient.get<{ settings: SiteSettings }>('/settings');
  return data.settings;
}

export async function submitEnquiry(payload: EnquirySubmissionPayload): Promise<EnquiryResult> {
  const { data } = await apiClient.post<EnquiryResult>('/enquiries', payload);
  return data;
}

const SESSION_STORAGE_KEY = 'he_guest_session_id';

export function getGuestSessionId(): string {
  try {
    let sid = localStorage.getItem(SESSION_STORAGE_KEY);
    if (!sid) {
      sid = `he_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
      localStorage.setItem(SESSION_STORAGE_KEY, sid);
    }
    return sid;
  } catch {
    return `he_mem_${Date.now()}`;
  }
}

export async function syncGuestCart(
  items: Array<{ productId: number; variantId?: number; size?: string; colour?: string; quantity: number }>
) {
  const sessionId = getGuestSessionId();
  const { data } = await apiClient.post('/cart/sync', { sessionId, items });
  return data;
}

export async function submitContactEnquiry(payload: {
  name: string;
  phone: string;
  email?: string;
  message: string;
}) {
  const { data } = await apiClient.post<{
    enquiry: { id: number; referenceCode: string; status: string; createdAt: string };
    whatsappUrl: string;
  }>('/contact', payload);
  return data;
}
