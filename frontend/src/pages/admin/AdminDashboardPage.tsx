import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Boxes,
  ClipboardList,
  FolderTree,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Plus,
  Settings,
  Users,
  FileSpreadsheet,
  X,
} from 'lucide-react';
import { useAdminAuth } from '../../context/AdminAuthContext';
import {
  adminCreateCategory,
  adminCreateProduct,
  adminCreateProductImage,
  adminCreateVariant,
  adminDeactivateProduct,
  adminDeleteProductImage,
  adminDeleteVariant,
  adminFetchCategories,
  adminFetchCustomers,
  adminFetchDashboard,
  adminFetchEnquiries,
  adminFetchEnquiryDetail,
  adminFetchProductImages,
  adminFetchProducts,
  adminFetchQuotation,
  adminFetchSettings,
  adminFetchVariants,
  adminSendQuotationEmail,
  adminSendQuotationWhatsApp,
  adminUpdateCategory,
  adminUpdateEnquiryStatus,
  adminUpdateProduct,
  adminUpdateProductImage,
  adminUpdateSettings,
  adminUpdateVariant,
  getEnquiriesCsvUrl,
  getQuotationPdfUrl,
} from '../../api/adminClient';
import { QuotationModal } from '../../components/admin/QuotationModal';
import { HospitalBackground } from '../../components/HospitalBackground';
import type { Category, Product, ProductVariant, SiteSettings } from '../../types';

export type AdminTab = 'overview' | 'products' | 'images' | 'categories' | 'inventory' | 'enquiries' | 'customers' | 'reports' | 'settings';

export const AdminDashboardPage: React.FC = () => {
  const { admin, logout } = useAdminAuth();
  const [tab, setTab] = useState<AdminTab>('overview');
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [settings, setSettings] = useState<SiteSettings>({
    company_name: 'Hardik Enterprises',
    business_email: '',
    whatsapp_number: '',
    business_phone: '',
    business_address: '',
    gst_number: '',
    gst_note: '',
  });
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Product form
  const [editingProductId, setEditingProductId] = useState<number | null>(null);
  const [prodForm, setProdForm] = useState({
    category_id: 1,
    name: '',
    sku: '',
    short_description: '',
    description: '',
    price: 0,
    image_url: '',
    fabric_details: '',
    wash_care: '',
    min_order_quantity: 1,
    is_featured: false,
    is_active: true,
  });

  // Category form
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');

  // Variant & Image management
  const [selectedVariantProductId, setSelectedVariantProductId] = useState<number>(0);
  const [variants, setVariants] = useState<ProductVariant[]>([]);
  const [varForm, setVarForm] = useState({ size: 'M', colour: 'Teal', stock_quantity: 25, is_available: true });
  const [productImages, setProductImages] = useState<any[]>([]);
  const [imgForm, setImgForm] = useState({
    image_url: '',
    image_alt: '',
    colour: '',
    image_type: 'primary',
    is_primary: true,
    display_order: 0,
    image_source: '',
    usage_license: '',
  });

  // Enquiries, Customers & Reports
  const [dashboardStats, setDashboardStats] = useState<any>(null);
  const [enquiries, setEnquiries] = useState<any[]>([]);
  const [selectedEnquiry, setSelectedEnquiry] = useState<any>(null);
  const [quotationModalState, setQuotationModalState] = useState<{
    enquiry: any;
    existingQuotation?: any;
  } | null>(null);
  const [customers, setCustomers] = useState<any[]>([]);
  const [enqFilter, setEnqFilter] = useState({ status: '', q: '', from: '', to: '' });

  const loadCatalog = async () => {
    try {
      const [prods, cats, sett, dash, enqs, custs] = await Promise.all([
        adminFetchProducts(),
        adminFetchCategories(),
        adminFetchSettings(),
        adminFetchDashboard(),
        adminFetchEnquiries(enqFilter),
        adminFetchCustomers(),
      ]);
      setProducts(prods);
      setCategories(cats);
      setDashboardStats(dash);
      setEnquiries(enqs);
      setCustomers(custs);
      if (cats.length > 0 && prodForm.category_id === 1) {
        setProdForm((p) => ({ ...p, category_id: cats[0].id }));
      }
      if (prods.length > 0 && selectedVariantProductId === 0) {
        setSelectedVariantProductId(prods[0].id);
      }
      if (sett) setSettings(sett);
    } catch {
      setErrorMsg('Failed to load admin data.');
    }
  };

  useEffect(() => {
    loadCatalog();
  }, []);

  useEffect(() => {
    if (selectedVariantProductId > 0) {
      adminFetchVariants(selectedVariantProductId).then(setVariants).catch(() => setVariants([]));
      adminFetchProductImages(selectedVariantProductId).then(setProductImages).catch(() => setProductImages([]));
    }
  }, [selectedVariantProductId]);

  const notify = (msg: string) => {
    setErrorMsg(null);
    setStatusMsg(msg);
    setTimeout(() => setStatusMsg(null), 4000);
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingProductId) {
        await adminUpdateProduct(editingProductId, prodForm);
        notify('Product updated and published.');
      } else {
        await adminCreateProduct(prodForm);
        notify('New product created and published to shop.');
      }
      setEditingProductId(null);
      setProdForm({
        category_id: categories[0]?.id || 1,
        name: '',
        sku: '',
        short_description: '',
        description: '',
        price: 0,
        image_url: '',
        fabric_details: '',
        wash_care: '',
        min_order_quantity: 1,
        is_featured: false,
        is_active: true,
      });
      await loadCatalog();
    } catch (err: any) {
      setErrorMsg(err?.response?.data?.message || 'Failed to save product.');
    }
  };

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await adminCreateCategory({ name: catName, description: catDesc, is_active: true });
      setCatName('');
      setCatDesc('');
      notify('Category created.');
      await loadCatalog();
    } catch (err: any) {
      setErrorMsg(err?.response?.data?.message || 'Failed to create category.');
    }
  };

  const handleCreateVariant = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedVariantProductId) return;
    try {
      await adminCreateVariant(selectedVariantProductId, varForm);
      notify('Variant added.');
      const updated = await adminFetchVariants(selectedVariantProductId);
      setVariants(updated);
      await loadCatalog();
    } catch (err: any) {
      setErrorMsg(err?.response?.data?.message || 'Failed to add variant.');
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const updated = await adminUpdateSettings(settings);
      setSettings(updated);
      notify('Website settings saved.');
    } catch (err: any) {
      setErrorMsg(err?.response?.data?.message || 'Failed to save settings.');
    }
  };

  const navItems: Array<{ id: AdminTab; label: string; icon: React.ReactNode }> = [
    { id: 'overview', label: 'Overview', icon: <LayoutDashboard className="h-4 w-4" /> },
    { id: 'products', label: 'Products', icon: <Package className="h-4 w-4" /> },
    { id: 'images', label: 'Product Images', icon: <Package className="h-4 w-4" /> },
    { id: 'categories', label: 'Categories', icon: <FolderTree className="h-4 w-4" /> },
    { id: 'inventory', label: 'Variants & Stock', icon: <Boxes className="h-4 w-4" /> },
    { id: 'enquiries', label: 'Enquiries', icon: <ClipboardList className="h-4 w-4" /> },
    { id: 'customers', label: 'Customers', icon: <Users className="h-4 w-4" /> },
    { id: 'reports', label: 'Reports & CSV', icon: <FileSpreadsheet className="h-4 w-4" /> },
    { id: 'settings', label: 'Website Settings', icon: <Settings className="h-4 w-4" /> },
  ];

  return (
    <div className="relative min-h-screen bg-[#F8FAFA]/35">
      <HospitalBackground />
      <header className="sticky top-0 z-30 border-b border-[#E8EEEE] bg-white px-4 py-3 sm:px-6 sm:py-4">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <h1 className="truncate font-heading text-lg font-bold text-[#243B3B] sm:text-xl">
                Hardik Enterprises Admin
              </h1>
              <p className="truncate text-xs text-[#647878]">Signed in as {admin?.email} ({admin?.role})</p>
            </div>
            <button
              type="button"
              onClick={() => setMobileNavOpen((v) => !v)}
              aria-label="Toggle admin menu"
              className="shrink-0 rounded-xl border border-[#E8EEEE] p-2 text-[#243B3B] lg:hidden"
            >
              {mobileNavOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            <Link to="/" className="btn-secondary px-3 py-1.5 text-xs sm:px-3.5 sm:py-2">
              View Public Site
            </Link>
            <button onClick={logout} className="inline-flex items-center gap-1.5 rounded-xl border border-[#E8EEEE] px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 sm:px-3.5 sm:py-2">
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          </div>
        </div>
      </header>

      <div className="relative z-10 mx-auto grid max-w-7xl gap-6 px-3 py-5 sm:px-6 sm:py-8 lg:grid-cols-12 lg:px-8">
        <aside className={`${mobileNavOpen ? 'block' : 'hidden'} lg:col-span-3 lg:block`}>
          <nav className="medical-card space-y-1 p-3">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setTab(item.id);
                  setMobileNavOpen(false);
                }}
                className={`flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-left text-sm font-medium transition-colors ${
                  tab === item.id
                    ? 'bg-[#30B0C0] text-white'
                    : 'text-[#243B3B] hover:bg-[#E0F0F0]/60'
                }`}
              >
                {item.icon}
                {item.label}
              </button>
            ))}
          </nav>
        </aside>

        <main className="min-w-0 space-y-6 lg:col-span-9">
          {statusMsg && (
            <div className="rounded-xl border border-[#30B0C0]/40 bg-[#E0F0F0] px-4 py-3 text-sm font-medium text-[#208080]">
              {statusMsg}
            </div>
          )}
          {errorMsg && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {errorMsg}
            </div>
          )}

          {tab === 'overview' && (
            <div className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="medical-card p-5">
                  <p className="text-xs font-semibold uppercase text-[#647878]">Total Products</p>
                  <p className="mt-2 font-heading text-3xl font-bold text-[#243B3B]">
                    {dashboardStats?.summary?.total_products ?? products.length}
                  </p>
                  <p className="mt-1 text-xs text-[#208080]">
                    {dashboardStats?.summary?.active_products ?? products.filter((p) => p.is_active).length} active
                  </p>
                </div>
                <div className="medical-card p-5">
                  <p className="text-xs font-semibold uppercase text-[#647878]">Total Categories</p>
                  <p className="mt-2 font-heading text-3xl font-bold text-[#243B3B]">
                    {dashboardStats?.summary?.total_categories ?? categories.length}
                  </p>
                </div>
                <div className="medical-card p-5">
                  <p className="text-xs font-semibold uppercase text-[#647878]">Total Enquiries</p>
                  <p className="mt-2 font-heading text-3xl font-bold text-[#208080]">
                    {dashboardStats?.summary?.total_enquiries ?? 0}
                  </p>
                </div>
                <div className="medical-card p-5">
                  <p className="text-xs font-semibold uppercase text-[#647878]">New Enquiries</p>
                  <p className="mt-2 font-heading text-3xl font-bold text-[#208080]">
                    {dashboardStats?.summary?.new_enquiries ?? 0}
                  </p>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-4">
                <div className="medical-card p-5">
                  <p className="text-xs font-semibold uppercase text-[#647878]">Contacted</p>
                  <p className="mt-1 font-heading text-2xl font-bold text-[#243B3B]">
                    {dashboardStats?.summary?.contacted_enquiries ?? 0}
                  </p>
                </div>
                <div className="medical-card p-5">
                  <p className="text-xs font-semibold uppercase text-[#647878]">Quotation Sent</p>
                  <p className="mt-1 font-heading text-2xl font-bold text-[#243B3B]">
                    {dashboardStats?.summary?.quotation_sent_enquiries ?? 0}
                  </p>
                </div>
                <div className="medical-card p-5">
                  <p className="text-xs font-semibold uppercase text-[#647878]">Confirmed</p>
                  <p className="mt-1 font-heading text-2xl font-bold text-[#243B3B]">
                    {dashboardStats?.summary?.confirmed_enquiries ?? 0}
                  </p>
                </div>
                <div className="medical-card p-5">
                  <p className="text-xs font-semibold uppercase text-[#647878]">Effective Quoted Value</p>
                  <p className="mt-1 font-heading text-2xl font-bold text-[#208080]">
                    ₹{Number(dashboardStats?.summary?.total_quoted_value ?? 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#647878]">Excludes cancelled enquiries</p>
                </div>
              </div>

              {dashboardStats?.recentEnquiries?.length > 0 && (
                <div className="medical-card p-5">
                  <h2 className="mb-3 font-heading text-base font-semibold text-[#243B3B]">Recent Enquiries</h2>
                  <div className="divide-y divide-[#E8EEEE] text-sm">
                    {dashboardStats.recentEnquiries.map((e: any) => (
                      <div key={e.id} className="flex items-center justify-between py-2.5">
                        <div>
                          <span className="font-mono font-semibold text-[#208080]">{e.reference_code}</span>
                          <span className="ml-3 text-[#243B3B]">{e.customer_name}</span>
                          <span className="ml-2 rounded-full bg-[#F8FAFA] px-2 py-0.5 text-[11px] text-[#647878]">{e.status}</span>
                        </div>
                        <span className="font-semibold text-[#243B3B]">
                          ₹{Number(e.effective_quoted_value ?? 0).toFixed(2)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {tab === 'products' && (
            <div className="space-y-6">
              <form onSubmit={handleSaveProduct} className="medical-card space-y-4 p-6">
                <h2 className="font-heading text-lg font-semibold text-[#243B3B]">
                  {editingProductId ? 'Edit Product' : 'Add New Product'}
                </h2>
                <div className="grid gap-4 sm:grid-cols-3">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#243B3B]">Category</label>
                    <select
                      value={prodForm.category_id}
                      onChange={(e) => setProdForm({ ...prodForm, category_id: Number(e.target.value) })}
                      className="medical-input"
                    >
                      {categories.map((c) => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#243B3B]">Product Name *</label>
                    <input
                      type="text"
                      required
                      value={prodForm.name}
                      onChange={(e) => setProdForm({ ...prodForm, name: e.target.value })}
                      className="medical-input"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#243B3B]">SKU *</label>
                    <input
                      type="text"
                      required
                      value={prodForm.sku}
                      onChange={(e) => setProdForm({ ...prodForm, sku: e.target.value })}
                      className="medical-input"
                    />
                  </div>
                </div>
                <div className="grid gap-4 sm:grid-cols-3">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#243B3B]">Price (INR) *</label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      required
                      value={prodForm.price}
                      onChange={(e) => setProdForm({ ...prodForm, price: Number(e.target.value) })}
                      className="medical-input"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#243B3B]">Min Order Qty</label>
                    <input
                      type="number"
                      min="1"
                      value={prodForm.min_order_quantity}
                      onChange={(e) => setProdForm({ ...prodForm, min_order_quantity: Number(e.target.value) || 1 })}
                      className="medical-input"
                    />
                  </div>
                  <div className="flex items-end gap-4 pb-2">
                    <label className="flex items-center gap-2 text-xs font-medium text-[#243B3B]">
                      <input
                        type="checkbox"
                        checked={prodForm.is_featured}
                        onChange={(e) => setProdForm({ ...prodForm, is_featured: e.target.checked })}
                      />
                      Featured
                    </label>
                    <label className="flex items-center gap-2 text-xs font-medium text-[#243B3B]">
                      <input
                        type="checkbox"
                        checked={prodForm.is_active}
                        onChange={(e) => setProdForm({ ...prodForm, is_active: e.target.checked })}
                      />
                      Active
                    </label>
                  </div>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <input
                    type="text"
                    placeholder="Short description"
                    value={prodForm.short_description}
                    onChange={(e) => setProdForm({ ...prodForm, short_description: e.target.value })}
                    className="medical-input"
                  />
                  <input
                    type="url"
                    placeholder="Image URL (e.g. https://res.cloudinary.com/...)"
                    value={prodForm.image_url}
                    onChange={(e) => setProdForm({ ...prodForm, image_url: e.target.value })}
                    className="medical-input"
                  />
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <input
                    type="text"
                    placeholder="Fabric details (e.g. 65/35 Poly-Cotton)"
                    value={prodForm.fabric_details}
                    onChange={(e) => setProdForm({ ...prodForm, fabric_details: e.target.value })}
                    className="medical-input"
                  />
                  <input
                    type="text"
                    placeholder="Wash care instructions"
                    value={prodForm.wash_care}
                    onChange={(e) => setProdForm({ ...prodForm, wash_care: e.target.value })}
                    className="medical-input"
                  />
                </div>
                <textarea
                  rows={2}
                  placeholder="Full product description"
                  value={prodForm.description}
                  onChange={(e) => setProdForm({ ...prodForm, description: e.target.value })}
                  className="medical-input"
                />
                <div className="flex gap-3">
                  <button type="submit" className="btn-primary gap-1.5">
                    <Plus className="h-4 w-4" />
                    {editingProductId ? 'Update Product' : 'Create Product'}
                  </button>
                  {editingProductId && (
                    <button
                      type="button"
                      onClick={() => setEditingProductId(null)}
                      className="btn-secondary"
                    >
                      Cancel Edit
                    </button>
                  )}
                </div>
              </form>

              <div className="medical-card overflow-x-auto p-5">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#E8EEEE] text-[#647878]">
                      <th className="py-2.5 pr-4">SKU</th>
                      <th className="py-2.5 pr-4">Product</th>
                      <th className="py-2.5 pr-4">Category</th>
                      <th className="py-2.5 pr-4">Price</th>
                      <th className="py-2.5 pr-4">Stock</th>
                      <th className="py-2.5 pr-4">Status</th>
                      <th className="py-2.5">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E8EEEE]">
                    {products.map((p) => (
                      <tr key={p.id}>
                        <td className="py-3 pr-4 font-mono">{p.sku}</td>
                        <td className="py-3 pr-4 font-semibold text-[#243B3B]">{p.name}</td>
                        <td className="py-3 pr-4">{p.category_name}</td>
                        <td className="py-3 pr-4">₹{Number(p.price).toFixed(2)}</td>
                        <td className="py-3 pr-4">{p.total_stock ?? 0}</td>
                        <td className="py-3 pr-4">
                          <span className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${p.is_active ? 'bg-[#E0F0F0] text-[#208080]' : 'bg-gray-100 text-gray-500'}`}>
                            {p.is_active ? 'Active' : 'Inactive'}
                          </span>
                        </td>
                        <td className="flex gap-2 py-3">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingProductId(p.id);
                              setProdForm({
                                category_id: p.category_id,
                                name: p.name,
                                sku: p.sku,
                                short_description: p.short_description || '',
                                description: p.description || '',
                                price: Number(p.price),
                                image_url: p.image_url || '',
                                fabric_details: p.fabric_details || '',
                                wash_care: p.wash_care || '',
                                min_order_quantity: p.min_order_quantity || 1,
                                is_featured: Boolean(p.is_featured),
                                is_active: p.is_active,
                              });
                            }}
                            className="font-semibold text-[#208080] hover:underline"
                          >
                            Edit
                          </button>
                          {p.is_active && (
                            <button
                              type="button"
                              onClick={async () => {
                                await adminDeactivateProduct(p.id);
                                notify('Product deactivated.');
                                loadCatalog();
                              }}
                              className="font-semibold text-red-600 hover:underline"
                            >
                              Deactivate
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'images' && (
            <div className="space-y-6">
              <div className="medical-card p-6">
                <h2 className="mb-3 font-heading text-lg font-semibold text-[#243B3B]">
                  Product Image &amp; Colour Gallery Management
                </h2>
                <label className="mb-2 block text-xs font-semibold uppercase text-[#243B3B]">
                  Select Product
                </label>
                <select
                  value={selectedVariantProductId}
                  onChange={(e) => setSelectedVariantProductId(Number(e.target.value))}
                  className="medical-input mb-5"
                >
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.sku})
                    </option>
                  ))}
                </select>

                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (!selectedVariantProductId) return;
                    try {
                      await adminCreateProductImage(selectedVariantProductId, imgForm);
                      setImgForm({
                        image_url: '',
                        image_alt: '',
                        colour: '',
                        image_type: 'primary',
                        is_primary: false,
                        display_order: 0,
                        image_source: '',
                        usage_license: '',
                      });
                      setProductImages(await adminFetchProductImages(selectedVariantProductId));
                      notify('Product image added.');
                    } catch (err: any) {
                      setErrorMsg(err?.response?.data?.message || 'Failed to add image.');
                    }
                  }}
                  className="grid gap-3 sm:grid-cols-3"
                >
                  <input
                    type="text"
                    required
                    placeholder="Image URL (e.g. /images/products/...webp)"
                    value={imgForm.image_url}
                    onChange={(e) => setImgForm({ ...imgForm, image_url: e.target.value })}
                    className="medical-input"
                  />
                  <input
                    type="text"
                    required
                    placeholder="Descriptive SEO Alt Text"
                    value={imgForm.image_alt}
                    onChange={(e) => setImgForm({ ...imgForm, image_alt: e.target.value })}
                    className="medical-input"
                  />
                  <input
                    type="text"
                    placeholder="Colour (e.g. White, Green, Blue)"
                    value={imgForm.colour}
                    onChange={(e) => setImgForm({ ...imgForm, colour: e.target.value })}
                    className="medical-input"
                  />
                  <input
                    type="text"
                    placeholder="Source (e.g. Wikimedia Commons)"
                    value={imgForm.image_source}
                    onChange={(e) => setImgForm({ ...imgForm, image_source: e.target.value })}
                    className="medical-input"
                  />
                  <input
                    type="text"
                    placeholder="License (e.g. CC BY-SA 3.0)"
                    value={imgForm.usage_license}
                    onChange={(e) => setImgForm({ ...imgForm, usage_license: e.target.value })}
                    className="medical-input"
                  />
                  <div className="flex items-center justify-between gap-2">
                    <label className="flex items-center gap-1.5 text-xs font-medium text-[#243B3B]">
                      <input
                        type="checkbox"
                        checked={imgForm.is_primary}
                        onChange={(e) => setImgForm({ ...imgForm, is_primary: e.target.checked })}
                      />
                      Primary
                    </label>
                    <button type="submit" className="btn-primary px-4 py-2 text-xs">
                      Add Image
                    </button>
                  </div>
                </form>
              </div>

              <div className="medical-card divide-y divide-[#E8EEEE] p-5">
                {productImages.length === 0 ? (
                  <p className="text-xs text-[#647878]">No images mapped to this product yet.</p>
                ) : (
                  productImages.map((im) => (
                    <div key={im.image_id} className="flex flex-wrap items-center justify-between gap-4 py-3 text-xs">
                      <div className="flex items-center gap-3">
                        <img src={im.image_url} alt={im.image_alt} className="h-14 w-16 rounded-lg border border-[#E8EEEE] object-cover" />
                        <div>
                          <p className="font-semibold text-[#243B3B]">{im.image_alt}</p>
                          <p className="text-[11px] text-[#647878]">
                            Colour: <strong>{im.colour || 'Any'}</strong> | Order: {im.display_order} | Source: {im.image_source || '—'} ({im.usage_license || '—'})
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {im.is_primary ? (
                          <span className="rounded-full bg-[#E0F0F0] px-2.5 py-1 text-[11px] font-semibold text-[#208080]">
                            Primary
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={async () => {
                              await adminUpdateProductImage(im.image_id, { is_primary: true });
                              setProductImages(await adminFetchProductImages(selectedVariantProductId));
                              notify('Primary image updated.');
                            }}
                            className="btn-secondary px-3 py-1 text-xs"
                          >
                            Set Primary
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={async () => {
                            await adminDeleteProductImage(im.image_id);
                            setProductImages(await adminFetchProductImages(selectedVariantProductId));
                            notify('Image deleted.');
                          }}
                          className="rounded-xl border border-red-200 px-3 py-1 text-xs text-red-600 hover:bg-red-50"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {tab === 'categories' && (
            <div className="space-y-6">
              <form onSubmit={handleCreateCategory} className="medical-card grid gap-4 p-6 sm:grid-cols-3">
                <input
                  type="text"
                  required
                  placeholder="Category Name"
                  value={catName}
                  onChange={(e) => setCatName(e.target.value)}
                  className="medical-input"
                />
                <input
                  type="text"
                  placeholder="Description"
                  value={catDesc}
                  onChange={(e) => setCatDesc(e.target.value)}
                  className="medical-input"
                />
                <button type="submit" className="btn-primary">Add Category</button>
              </form>

              <div className="medical-card divide-y divide-[#E8EEEE] p-5">
                {categories.map((c) => (
                  <div key={c.id} className="flex items-center justify-between py-3 text-sm">
                    <div>
                      <p className="font-semibold text-[#243B3B]">{c.name}</p>
                      <p className="text-xs text-[#647878]">{c.description}</p>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        await adminUpdateCategory(c.id, { ...c, is_active: !c.is_active });
                        notify('Category updated.');
                        loadCatalog();
                      }}
                      className="btn-secondary px-3 py-1.5 text-xs"
                    >
                      {c.is_active ? 'Active (Click to Hide)' : 'Hidden (Click to Show)'}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'inventory' && (
            <div className="space-y-6">
              <div className="medical-card p-6">
                <label className="mb-2 block text-xs font-semibold uppercase text-[#243B3B]">
                  Select Product to Manage Variants &amp; Stock
                </label>
                <select
                  value={selectedVariantProductId}
                  onChange={(e) => setSelectedVariantProductId(Number(e.target.value))}
                  className="medical-input mb-5"
                >
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.sku})
                    </option>
                  ))}
                </select>

                <form onSubmit={handleCreateVariant} className="grid gap-3 sm:grid-cols-4">
                  <input
                    type="text"
                    required
                    placeholder="Size (e.g. L)"
                    value={varForm.size}
                    onChange={(e) => setVarForm({ ...varForm, size: e.target.value })}
                    className="medical-input"
                  />
                  <input
                    type="text"
                    required
                    placeholder="Colour (e.g. Teal)"
                    value={varForm.colour}
                    onChange={(e) => setVarForm({ ...varForm, colour: e.target.value })}
                    className="medical-input"
                  />
                  <input
                    type="number"
                    min="0"
                    required
                    value={varForm.stock_quantity}
                    onChange={(e) => setVarForm({ ...varForm, stock_quantity: Number(e.target.value) })}
                    className="medical-input"
                  />
                  <button type="submit" className="btn-primary">Add Variant</button>
                </form>
              </div>

              <div className="medical-card divide-y divide-[#E8EEEE] p-5">
                {variants.map((v) => (
                  <div key={v.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
                    <div>
                      <span className="font-semibold text-[#243B3B]">{v.size} / {v.colour}</span>
                      <span className="ml-3 text-xs text-[#647878]">Stock: {v.stock_quantity}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={async () => {
                          await adminUpdateVariant(v.id, {
                            size: v.size,
                            colour: v.colour,
                            stock_quantity: v.stock_quantity,
                            is_available: !v.is_available,
                          });
                          setVariants(await adminFetchVariants(selectedVariantProductId));
                          notify('Variant availability updated.');
                        }}
                        className="btn-secondary px-3 py-1 text-xs"
                      >
                        {v.is_available ? 'Available' : 'Unavailable'}
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await adminUpdateVariant(v.id, {
                            size: v.size,
                            colour: v.colour,
                            stock_quantity: v.stock_quantity + 10,
                            is_available: true,
                          });
                          setVariants(await adminFetchVariants(selectedVariantProductId));
                          notify('Stock +10 updated.');
                        }}
                        className="btn-secondary px-3 py-1 text-xs"
                      >
                        +10 Stock
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await adminDeleteVariant(v.id);
                          setVariants(await adminFetchVariants(selectedVariantProductId));
                          notify('Variant removed.');
                        }}
                        className="rounded-xl border border-red-200 px-3 py-1 text-xs text-red-600 hover:bg-red-50"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'enquiries' && (
            <div className="space-y-6">
              <div className="medical-card flex flex-wrap gap-3 p-4">
                <input
                  type="search"
                  placeholder="Search ref, customer, phone..."
                  value={enqFilter.q}
                  onChange={(e) => setEnqFilter({ ...enqFilter, q: e.target.value })}
                  className="medical-input max-w-xs"
                />
                <select
                  value={enqFilter.status}
                  onChange={(e) => setEnqFilter({ ...enqFilter, status: e.target.value })}
                  className="medical-input max-w-[200px]"
                >
                  <option value="">All Statuses</option>
                  <option value="cart_added">Cart Added</option>
                  <option value="new">New</option>
                  <option value="contacted">Contacted</option>
                  <option value="quotation_created">Quotation Created</option>
                  <option value="quotation_sent">Quotation Sent</option>
                  <option value="negotiation">Negotiation</option>
                  <option value="accepted">Accepted</option>
                  <option value="confirmed">Confirmed</option>
                  <option value="completed">Completed</option>
                  <option value="rejected">Rejected</option>
                  <option value="cancelled">Cancelled</option>
                </select>
                <button
                  type="button"
                  onClick={async () => setEnquiries(await adminFetchEnquiries(enqFilter))}
                  className="btn-primary px-4 py-2 text-xs"
                >
                  Apply Filter
                </button>
              </div>

              <div className="medical-card overflow-x-auto p-5">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#E8EEEE] text-[#647878]">
                      <th className="py-2.5 pr-4">Reference</th>
                      <th className="py-2.5 pr-4">Customer</th>
                      <th className="py-2.5 pr-4">Phone</th>
                      <th className="py-2.5 pr-4">Qty</th>
                      <th className="py-2.5 pr-4">Effective Value</th>
                      <th className="py-2.5 pr-4">Status</th>
                      <th className="py-2.5">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E8EEEE]">
                    {enquiries.map((e) => (
                      <tr key={e.id}>
                        <td className="py-3 pr-4 font-mono font-semibold text-[#208080]">
                          {e.reference_code}
                          {e.quotation_number && (
                            <span className="block text-[10px] text-[#647878]">{e.quotation_number}</span>
                          )}
                        </td>
                        <td className="py-3 pr-4">
                          <p className="font-semibold text-[#243B3B]">{e.customer_name}</p>
                          {e.business_name && <p className="text-[11px] text-[#647878]">{e.business_name}</p>}
                        </td>
                        <td className="py-3 pr-4">{e.phone}</td>
                        <td className="py-3 pr-4">{e.total_quantity}</td>
                        <td className="py-3 pr-4 font-semibold">
                          ₹{Number(e.effective_quoted_value ?? 0).toFixed(2)}
                          {e.status === 'cancelled' && (
                            <span className="block text-[10px] text-red-500">Cancelled (₹0)</span>
                          )}
                        </td>
                        <td className="py-3 pr-4">
                          <select
                            value={e.status}
                            onChange={async (ev) => {
                              await adminUpdateEnquiryStatus(e.id, ev.target.value);
                              notify(`Status updated for ${e.reference_code}`);
                              await loadCatalog();
                              if (selectedEnquiry?.id === e.id) {
                                setSelectedEnquiry(await adminFetchEnquiryDetail(e.id));
                              }
                            }}
                            className="rounded-lg border border-[#E8EEEE] bg-white px-2 py-1 text-xs"
                          >
                            <option value="cart_added">Cart Added</option>
                            <option value="new">New</option>
                            <option value="contacted">Contacted</option>
                            <option value="quotation_created">Quotation Created</option>
                            <option value="quotation_sent">Quotation Sent</option>
                            <option value="negotiation">Negotiation</option>
                            <option value="accepted">Accepted</option>
                            <option value="confirmed">Confirmed</option>
                            <option value="completed">Completed</option>
                            <option value="rejected">Rejected</option>
                            <option value="cancelled">Cancelled</option>
                          </select>
                        </td>
                        <td className="py-3">
                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              onClick={async () => setSelectedEnquiry(await adminFetchEnquiryDetail(e.id))}
                              className="font-semibold text-[#208080] hover:underline"
                            >
                              View
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                const detail = await adminFetchEnquiryDetail(e.id);
                                setQuotationModalState({ enquiry: detail });
                              }}
                              className="font-semibold text-[#30B0C0] hover:underline"
                            >
                              Reply / Quote
                            </button>
                            {e.latest_quotation_id && (
                              <a
                                href={getQuotationPdfUrl(e.latest_quotation_id)}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="font-semibold text-[#243B3B] hover:underline"
                              >
                                PDF
                              </a>
                            )}
                            {e.status !== 'cancelled' && (
                              <button
                                type="button"
                                onClick={async () => {
                                  await adminUpdateEnquiryStatus(e.id, 'cancelled');
                                  notify(`Enquiry ${e.reference_code} cancelled.`);
                                  await loadCatalog();
                                }}
                                className="font-semibold text-red-600 hover:underline"
                              >
                                Cancel
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {selectedEnquiry && (
                <div className="medical-card space-y-5 p-6">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E8EEEE] pb-3">
                    <div>
                      <h3 className="font-heading text-lg font-bold text-[#243B3B]">
                        Enquiry {selectedEnquiry.reference_code}
                      </h3>
                      <p className="text-xs text-[#647878]">
                        Submitted: {new Date(selectedEnquiry.created_at).toLocaleString('en-IN')} | Status: <strong>{selectedEnquiry.status}</strong>
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setQuotationModalState({ enquiry: selectedEnquiry })}
                        className="btn-primary px-3.5 py-2 text-xs"
                      >
                        Reply / Create Quotation
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectedEnquiry(null)}
                        className="btn-secondary px-3 py-2 text-xs"
                      >
                        Close
                      </button>
                    </div>
                  </div>

                  <div className="grid gap-3 rounded-xl bg-[#F8FAFA] p-4 text-xs sm:grid-cols-3">
                    <div><span className="font-semibold text-[#243B3B]">Customer:</span> {selectedEnquiry.customer_name}</div>
                    <div><span className="font-semibold text-[#243B3B]">WhatsApp / Phone:</span> {selectedEnquiry.phone}</div>
                    <div><span className="font-semibold text-[#243B3B]">Email:</span> {selectedEnquiry.email || '—'}</div>
                    <div><span className="font-semibold text-[#243B3B]">Organisation:</span> {selectedEnquiry.business_name || '—'}</div>
                    <div><span className="font-semibold text-[#243B3B]">City:</span> {selectedEnquiry.city || '—'}</div>
                    <div><span className="font-semibold text-[#243B3B]">Effective Value:</span> ₹{Number(selectedEnquiry.effective_quoted_value ?? 0).toFixed(2)}</div>
                  </div>

                  {selectedEnquiry.customer_message && (
                    <p className="rounded-xl border border-[#E8EEEE] bg-white p-3 text-xs text-[#243B3B]">
                      <strong>Customer Notes / Customisation:</strong> {selectedEnquiry.customer_message}
                    </p>
                  )}

                  <div>
                    <h4 className="mb-2 font-heading text-sm font-semibold text-[#243B3B]">Requested Products</h4>
                    <div className="divide-y divide-[#E8EEEE] text-xs">
                      {selectedEnquiry.items?.map((item: any) => (
                        <div key={item.id} className="flex justify-between py-2">
                          <span>
                            {item.product_name_snapshot} ({item.sku_snapshot || 'N/A'} | {item.variant_snapshot}) &times; {item.quantity}
                          </span>
                          <span className="font-semibold">₹{Number(item.line_total).toFixed(2)}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Quotation History */}
                  <div>
                    <h4 className="mb-2 font-heading text-sm font-semibold text-[#243B3B]">Quotation History</h4>
                    {selectedEnquiry.quotations?.length > 0 ? (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                          <thead>
                            <tr className="border-b border-[#E8EEEE] text-[#647878]">
                              <th className="py-2 pr-3">Quote #</th>
                              <th className="py-2 pr-3">Amount</th>
                              <th className="py-2 pr-3">WhatsApp</th>
                              <th className="py-2 pr-3">Email</th>
                              <th className="py-2">Actions</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#E8EEEE]">
                            {selectedEnquiry.quotations.map((q: any) => (
                              <tr key={q.id}>
                                <td className="py-2 pr-3 font-mono font-semibold text-[#208080]">
                                  {q.quotation_number} <span className="text-[10px] text-[#647878]">({q.status})</span>
                                </td>
                                <td className="py-2 pr-3 font-semibold">₹{Number(q.grand_total).toFixed(2)}</td>
                                <td className="py-2 pr-3">{q.whatsapp_status}</td>
                                <td className="py-2 pr-3">{q.email_status}</td>
                                <td className="flex flex-wrap gap-2 py-2">
                                  <a href={getQuotationPdfUrl(q.id)} target="_blank" rel="noopener noreferrer" className="font-semibold text-[#208080] hover:underline">
                                    PDF
                                  </a>
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      const full = await adminFetchQuotation(q.id);
                                      setQuotationModalState({
                                        enquiry: selectedEnquiry,
                                        existingQuotation: { ...full.quotation, items: full.items },
                                      });
                                    }}
                                    className="font-semibold text-[#30B0C0] hover:underline"
                                  >
                                    View / Revise
                                  </button>
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      try {
                                        const r = await adminSendQuotationWhatsApp(q.id);
                                        notify(r.message);
                                        setSelectedEnquiry(await adminFetchEnquiryDetail(selectedEnquiry.id));
                                      } catch (err: any) {
                                        setErrorMsg(err?.response?.data?.message || 'WhatsApp send failed.');
                                      }
                                    }}
                                    className="font-semibold text-[#243B3B] hover:underline"
                                  >
                                    Resend WA
                                  </button>
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      try {
                                        const r = await adminSendQuotationEmail(q.id);
                                        notify(r.message);
                                        setSelectedEnquiry(await adminFetchEnquiryDetail(selectedEnquiry.id));
                                      } catch (err: any) {
                                        setErrorMsg(err?.response?.data?.message || 'Email send failed.');
                                      }
                                    }}
                                    className="font-semibold text-[#243B3B] hover:underline"
                                  >
                                    Resend Email
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      <p className="text-xs text-[#647878]">No quotations generated for this enquiry yet.</p>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {tab === 'customers' && (
            <div className="medical-card overflow-x-auto p-5">
              <h2 className="mb-4 font-heading text-lg font-semibold text-[#243B3B]">Customer Directory</h2>
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E8EEEE] text-[#647878]">
                    <th className="py-2.5 pr-4">Name</th>
                    <th className="py-2.5 pr-4">Hospital / Business</th>
                    <th className="py-2.5 pr-4">Phone</th>
                    <th className="py-2.5 pr-4">Email</th>
                    <th className="py-2.5 pr-4">City</th>
                    <th className="py-2.5 pr-4">Enquiries</th>
                    <th className="py-2.5">Total Quoted</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E8EEEE]">
                  {customers.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-sm text-[#647878]">
                        No customer records yet. Customers appear automatically when visitors submit an enquiry, contact form, or checkout.
                      </td>
                    </tr>
                  ) : (
                    customers.map((c) => (
                      <tr key={c.id}>
                        <td className="py-3 pr-4 font-semibold text-[#243B3B]">{c.name}</td>
                        <td className="py-3 pr-4">{c.business_name || '—'}</td>
                        <td className="py-3 pr-4">{c.phone}</td>
                        <td className="py-3 pr-4">{c.email || '—'}</td>
                        <td className="py-3 pr-4">{c.city || '—'}</td>
                        <td className="py-3 pr-4">{c.enquiry_count}</td>
                        <td className="py-3 font-semibold">₹{Number(c.total_quoted_value).toFixed(2)}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}

          {tab === 'reports' && (
            <div className="medical-card space-y-4 p-6">
              <h2 className="font-heading text-lg font-semibold text-[#243B3B]">Enquiry Reports &amp; CSV Export</h2>
              <p className="text-sm text-[#647878]">
                Filter enquiries by status or date range and download an Excel-compatible CSV report.
              </p>
              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#243B3B]">Status</label>
                  <select
                    value={enqFilter.status}
                    onChange={(e) => setEnqFilter({ ...enqFilter, status: e.target.value })}
                    className="medical-input"
                  >
                    <option value="">All Statuses</option>
                    <option value="new">New</option>
                    <option value="contacted">Contacted</option>
                    <option value="quotation_created">Quotation Created</option>
                    <option value="quotation_sent">Quotation Sent</option>
                    <option value="negotiation">Negotiation</option>
                    <option value="accepted">Accepted</option>
                    <option value="confirmed">Confirmed</option>
                    <option value="completed">Completed</option>
                    <option value="rejected">Rejected</option>
                    <option value="cancelled">Cancelled</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#243B3B]">From Date</label>
                  <input
                    type="date"
                    value={enqFilter.from}
                    onChange={(e) => setEnqFilter({ ...enqFilter, from: e.target.value })}
                    className="medical-input"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#243B3B]">To Date</label>
                  <input
                    type="date"
                    value={enqFilter.to}
                    onChange={(e) => setEnqFilter({ ...enqFilter, to: e.target.value })}
                    className="medical-input"
                  />
                </div>
              </div>
              <div className="grid gap-4 rounded-xl border border-[#E8EEEE] bg-[#F8FAFA] p-4 sm:grid-cols-3">
                <div>
                  <p className="text-xs text-[#647878]">Matching Enquiries</p>
                  <p className="font-heading text-xl font-bold text-[#243B3B]">{enquiries.length}</p>
                </div>
                <div>
                  <p className="text-xs text-[#647878]">Total Requested Pieces</p>
                  <p className="font-heading text-xl font-bold text-[#243B3B]">
                    {enquiries.reduce((s, e) => s + Number(e.total_quantity || 0), 0)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#647878]">Effective Quoted Value (Excl. Cancelled)</p>
                  <p className="font-heading text-xl font-bold text-[#208080]">
                    ₹{enquiries.reduce((s, e) => s + Number(e.effective_quoted_value ?? 0), 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={async () => setEnquiries(await adminFetchEnquiries(enqFilter))}
                  className="btn-secondary"
                >
                  Refresh Summary
                </button>
                <a
                  href={getEnquiriesCsvUrl({ status: enqFilter.status, from: enqFilter.from, to: enqFilter.to })}
                  className="btn-primary inline-flex gap-2"
                >
                  <FileSpreadsheet className="h-4 w-4" />
                  Download Excel-Compatible CSV
                </a>
              </div>
            </div>
          )}

          {tab === 'settings' && (
            <form onSubmit={handleSaveSettings} className="medical-card space-y-4 p-6">
              <h2 className="font-heading text-lg font-semibold text-[#243B3B]">Website &amp; Business Settings</h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#243B3B]">Company Name</label>
                  <input
                    type="text"
                    value={settings.company_name || ''}
                    onChange={(e) => setSettings({ ...settings, company_name: e.target.value })}
                    className="medical-input"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#243B3B]">Business Email</label>
                  <input
                    type="email"
                    value={settings.business_email || ''}
                    onChange={(e) => setSettings({ ...settings, business_email: e.target.value })}
                    className="medical-input"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#243B3B]">WhatsApp Number (with country code)</label>
                  <input
                    type="text"
                    value={settings.whatsapp_number || ''}
                    onChange={(e) => setSettings({ ...settings, whatsapp_number: e.target.value })}
                    className="medical-input"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#243B3B]">Business Phone</label>
                  <input
                    type="text"
                    value={settings.business_phone || ''}
                    onChange={(e) => setSettings({ ...settings, business_phone: e.target.value })}
                    className="medical-input"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#243B3B]">Business Address</label>
                <textarea
                  rows={2}
                  value={settings.business_address || ''}
                  onChange={(e) => setSettings({ ...settings, business_address: e.target.value })}
                  className="medical-input"
                />
              </div>
              <button type="submit" className="btn-primary">Save Settings</button>
            </form>
          )}
        </main>
      </div>

      {quotationModalState && (
        <QuotationModal
          enquiry={quotationModalState.enquiry}
          products={products}
          existingQuotation={quotationModalState.existingQuotation}
          onClose={() => setQuotationModalState(null)}
          onSaved={async () => {
            await loadCatalog();
            if (selectedEnquiry?.id === quotationModalState.enquiry.id) {
              setSelectedEnquiry(await adminFetchEnquiryDetail(selectedEnquiry.id));
            }
          }}
        />
      )}
    </div>
  );
};
