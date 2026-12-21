import React from 'react';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { CartProvider, useCart } from '../context/CartContext';
import { Button } from '../components/Button';
import { CategoryCard } from '../components/CategoryCard';
import { ErrorMessage } from '../components/ErrorMessage';
import { Input } from '../components/Input';
import { ProductGridSkeleton } from '../components/LoadingSkeleton';
import { ProductCard } from '../components/ProductCard';
import { ProductFilters } from '../components/ProductFilters';
import { CartPage } from '../pages/CartPage';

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
});
