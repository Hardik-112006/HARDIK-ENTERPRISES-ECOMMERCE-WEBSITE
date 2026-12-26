import React from 'react';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { Link, MemoryRouter, Route, Routes } from 'react-router-dom';
import { CartProvider, useCart } from '../context/CartContext';
import { AdminAuthProvider } from '../context/AdminAuthContext';
import { LanguageProvider } from '../context/LanguageContext';
import { ProtectedAdminRoute } from '../components/ProtectedAdminRoute';
import { Button } from '../components/Button';
import { CategoryCard } from '../components/CategoryCard';
import { ErrorMessage } from '../components/ErrorMessage';
import { Input } from '../components/Input';
import { ProductGridSkeleton } from '../components/LoadingSkeleton';
import { Navbar } from '../components/Navbar';
import { ProductCard } from '../components/ProductCard';
import { ProductFilters } from '../components/ProductFilters';
import { ScrollToTop } from '../components/ScrollToTop';
import { WhatsAppFloatingButton } from '../components/WhatsAppFloatingButton';
import { CartPage } from '../pages/CartPage';
import { BulkOrdersPage, validateBulkQuantity } from '../pages/BulkOrdersPage';
import { CheckoutPage } from '../pages/CheckoutPage';
import { HomePage } from '../pages/HomePage';
import { ProductDetailsPage } from '../pages/ProductDetailsPage';
import { ShopPage } from '../pages/ShopPage';
import { AdminLoginPage } from '../pages/admin/AdminLoginPage';
import * as api from '../api/client';
import * as adminApi from '../api/adminClient';

const AllProviders: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <LanguageProvider>
    <CartProvider>{children}</CartProvider>
  </LanguageProvider>
);

const CartTester: React.FC = () => {
  const { items, totalItems, subtotal, addItem, updateQuantity, removeItem, clearCart } = useCart();
  return (
    <div>
      <span data-testid="count">{totalItems}</span>
      <span data-testid="subtotal">{subtotal}</span>
      <button
        onClick={() =>
          addItem({
            productId: 1,
            slug: 'ot-scrub-suit-unisex',
            name: 'Unisex OT Scrub Suit',
            sku: 'HE-OT-001',
            imageUrl: null,
            variantId: 10,
            size: 'M',
            colour: 'Standard',
            unitPrice: 899,
            quantity: 2,
            minOrderQuantity: 1,
            maxStock: 25,
          })
        }
      >
        Add Scrub
      </button>
      <button onClick={() => updateQuantity(1, 10, 4)}>Set Qty 4</button>
      <button onClick={() => removeItem(1, 10)}>Remove Scrub</button>
      <button onClick={clearCart}>Clear</button>
      <span>{items.length}</span>
    </div>
  );
};

describe('Frontend Cart, Redesign & i18n', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('persists guest cart in localStorage across operations', () => {
    render(
      <AllProviders>
        <CartTester />
      </AllProviders>
    );

    expect(screen.getByTestId('count').textContent).toBe('0');
    fireEvent.click(screen.getByText('Add Scrub'));
    expect(screen.getByTestId('count').textContent).toBe('2');
    expect(screen.getByTestId('subtotal').textContent).toBe('1798');

    const stored = JSON.parse(localStorage.getItem('he_guest_cart_v1') || '[]');
    expect(stored).toHaveLength(1);
    expect(stored[0].sku).toBe('HE-OT-001');

    fireEvent.click(screen.getByText('Set Qty 4'));
    expect(screen.getByTestId('count').textContent).toBe('4');

    fireEvent.click(screen.getByText('Remove Scrub'));
    expect(screen.getByTestId('count').textContent).toBe('0');
  });

  it('renders redesigned Navbar without Home/Categories and switches between English and Hindi', () => {
    render(
      <AllProviders>
        <MemoryRouter>
          <Navbar />
        </MemoryRouter>
      </AllProviders>
    );

    expect(screen.getByText('Hardik Enterprises')).toBeInTheDocument();
    expect(screen.getByText('Medical Apparel & Linen')).toBeInTheDocument();
    expect(screen.getByText('Order Now')).toBeInTheDocument();
    expect(screen.getByText('Bulk Orders')).toBeInTheDocument();
    expect(screen.getByText('About Us')).toBeInTheDocument();
    expect(screen.queryByText('Contact')).not.toBeInTheDocument();
    expect(screen.getByText('My Cart')).toBeInTheDocument();
    expect(screen.queryByText('Home')).not.toBeInTheDocument();
    expect(screen.queryByText('Categories')).not.toBeInTheDocument();
    expect(screen.queryByText('Enquiry Cart')).not.toBeInTheDocument();
    expect(screen.queryByPlaceholderText(/Search scrubs/i)).not.toBeInTheDocument();

    // Switch to Hindi and verify persistence
    fireEvent.change(screen.getByLabelText('Language'), { target: { value: 'hi' } });
    expect(localStorage.getItem('he_lang_v1')).toBe('hi');
    expect(screen.getByText('अभी ऑर्डर करें')).toBeInTheDocument();
    expect(screen.getByText('मेरा कार्ट')).toBeInTheDocument();
  });

  it('renders ProductCard with SKU, price, and category', () => {
    render(
      <AllProviders>
        <MemoryRouter>
          <ProductCard
            product={{
              id: 1,
              category_id: 1,
              name: 'Unisex OT Scrub Suit',
              slug: 'ot-scrub-suit-unisex',
              sku: 'HE-OT-001',
              short_description: 'Medical scrub set',
              description: null,
              price: 899,
              currency: 'INR',
              image_url: null,
              is_active: true,
              category_name: 'OT Scrub Suits',
              total_stock: 25,
              available_variant_count: 1,
            }}
          />
        </MemoryRouter>
      </AllProviders>
    );

    expect(screen.getByText('Unisex OT Scrub Suit')).toBeInTheDocument();
    expect(screen.getByText('HE-OT-001')).toBeInTheDocument();
    expect(screen.getAllByText('OT Scrub Suits').length).toBeGreaterThan(0);
    expect(screen.getByText('Available')).toBeInTheDocument();
  });

  it('renders empty CartPage state when no items exist', () => {
    render(
      <AllProviders>
        <MemoryRouter>
          <CartPage />
        </MemoryRouter>
      </AllProviders>
    );

    expect(screen.getByText('Your Cart is Empty')).toBeInTheDocument();
  });

  it('renders reusable CategoryCard, Button, Input, Skeleton, ErrorMessage, and popover ProductFilters', () => {
    const onRetry = vi.fn();
    const onApply = vi.fn();
    const onClearAll = vi.fn();

    render(
      <AllProviders>
        <MemoryRouter>
          <CategoryCard
            category={{
              id: 1,
              name: 'OT Scrub Suits',
              slug: 'ot-scrub-suits',
              description: 'Medical scrub suits',
              is_active: true,
              product_count: 2,
            }}
          />
          <Button>Explore</Button>
          <Input label="Search SKU" placeholder="HE-OT-001" />
          <ProductGridSkeleton count={2} />
          <ErrorMessage message="Failed to load" onRetry={onRetry} />
          <ProductFilters
            categories={[]}
            availableSizes={['M', 'L']}
            availableColours={['Teal']}
            applied={{ categories: [], sizes: [], colours: [], minPrice: '', maxPrice: '', inStock: false }}
            onApply={onApply}
            onClearAll={onClearAll}
            onClose={() => {}}
          />
        </MemoryRouter>
      </AllProviders>
    );

    expect(screen.getByText('OT Scrub Suits')).toBeInTheDocument();
    expect(screen.getByText('2 Products')).toBeInTheDocument();
    expect(screen.getByText('Explore')).toBeInTheDocument();
    expect(screen.getByLabelText('Search SKU')).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('Failed to load');

    fireEvent.click(screen.getByText('Retry'));
    expect(onRetry).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByText('M'));
    fireEvent.click(screen.getByText('Apply Filters'));
    expect(onApply).toHaveBeenCalledWith(expect.objectContaining({ sizes: ['M'] }));
  });

  it('renders HomePage with backend categories and featured products', async () => {
    vi.spyOn(api, 'fetchCategories').mockResolvedValue([
      { id: 1, name: 'OT Scrub Suits', slug: 'ot-scrub-suits', description: 'Scrubs', is_active: true, product_count: 2 },
    ]);
    vi.spyOn(api, 'fetchProducts').mockResolvedValue({
      products: [
        {
          id: 1,
          category_id: 1,
          name: 'Unisex OT Scrub Suit',
          slug: 'ot-scrub-suit-unisex',
          sku: 'HE-OT-001',
          short_description: 'Demo scrub',
          description: null,
          price: 899,
          currency: 'INR',
          image_url: null,
          is_active: true,
          category_name: 'OT Scrub Suits',
          total_stock: 25,
          available_variant_count: 1,
        },
      ],
      pagination: { total: 1, page: 1, limit: 8, totalPages: 1 },
    });

    render(
      <AllProviders>
        <MemoryRouter>
          <HomePage />
        </MemoryRouter>
      </AllProviders>
    );

    expect(screen.getByText(/Professional Medical Apparel for Every Healthcare Environment/i)).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByText('Unisex OT Scrub Suit')).toBeInTheDocument();
    });
  });

  it('renders ShopPage with Filters popover button and products from API', async () => {
    vi.spyOn(api, 'fetchCategories').mockResolvedValue([]);
    vi.spyOn(api, 'fetchProducts').mockResolvedValue({
      products: [
        {
          id: 2,
          category_id: 2,
          name: 'Reusable Surgical Gown',
          slug: 'reusable-surgical-gown',
          sku: 'HE-SG-001',
          short_description: 'Surgical gown',
          description: null,
          price: 799,
          currency: 'INR',
          image_url: null,
          is_active: true,
          category_name: 'Surgical Gowns',
          total_stock: 50,
          available_variant_count: 1,
        },
      ],
      facets: { sizes: ['One Size'], colours: ['Standard'] },
      pagination: { total: 1, page: 1, limit: 12, totalPages: 1 },
    });

    render(
      <AllProviders>
        <MemoryRouter>
          <ShopPage />
        </MemoryRouter>
      </AllProviders>
    );

    await waitFor(() => {
      expect(screen.getByText('Reusable Surgical Gown')).toBeInTheDocument();
    });
    fireEvent.click(screen.getByText('Filters'));
    expect(screen.getByText('Apply Filters')).toBeInTheDocument();
  });

  it('allows variant selection and Add to My Cart on ProductDetailsPage', async () => {
    vi.spyOn(api, 'fetchProductBySlug').mockResolvedValue({
      id: 1,
      category_id: 1,
      name: 'Unisex OT Scrub Suit',
      slug: 'ot-scrub-suit-unisex',
      sku: 'HE-OT-001',
      short_description: 'Scrub',
      description: 'Full description',
      price: 899,
      currency: 'INR',
      image_url: null,
      is_active: true,
      category_name: 'OT Scrub Suits',
      category_slug: 'ot-scrub-suits',
      variants: [
        { id: 10, product_id: 1, size: 'M', colour: 'Standard', stock_quantity: 25, is_available: true },
        { id: 11, product_id: 1, size: 'L', colour: 'Standard', stock_quantity: 15, is_available: true },
      ],
    });

    render(
      <AllProviders>
        <MemoryRouter initialEntries={['/products/ot-scrub-suit-unisex']}>
          <Routes>
            <Route path="/products/:slug" element={<ProductDetailsPage />} />
          </Routes>
        </MemoryRouter>
      </AllProviders>
    );

    await waitFor(() => {
      expect(screen.getByText('Add to My Cart')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByText('L'));
    fireEvent.click(screen.getByText('Add to My Cart'));
    expect(screen.getByText('Added to My Cart')).toBeInTheDocument();
  });

  it('submits CheckoutPage request, clears cart, and renders WhatsApp handoff', async () => {
    localStorage.setItem(
      'he_guest_cart_v1',
      JSON.stringify([
        {
          productId: 1,
          slug: 'ot-scrub-suit-unisex',
          name: 'Unisex OT Scrub Suit',
          sku: 'HE-OT-001',
          imageUrl: null,
          variantId: 10,
          size: 'M',
          colour: 'Standard',
          unitPrice: 899,
          quantity: 2,
          minOrderQuantity: 1,
          maxStock: 25,
        },
      ])
    );

    vi.spyOn(window, 'open').mockImplementation(() => null);
    vi.spyOn(api, 'submitEnquiry').mockResolvedValue({
      enquiry: {
        id: 101,
        referenceCode: 'HE-2026-0101',
        status: 'new',
        subtotal: 1798,
        totalQuantity: 2,
        createdAt: '2026-12-22T00:00:00.000Z',
      },
      whatsappUrl: 'https://wa.me/918756263490?text=HE-2026-0101',
      emailNotification: { sent: false, status: 'not_configured' },
    });

    render(
      <AllProviders>
        <MemoryRouter>
          <CheckoutPage />
        </MemoryRouter>
      </AllProviders>
    );

    fireEvent.change(screen.getByPlaceholderText('e.g. Dr. Rahul Sharma'), {
      target: { value: 'Dr. Rahul Sharma' },
    });
    fireEvent.change(screen.getByPlaceholderText('e.g. +91 87562 63490'), {
      target: { value: '8756263490' },
    });
    fireEvent.click(screen.getByText('Submit & Open WhatsApp'));

    await waitFor(() => {
      expect(screen.getByText('Request Submitted Successfully')).toBeInTheDocument();
      expect(screen.getByText('HE-2026-0101')).toBeInTheDocument();
    });
    expect(JSON.parse(localStorage.getItem('he_guest_cart_v1') || '[]')).toEqual([]);
  });

  it('redirects unauthenticated users from ProtectedAdminRoute to AdminLoginPage', async () => {
    vi.spyOn(adminApi, 'fetchAdminMe').mockRejectedValue(new Error('Unauthorized'));

    render(
      <LanguageProvider>
        <AdminAuthProvider>
          <MemoryRouter initialEntries={['/admin/dashboard']}>
            <Routes>
              <Route path="/admin/login" element={<AdminLoginPage />} />
              <Route
                path="/admin/dashboard"
                element={
                  <ProtectedAdminRoute>
                    <div>Secret Dashboard</div>
                  </ProtectedAdminRoute>
                }
              />
            </Routes>
          </MemoryRouter>
        </AdminAuthProvider>
      </LanguageProvider>
    );

    await waitFor(() => {
      expect(screen.getByText('Admin Portal Sign In')).toBeInTheDocument();
    });
  });

  it('validates all 6 BulkOrdersPage quantity cases and submits quantity=50 without variantId: 0', async () => {
    const msgs = {
      qtyRequired: 'Minimum order quantity is required.',
      qtyInteger: 'Minimum order quantity must be a whole number.',
      qtyPositive: 'Bulk orders start from 20 units. Please enter a minimum quantity of 20.',
    };
    expect(validateBulkQuantity('50', msgs)).toEqual({ valid: true, quantity: 50 });
    expect(validateBulkQuantity('20', msgs)).toEqual({ valid: true, quantity: 20 });
    expect(validateBulkQuantity('25', msgs)).toEqual({ valid: true, quantity: 25 });
    expect(validateBulkQuantity('19', msgs)).toEqual({ valid: false, error: msgs.qtyPositive });
    expect(validateBulkQuantity('10', msgs)).toEqual({ valid: false, error: msgs.qtyPositive });
    expect(validateBulkQuantity('5', msgs)).toEqual({ valid: false, error: msgs.qtyPositive });
    expect(validateBulkQuantity('0', msgs)).toEqual({ valid: false, error: msgs.qtyPositive });
    expect(validateBulkQuantity('-5', msgs)).toEqual({ valid: false, error: msgs.qtyPositive });
    expect(validateBulkQuantity('', msgs)).toEqual({ valid: false, error: msgs.qtyRequired });
    expect(validateBulkQuantity('2.5', msgs)).toEqual({ valid: false, error: msgs.qtyInteger });

    vi.spyOn(api, 'fetchProducts').mockResolvedValue({
      products: [
        {
          id: 1,
          category_id: 1,
          name: 'Unisex OT Scrub Suit',
          slug: 'ot-scrub-suit-unisex',
          sku: 'HE-OT-001',
          short_description: 'Scrub',
          description: null,
          price: 899,
          currency: 'INR',
          image_url: null,
          is_active: true,
        },
      ],
      pagination: { total: 1, page: 1, limit: 50, totalPages: 1 },
    });

    const submitSpy = vi.spyOn(api, 'submitEnquiry').mockResolvedValue({
      enquiry: {
        id: 202,
        referenceCode: 'HE-2026-0202',
        status: 'new',
        subtotal: 44950,
        totalQuantity: 50,
        createdAt: '2026-12-22T00:00:00.000Z',
      },
      whatsappUrl: 'https://wa.me/918756263490?text=HE-2026-0202',
      emailNotification: { sent: false, status: 'not_configured' },
    });

    render(
      <AllProviders>
        <MemoryRouter>
          <BulkOrdersPage />
        </MemoryRouter>
      </AllProviders>
    );

    await waitFor(() => {
      expect(screen.getByLabelText('Primary Product *')).toHaveValue('1');
    });

    fireEvent.change(screen.getByLabelText('Contact Person *'), { target: { value: 'Dr. Mehta' } });
    fireEvent.change(screen.getByLabelText('Hospital / Organisation Name *'), { target: { value: 'City Hospital' } });
    fireEvent.change(screen.getByLabelText('Phone *'), { target: { value: '8756263490' } });

    // Invalid: 19 -> immediate error, clears when >= 20
    fireEvent.change(screen.getByLabelText('Minimum Order Quantity *'), { target: { value: '19' } });
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Bulk orders start from 20 units. Please enter a minimum quantity of 20.'
    );
    fireEvent.click(screen.getByText('Submit Bulk Quote Request'));
    expect(submitSpy).not.toHaveBeenCalled();

    // Valid: 50 -> error clears and submits
    fireEvent.change(screen.getByLabelText('Minimum Order Quantity *'), { target: { value: '50' } });
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    fireEvent.click(screen.getByText('Submit Bulk Quote Request'));

    await waitFor(() => {
      expect(screen.getByText('Bulk Quote Request Received')).toBeInTheDocument();
    });
    expect(submitSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        enquiryType: 'bulk',
        items: [{ productId: 1, quantity: 50 }],
      })
    );
  });

  it('ScrollToTop scrolls to top on route change and preserves hash navigation (#contact)', () => {
    const scrollToSpy = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    const scrollIntoViewMock = vi.fn();
    Element.prototype.scrollIntoView = scrollIntoViewMock;

    render(
      <MemoryRouter initialEntries={['/shop']}>
        <ScrollToTop />
        <Link to="/about">Go About</Link>
        <Link to="/about#contact">Go Contact</Link>
        <Routes>
          <Route path="/shop" element={<div>Shop View</div>} />
          <Route
            path="/about"
            element={
              <div>
                About View
                <section id="contact">Contact Section</section>
              </div>
            }
          />
        </Routes>
      </MemoryRouter>
    );

    scrollToSpy.mockClear();
    fireEvent.click(screen.getByText('Go About'));
    expect(scrollToSpy).toHaveBeenCalledWith({ top: 0, left: 0, behavior: 'instant' });

    scrollToSpy.mockClear();
    fireEvent.click(screen.getByText('Go Contact'));
    expect(scrollIntoViewMock).toHaveBeenCalledWith({ behavior: 'smooth', block: 'start' });
    expect(scrollToSpy).not.toHaveBeenCalled();

    scrollToSpy.mockRestore();
  });

  it('WhatsAppFloatingButton renders owner WhatsApp URL and suppresses click after drag', () => {
    render(<WhatsAppFloatingButton />);
    const link = screen.getByRole('link', { name: /Chat with Hardik Enterprises on WhatsApp/i });
    expect(link).toHaveAttribute(
      'href',
      expect.stringContaining('https://wa.me/918756263490?text=')
    );
    expect(link.getAttribute('href')).toContain(
      encodeURIComponent(
        'Hi, I found your website and I am interested in purchasing OT clothes and other products. Could you please share more details?'
      )
    );

    // Simulate drag > 6px and verify click is prevented
    Object.defineProperty(link, 'setPointerCapture', { value: vi.fn(), configurable: true });
    Object.defineProperty(link, 'hasPointerCapture', { value: () => false, configurable: true });
    fireEvent(link, new MouseEvent('pointerdown', { bubbles: true, button: 0, clientX: 100, clientY: 100 }));
    fireEvent(link, new MouseEvent('pointermove', { bubbles: true, clientX: 150, clientY: 140 }));
    fireEvent(link, new MouseEvent('pointerup', { bubbles: true, clientX: 150, clientY: 140 }));
    const notCancelled = fireEvent.click(link);
    expect(notCancelled).toBe(false);
  });
});
