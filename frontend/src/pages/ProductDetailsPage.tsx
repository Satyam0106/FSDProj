import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { api } from '../services/api';
import { useCart } from '../context/CartContext';

export const ProductDetailsPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { addItem } = useCart();

  const [product, setProduct] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [selectedSize, setSelectedSize] = useState('L');
  const [selectedColor, setSelectedColor] = useState('Desert Beige');
  const [added, setAdded] = useState(false);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    api.products
      .getById(id)
      .then((res) => {
        setProduct(res.product);
      })
      .catch((err) => {
        console.error('Failed to load product:', err);
      })
      .finally(() => {
        setLoading(false);
      });
  }, [id]);

  if (loading) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center">
        <div className="w-12 h-12 border-4 border-secondary border-t-transparent rounded-full animate-spin mx-auto mb-4" />
        <p className="text-sm text-outline">Loading product details...</p>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="max-w-md mx-auto px-4 py-20 text-center">
        <h2 className="text-xl font-bold font-headline mb-2">Product Not Found</h2>
        <Link to="/" className="text-secondary font-semibold text-sm hover:underline">
          Return to catalog
        </Link>
      </div>
    );
  }

  const formattedPrice = (product.price / 100).toLocaleString('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  });

  const mrpPaise = Math.round(product.price * 1.75);
  const formattedMrp = (mrpPaise / 100).toLocaleString('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  });

  const handleAddToBag = () => {
    addItem({
      productId: product.id,
      name: product.name,
      price: product.price,
      imageUrl: product.imageUrl,
      size: selectedSize,
      color: selectedColor,
    });
    setAdded(true);
    setTimeout(() => setAdded(false), 2000);
  };

  const handleBuyNow = () => {
    handleAddToBag();
    navigate('/checkout');
  };

  const sizes = ['S', 'M', 'L', 'XL', 'XXL'];

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Back button */}
      <button
        onClick={() => navigate(-1)}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-outline hover:text-primary mb-6 transition-colors"
      >
        <span className="material-symbols-outlined text-[18px]">arrow_back</span>
        <span>Back</span>
      </button>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 lg:gap-12 items-start">
        {/* Left Column: Product Image Gallery */}
        <div className="space-y-4">
          <div className="relative aspect-[3/4] rounded-2xl overflow-hidden bg-surface-container shadow-md border border-outline-variant/30">
            <img
              src={product.imageUrl}
              alt={product.name}
              className="w-full h-full object-cover"
            />
            <div className="absolute top-4 left-4 flex items-center gap-2">
              <span className="px-3 py-1 rounded-full bg-primary text-on-primary font-code text-[11px] font-bold tracking-wider shadow-sm">
                BEST SELLER
              </span>
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-secondary-fixed text-on-secondary-fixed-variant font-code text-[11px] font-bold">
                <span className="material-symbols-outlined text-[13px] fill-icon">bolt</span>
                PAYFLOW FAST
              </span>
            </div>
            <div className="absolute bottom-4 right-4">
              <div className="px-2.5 py-1 rounded-lg bg-black/70 backdrop-blur-md text-white font-code text-[11px]">
                SKU: {product.id.slice(0, 8).toUpperCase()}
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Product Info & Actions */}
        <div className="space-y-6">
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="font-code text-xs font-semibold text-secondary uppercase tracking-wider">
                {product.category} • Autumn / Winter '25
              </span>
              <div className="flex items-center gap-1 bg-surface-container px-2.5 py-1 rounded-full text-xs">
                <span className="material-symbols-outlined text-amber-500 text-[16px] fill-icon">
                  star
                </span>
                <span className="font-semibold text-on-surface">4.8</span>
                <span className="text-outline">(184 reviews)</span>
              </div>
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold text-primary font-headline tracking-tight">
              {product.name}
            </h1>

            {/* Price Display */}
            <div className="mt-3 flex items-baseline gap-3 flex-wrap">
              <span className="text-2xl sm:text-3xl font-bold text-primary font-headline">
                {formattedPrice}
              </span>
              <span className="text-sm text-outline line-through">{formattedMrp}</span>
              <span className="text-xs font-bold text-emerald-700 bg-emerald-100 px-2.5 py-0.5 rounded-full">
                43% OFF
              </span>
            </div>
            <p className="text-xs text-outline mt-1">Inclusive of all taxes • Ready to dispatch</p>
          </div>

          {/* PayFlow Sandbox Feature Banner */}
          <div className="p-4 rounded-xl bg-surface-container-low border border-secondary/20 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-secondary/10 text-secondary flex items-center justify-center">
                <span className="material-symbols-outlined text-[20px]">verified_user</span>
              </div>
              <div>
                <div className="text-xs font-semibold text-on-surface font-headline">
                  PayFlow Direct Checkout Enabled
                </div>
                <div className="text-[11px] font-code text-outline">
                  UPI 1-Click • Zero-Drop Sandbox V3
                </div>
              </div>
            </div>
            <span className="material-symbols-outlined text-outline text-[18px]">lock</span>
          </div>

          {/* Color Selector */}
          <div>
            <div className="flex justify-between items-center mb-2">
              <span className="text-xs font-semibold text-primary">
                Color: <span className="font-normal text-on-surface-variant">{selectedColor}</span>
              </span>
            </div>
            <div className="flex items-center gap-3">
              {['Desert Beige', 'Obsidian Black'].map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setSelectedColor(c)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-medium border transition-all ${
                    selectedColor === c
                      ? 'border-primary bg-primary text-on-primary shadow-sm'
                      : 'border-outline-variant bg-surface-container-lowest text-on-surface-variant'
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          {/* Size Selector */}
          <div>
            <div className="flex justify-between items-center mb-2">
              <span className="text-xs font-semibold text-primary">Select Size</span>
              <span className="text-[11px] text-secondary font-medium hover:underline cursor-pointer">
                Size Guide
              </span>
            </div>
            <div className="flex items-center gap-2">
              {sizes.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSelectedSize(s)}
                  className={`w-11 h-11 rounded-xl text-xs font-semibold font-code transition-all ${
                    selectedSize === s
                      ? 'bg-primary text-on-primary ring-2 ring-primary ring-offset-2'
                      : 'border border-outline-variant bg-surface-container-lowest text-on-surface hover:bg-surface-container'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          {/* Inventory Availability */}
          <div className="flex items-center gap-2 text-xs font-code">
            <span
              className={`w-2 h-2 rounded-full ${
                product.inventory?.availableQuantity > 0 ? 'bg-emerald-500' : 'bg-error'
              }`}
            />
            <span className="text-on-surface-variant">
              {product.inventory?.availableQuantity > 0
                ? `${product.inventory.availableQuantity} units available in stock`
                : 'Out of stock'}
            </span>
          </div>

          {/* Description */}
          <div className="pt-2 border-t border-outline-variant/30 text-xs text-on-surface-variant leading-relaxed space-y-2">
            <h4 className="font-semibold text-primary text-sm font-headline">Product Story</h4>
            <p>{product.description}</p>
          </div>

          {/* Action Buttons */}
          <div className="pt-4 flex flex-col sm:flex-row gap-3">
            <button
              type="button"
              onClick={handleAddToBag}
              className={`flex-1 py-3.5 px-6 rounded-xl font-semibold text-sm transition-all active:scale-[0.99] flex items-center justify-center gap-2 ${
                added
                  ? 'bg-emerald-600 text-white'
                  : 'bg-primary text-on-primary hover:bg-primary/90 shadow-md'
              }`}
            >
              <span className="material-symbols-outlined text-[18px]">
                {added ? 'check' : 'shopping_bag'}
              </span>
              <span>{added ? 'Added to Bag!' : 'Add to Bag'}</span>
            </button>

            <button
              type="button"
              onClick={handleBuyNow}
              className="flex-1 py-3.5 px-6 rounded-xl bg-secondary text-on-secondary font-semibold text-sm hover:bg-secondary-container transition-all active:scale-[0.99] shadow-md flex items-center justify-center gap-2"
            >
              <span className="material-symbols-outlined text-[18px] fill-icon">bolt</span>
              <span>Buy Now with PayFlow</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
