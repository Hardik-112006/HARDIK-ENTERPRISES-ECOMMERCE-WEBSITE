export interface Category {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  is_active: boolean;
  product_count?: number;
}

export interface ProductVariant {
  id: number;
  product_id: number;
  size: string;
  colour: string;
  price?: number;
  stock_quantity: number;
  is_available: boolean;
}

export interface ProductImage {
  image_id: number;
  product_id: number;
  image_url: string;
  image_alt: string;
  image_type: string;
  colour: string | null;
  is_primary: boolean;
  display_order: number;
  image_source: string | null;
  usage_license: string | null;
}

export interface Product {
  id: number;
  category_id: number;
  name: string;
  slug: string;
  sku: string;
  short_description: string | null;
  description: string | null;
  price: number;
  currency: string;
  image_url: string | null;
  image_alt?: string | null;
  images?: ProductImage[];
  gallery_urls?: string[];
  fabric_details?: string | null;
  wash_care?: string | null;
  sleeve_type?: string | null;
  sleeve_options?: string[] | null;
  fabric_options?: string[] | null;
  size_options?: number[] | null;
  length_options?: string[] | null;
  option_label?: string | null;
  color_options?: string[] | null;
  trim_detail?: string | null;
  size_pricing?: Record<string, number> | null;
  sleeve_size_pricing?: Record<string, Record<string, number>> | null;
  min_order_quantity?: number;
  gst_note?: string | null;
  is_featured?: boolean;
  is_active: boolean;
  category_name?: string;
  category_slug?: string;
  total_stock?: number;
  available_variant_count?: number;
  variants?: ProductVariant[];
}

export interface SiteSettings {
  company_name?: string;
  business_email: string | null;
  whatsapp_number: string | null;
  business_phone: string | null;
  business_address: string | null;
  gst_number?: string | null;
  logo_url?: string | null;
  gst_note?: string | null;
}

export interface CartItem {
  productId: number;
  slug: string;
  name: string;
  sku: string;
  imageUrl: string | null;
  variantId: number;
  size: string;
  colour: string;
  sleeveType?: string;
  fabricType?: string;
  unitPrice: number;
  quantity: number;
  minOrderQuantity: number;
  maxStock: number;
}

export interface EnquirySubmissionPayload {
  name: string;
  businessName?: string;
  phone: string;
  email?: string;
  city?: string;
  customerMessage?: string;
  enquiryType?: 'standard' | 'bulk';
  sessionId?: string;
  idempotencyKey: string;
  items: Array<{
    productId: number;
    variantId?: number;
    size?: string;
    colour?: string;
    sleeveType?: string;
    fabricType?: string;
    quantity: number;
  }>;
}

export interface EnquiryResult {
  enquiry: {
    id: number;
    referenceCode: string;
    status: string;
    subtotal: number;
    totalQuantity: number;
    createdAt: string;
  };
  whatsappUrl: string;
  emailNotification: {
    sent: boolean;
    status: string;
  };
}

export interface AdminUser {
  id: number;
  email: string;
  role: 'admin' | 'manager';
}
