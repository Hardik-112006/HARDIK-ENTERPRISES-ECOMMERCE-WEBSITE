import React from 'react';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { CartProvider, useCart } from '../context/CartContext';
import { AdminAuthProvider } from '../context/AdminAuthContext';
import { ProtectedAdminRoute } from '../components/ProtectedAdminRoute';
import { Button } from '../components/Button';
import { CategoryCard } from '../components/CategoryCard';
import { ErrorMessage } from '../components/ErrorMessage';
import { Input } from '../components/Input';
import { ProductGridSkeleton } from '../components/LoadingSkeleton';
import { ProductCard } from '../components/ProductCard';
import { ProductFilters } from '../components/ProductFilters';
import { CartPage } from '../pages/CartPage';
import { CheckoutPage } from '../pages/CheckoutPage';
import { HomePage } from '../pages/HomePage';
import { ProductDetailsPage } from '../pages/ProductDetailsPage';
import { ShopPage } from '../pages/ShopPage';
import { AdminLoginPage } from '../pages/admin/AdminLoginPage';
import * as api from '../api/client';
import * as adminApi from '../api/adminClient';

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

describe('Frontend Cart & Components', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('persists guest cart in localStorage across operations', () => {
    render(
      <CartProvider>
        <CartTester />
      </CartProvider>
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

  it('renders ProductCard with SKU, price, and category', () => {
    render(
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
    );

    expect(screen.getByText('Unisex OT Scrub Suit')).toBeInTheDocument();
    expect(screen.getByText('HE-OT-001')).toBeInTheDocument();
    expect(screen.getAllByText('OT Scrub Suits').length).toBeGreaterThan(0);
    expect(screen.getByText('Available')).toBeInTheDocument();
  });

  it('renders empty CartPage state when no items exist', () => {
    render(
      <MemoryRouter>
        <CartProvider>
          <CartPage />
        </CartProvider>
      </MemoryRouter>
    );

    expect(screen.getByText('Your Enquiry Cart is Empty')).toBeInTheDocument();
  });

  it('renders reusable CategoryCard, Button, Input, Skeleton, ErrorMessage, and ProductFilters', () => {
    const onRetry = vi.fn();
    const onFilterChange = vi.fn();

    render(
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
          searchInput=""
          onSearchInputChange={() => {}}
          onSearchSubmit={(e) => e.preventDefault()}
          selectedCategory=""
          selectedSize=""
          selectedColour=""
          minPrice=""
          maxPrice=""
          inStock={false}
          onFilterChange={onFilterChange}
          onReset={() => {}}
          hasActiveFilters={false}
        />
      </MemoryRouter>
    );

    expect(screen.getByText('OT Scrub Suits')).toBeInTheDocument();
    expect(screen.getByText('2 Products')).toBeInTheDocument();
    expect(screen.getByText('Explore')).toBeInTheDocument();
    expect(screen.getByLabelText('Search SKU')).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('Failed to load');

    fireEvent.click(screen.getByText('Retry'));
    expect(onRetry).toHaveBeenCalledTimes(1);

    fireEvent.change(screen.getByLabelText('Size'), { target: { value: 'M' } });
    expect(onFilterChange).toHaveBeenCalledWith('size', 'M');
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
      <MemoryRouter>
        <HomePage />
      </MemoryRouter>
    );

    expect(screen.getByText(/Professional Medical Apparel for Every Healthcare Environment/i)).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByText('Unisex OT Scrub Suit')).toBeInTheDocument();
    });
  });

  it('renders ShopPage with products from API', async () => {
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
      <MemoryRouter>
        <ShopPage />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Reusable Surgical Gown')).toBeInTheDocument();
    });
  });

  it('allows variant selection and Add to Cart on ProductDetailsPage', async () => {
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
      <CartProvider>
        <MemoryRouter initialEntries={['/products/ot-scrub-suit-unisex']}>
          <Routes>
            <Route path="/products/:slug" element={<ProductDetailsPage />} />
          </Routes>
        </MemoryRouter>
      </CartProvider>
    );

    await waitFor(() => {
      expect(screen.getByText('Add to Enquiry Cart')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByText('L'));
    fireEvent.click(screen.getByText('Add to Enquiry Cart'));
    expect(screen.getByText('Added to Enquiry Cart')).toBeInTheDocument();
  });

  it('submits CheckoutPage enquiry, clears cart, and renders WhatsApp handoff', async () => {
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
      <CartProvider>
        <MemoryRouter>
          <CheckoutPage />
        </MemoryRouter>
      </CartProvider>
    );

    fireEvent.change(screen.getByPlaceholderText('e.g. Dr. Rahul Sharma'), {
      target: { value: 'Dr. Rahul Sharma' },
    });
    fireEvent.change(screen.getByPlaceholderText('e.g. +91 87562 63490'), {
      target: { value: '8756263490' },
    });
    fireEvent.click(screen.getByText('Submit Enquiry & Open WhatsApp'));

    await waitFor(() => {
      expect(screen.getByText('Enquiry Submitted Successfully')).toBeInTheDocument();
      expect(screen.getByText('HE-2026-0101')).toBeInTheDocument();
    });
    expect(JSON.parse(localStorage.getItem('he_guest_cart_v1') || '[]')).toEqual([]);
  });

  it('redirects unauthenticated users from ProtectedAdminRoute to AdminLoginPage', async () => {
    vi.spyOn(adminApi, 'fetchAdminMe').mockRejectedValue(new Error('Unauthorized'));

    render(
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
    );

    await waitFor(() => {
      expect(screen.getByText('Admin Portal Sign In')).toBeInTheDocument();
    });
  });
});
