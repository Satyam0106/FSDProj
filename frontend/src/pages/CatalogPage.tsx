import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../services/api';
import { useCart } from '../context/CartContext';

export const CatalogPage: React.FC = () => {
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState<string>('All');
  const [sort, setSort] = useState<string>('popular');
  const [addedId, setAddedId] = useState<string | null>(null);

  const { addItem } = useCart();

  useEffect(() => {
    setLoading(true);
    api.products
      .list({
        category: category !== 'All' ? category : undefined,
        sort,
      })
      .then((res) => {
        setProducts(res.products);
      })
      .catch((err) => {
        console.error('Failed to load products:', err);
      })
      .finally(() => {
        setLoading(false);
      });
  }, [category, sort]);

  const handleQuickAdd = (product: any, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    addItem({
      productId: product.id,
      name: product.name,
      price: product.price,
      imageUrl: product.imageUrl,
    });
    setAddedId(product.id);
    setTimeout(() => setAddedId(null), 1500);
  };

  const categories = ['All', 'T-Shirts', 'Hoodies', 'Jackets', 'Jeans', 'Shoes'];

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-12 py-6">
      {/* Editorial Category Segment Switcher */}
      <div className="w-full bg-surface-container-lowest pt-2 pb-3 border-b border-outline-variant/40 mb-6">
        <div className="flex items-center space-x-6 overflow-x-auto no-scrollbar py-1">
          {['All', 'Men', 'Women', 'New Arrivals'].map((tab) => (
            <button
              key={tab}
              onClick={() => {
                if (tab === 'All') setCategory('All');
              }}
              className={`text-sm whitespace-nowrap active:scale-95 transition-all pb-1 flex items-center gap-1.5 ${
                tab === 'All'
                  ? 'font-semibold text-primary border-b-2 border-primary'
                  : 'text-outline hover:text-primary'
              }`}
            >
              {tab}
              {tab === 'New Arrivals' && <span className="w-1.5 h-1.5 rounded-full bg-secondary" />}
            </button>
          ))}
        </div>
      </div>

      {/* Hero Fashion Banner Card */}
      <section className="relative w-full rounded-2xl overflow-hidden bg-primary-container text-surface-container-lowest shadow-md mb-8">
        <div className="absolute inset-0 z-0">
          <img
            className="w-full h-full object-cover object-center opacity-75"
            alt="Editorial fashion banner"
            src="https://lh3.googleusercontent.com/aida-public/AB6AXuDRHSQuZoeK07VE-1tI0Sj8pcZi_18qIHST-c_O5O0Qqb9a4J9mUrNb3r3rleHKEaA7d3-toW-VdsC1GPBv1wfJgDerkOSWFi6rBEyM3s4r-JduCae7V-WXYy3XcpDq9GZ8CkOkao8tw89rPNn-8j9CD66PC4UFdDPdz6up_v31Q6ki2Z0Lovu-IwjapZW31kg9d81YuuNdEv0h8att64XQSW_5zUBvBPKYdF6hUTIGJXbv6jW1gkZq"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-primary-container via-primary-container/40 to-transparent" />
        </div>
        <div className="relative z-10 p-6 sm:p-10 pt-28 sm:pt-36 flex flex-col items-start max-w-xl">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface-container-lowest/20 backdrop-blur-md mb-3 border border-surface-container-lowest/30">
            <span className="w-2 h-2 rounded-full bg-tertiary-fixed-dim animate-pulse" />
            <span className="font-code text-[11px] font-bold text-surface-container-lowest tracking-wider">
              SPRING '25 EDIT
            </span>
          </div>
          <h1 className="text-2xl sm:text-4xl font-extrabold text-surface-container-lowest tracking-tight mb-2 font-headline">
            Style That Moves With You
          </h1>
          <p className="text-sm text-surface-variant max-w-md mb-5 leading-relaxed">
            Engineered luxury essentials crafted for every modern movement, powered by PayFlow test
            gateway.
          </p>
          <button
            onClick={() => {
              window.scrollTo({ top: 400, behavior: 'smooth' });
            }}
            className="bg-surface-container-lowest text-primary px-5 py-2.5 rounded-xl text-sm font-semibold flex items-center gap-2 hover:bg-surface-container shadow-md active:scale-95 transition-transform"
          >
            <span>Shop Collection</span>
            <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
          </button>
        </div>
      </section>

      {/* Filter Chips & Sorting */}
      <section className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
        {/* Filter Pills */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5 w-full sm:w-auto">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setCategory(cat)}
              className={`px-4 py-1.5 rounded-full text-xs sm:text-sm font-medium whitespace-nowrap active:scale-95 transition-all ${
                category === cat
                  ? 'bg-primary text-surface-container-lowest shadow-sm'
                  : 'bg-surface-container-low text-on-surface-variant hover:bg-surface-container border border-outline-variant/40'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Item count & Sort Dropdown */}
        <div className="flex items-center justify-between sm:justify-end gap-4 w-full sm:w-auto">
          <div className="flex items-center gap-1.5 text-xs text-outline font-code">
            <span className="font-semibold text-primary">{products.length} Items</span>
            <span>•</span>
            <span>INR CATALOG</span>
          </div>

          <div className="flex items-center gap-1 bg-surface-container-low px-3 py-1.5 rounded-xl border border-outline-variant/50 text-xs">
            <span className="material-symbols-outlined text-sm text-outline">swap_vert</span>
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="bg-transparent border-0 p-0 pr-2 text-primary font-medium focus:ring-0 cursor-pointer text-xs"
            >
              <option value="popular">Popular</option>
              <option value="price-low">Price: Low to High</option>
              <option value="price-high">Price: High to Low</option>
              <option value="newest">Newest</option>
            </select>
          </div>
        </div>
      </section>

      {/* Product Grid */}
      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6 py-12">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
            <div key={n} className="rounded-2xl bg-surface-container-low animate-pulse h-80" />
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="text-center py-20 bg-surface-container-lowest rounded-2xl border border-outline-variant/30">
          <p className="text-base text-on-surface-variant font-medium">No products found in this category</p>
          <button
            onClick={() => setCategory('All')}
            className="mt-3 text-xs text-secondary font-semibold hover:underline"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
          {products.map((product) => {
            const formattedPrice = (product.price / 100).toLocaleString('en-IN', {
              style: 'currency',
              currency: 'INR',
              maximumFractionDigits: 0,
            });

            return (
              <article
                key={product.id}
                className="group bg-surface-container-lowest rounded-2xl p-3 border border-outline-variant/40 flex flex-col justify-between shadow-card hover:shadow-flyout transition-all duration-200"
              >
                <div>
                  <Link
                    to={`/products/${product.id}`}
                    className="block relative aspect-[3/4] rounded-xl overflow-hidden bg-surface-container mb-3"
                  >
                    <img
                      src={product.imageUrl}
                      alt={product.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    {product.inventory?.availableQuantity <= 5 && (
                      <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-error text-on-error font-code text-[10px] font-bold">
                        Only {product.inventory.availableQuantity} left
                      </span>
                    )}
                  </Link>

                  <div className="flex items-center justify-between gap-1 mb-1">
                    <span className="font-code text-[10px] text-outline uppercase tracking-wider">
                      {product.category}
                    </span>
                    <span className="flex items-center gap-0.5 text-[11px] text-amber-500 font-medium">
                      <span className="material-symbols-outlined text-[13px] fill-icon">star</span>
                      4.8
                    </span>
                  </div>

                  <Link to={`/products/${product.id}`}>
                    <h3 className="font-headline font-semibold text-sm text-primary line-clamp-1 hover:text-secondary transition-colors">
                      {product.name}
                    </h3>
                  </Link>
                </div>

                <div className="mt-3 pt-2 border-t border-outline-variant/30 flex items-center justify-between">
                  <div>
                    <span className="font-headline font-bold text-base text-primary">
                      {formattedPrice}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => handleQuickAdd(product, e)}
                    className={`w-9 h-9 rounded-xl flex items-center justify-center transition-all ${
                      addedId === product.id
                        ? 'bg-emerald-600 text-white'
                        : 'bg-primary text-on-primary hover:bg-secondary active:scale-90 shadow-sm'
                    }`}
                    title="Add to Bag"
                  >
                    <span className="material-symbols-outlined text-[18px]">
                      {addedId === product.id ? 'check' : 'add'}
                    </span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
