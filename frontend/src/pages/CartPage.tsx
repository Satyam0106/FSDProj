import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext';

export const CartPage: React.FC = () => {
  const { items, updateQuantity, removeItem, totalItems, totalAmountPaise, formattedTotal } =
    useCart();
  const navigate = useNavigate();

  if (items.length === 0) {
    return (
      <div className="max-w-md mx-auto px-4 py-20 text-center font-body">
        <div className="w-16 h-16 rounded-full bg-surface-container flex items-center justify-center mx-auto mb-4 text-outline">
          <span className="material-symbols-outlined text-3xl">shopping_bag</span>
        </div>
        <h2 className="text-xl font-bold font-headline mb-2">Your Bag is Empty</h2>
        <p className="text-xs text-outline mb-6">
          Explore our collection and add premium pieces to your bag.
        </p>
        <Link
          to="/"
          className="inline-flex items-center gap-2 px-6 py-3 bg-primary text-on-primary rounded-xl text-xs font-semibold hover:bg-primary/90 transition-all shadow-md"
        >
          <span>Start Shopping</span>
          <span className="material-symbols-outlined text-sm">arrow_forward</span>
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-8 font-body space-y-6">
      <div className="flex items-center justify-between pb-3 border-b border-outline-variant/30">
        <h1 className="text-2xl font-bold font-headline text-primary">Your Shopping Bag</h1>
        <span className="font-code text-xs px-2.5 py-1 rounded-full bg-surface-container text-on-surface-variant font-medium">
          {totalItems} {totalItems === 1 ? 'Item' : 'Items'}
        </span>
      </div>

      {/* Free Shipping Progress Tracker Card */}
      <section className="bg-surface-container-lowest rounded-2xl p-4 border border-outline-variant/50 shadow-sm">
        <div className="flex items-center justify-between gap-2 mb-2">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-emerald-600 text-[20px]">
              local_shipping
            </span>
            <p className="text-xs font-medium text-on-surface">
              You've unlocked <strong className="text-emerald-700">Free Express Delivery</strong>
            </p>
          </div>
          <span className="font-code text-[11px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded">
            100%
          </span>
        </div>
        <div className="w-full bg-surface-container-high h-2 rounded-full overflow-hidden">
          <div className="h-full bg-emerald-600 rounded-full w-full" />
        </div>
      </section>

      {/* Cart Items List */}
      <section className="space-y-3">
        {items.map((item) => {
          const itemFormattedPrice = (item.price / 100).toLocaleString('en-IN', {
            style: 'currency',
            currency: 'INR',
            maximumFractionDigits: 0,
          });

          return (
            <article
              key={item.productId}
              className="bg-surface-container-lowest rounded-2xl p-4 border border-outline-variant/40 shadow-sm flex gap-4 transition-all"
            >
              <div className="w-20 h-24 rounded-xl bg-surface-container overflow-hidden flex-shrink-0 border border-outline-variant/30">
                <img
                  src={item.imageUrl}
                  alt={item.name}
                  className="w-full h-full object-cover"
                />
              </div>

              <div className="flex-1 flex flex-col justify-between min-w-0">
                <div>
                  <div className="flex justify-between items-start gap-2">
                    <h2 className="font-headline font-semibold text-sm text-primary truncate">
                      {item.name}
                    </h2>
                    <button
                      type="button"
                      onClick={() => removeItem(item.productId)}
                      className="text-outline hover:text-error transition-colors p-1"
                      title="Remove"
                    >
                      <span className="material-symbols-outlined text-[18px]">delete</span>
                    </button>
                  </div>
                  <p className="text-xs text-outline mt-0.5">
                    {item.color || 'Standard'} • Size: {item.size || 'M'}
                  </p>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-outline-variant/20">
                  <span className="font-code font-bold text-sm text-primary">
                    {itemFormattedPrice}
                  </span>

                  {/* Quantity Stepper */}
                  <div className="flex items-center border border-outline-variant/60 rounded-xl bg-surface-container-lowest px-1 py-0.5">
                    <button
                      type="button"
                      onClick={() => updateQuantity(item.productId, item.quantity - 1)}
                      className="w-7 h-7 flex items-center justify-center text-outline hover:text-primary active:scale-90"
                    >
                      <span className="material-symbols-outlined text-sm">remove</span>
                    </button>
                    <span className="font-code text-xs font-semibold w-7 text-center">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateQuantity(item.productId, item.quantity + 1)}
                      className="w-7 h-7 flex items-center justify-center text-outline hover:text-primary active:scale-90"
                    >
                      <span className="material-symbols-outlined text-sm">add</span>
                    </button>
                  </div>
                </div>
              </div>
            </article>
          );
        })}
      </section>

      {/* Promo Code Module */}
      <section className="bg-surface-container-lowest rounded-2xl p-4 border border-outline-variant/40 shadow-sm flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 flex-1">
          <span className="material-symbols-outlined text-outline text-lg">sell</span>
          <input
            type="text"
            readOnly
            value="PAYFLOWTEST"
            className="w-full bg-surface-container-low px-3 py-1.5 rounded-lg border border-outline-variant/60 font-code text-xs font-semibold text-primary"
          />
        </div>
        <span className="px-3 py-1.5 bg-emerald-100 text-emerald-700 text-xs font-semibold rounded-lg">
          Applied
        </span>
      </section>

      {/* Bill Breakdown */}
      <section className="bg-surface-container-lowest rounded-2xl p-5 border border-outline-variant/40 shadow-sm space-y-3 text-xs">
        <h3 className="font-headline font-bold text-sm text-primary mb-2">Order Summary</h3>
        <div className="flex justify-between text-on-surface-variant">
          <span>Subtotal</span>
          <span className="font-code">{formattedTotal}</span>
        </div>
        <div className="flex justify-between text-on-surface-variant">
          <span>Standard Insured Shipping</span>
          <span className="text-emerald-700 font-semibold font-code">FREE</span>
        </div>
        <div className="flex justify-between text-on-surface font-semibold pt-3 border-t border-outline-variant/30 text-sm">
          <span>Total Payable</span>
          <span className="font-headline font-bold text-base text-secondary">{formattedTotal}</span>
        </div>
      </section>

      {/* Proceed to Checkout */}
      <button
        type="button"
        onClick={() => navigate('/checkout')}
        className="w-full py-4 px-6 rounded-2xl bg-primary text-on-primary font-headline font-bold text-sm hover:bg-primary/90 transition-all active:scale-[0.99] shadow-lg flex items-center justify-center gap-2"
      >
        <span>Proceed to Checkout</span>
        <span className="material-symbols-outlined text-lg">arrow_forward</span>
      </button>
    </div>
  );
};
