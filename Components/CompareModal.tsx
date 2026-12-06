import { useEffect } from 'react';
import {
  ArrowRight,
  Check,
  Scale,
  ShoppingCart,
  Star,
  X,
} from 'lucide-react';
import {
  formatCurrency,
  getEffectiveAvailability,
  getProductStockCount,
  isProductOutOfStock,
} from '../data/products';
import { Currency, Product } from '../types/store';
import { ResilientImage } from './ResilientImage';

interface CompareTrayProps {
  products: Product[];
  onRemove: (productId: string) => void;
  onClear: () => void;
  onOpenCompare: () => void;
}

export function CompareTray({
  products,
  onRemove,
  onClear,
  onOpenCompare,
}: CompareTrayProps) {
  if (products.length === 0) return null;

  const canCompare = products.length >= 2;
  const emptySlots = Math.max(0, 3 - products.length);

  return (
    <div
      role="region"
      aria-label="Product comparison bar"
      className="fixed bottom-16 left-3 right-3 md:bottom-6 md:left-1/2 md:-translate-x-1/2 md:right-auto md:w-full md:max-w-2xl z-30 bg-[#0D0D0E] text-white border border-[#E5B54F]/40 rounded-2xl px-3.5 py-2.5 shadow-2xl"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="flex items-center gap-2 overflow-x-auto">
          {products.map((product) => (
            <div
              key={product.id}
              className="flex items-center gap-2 bg-[#1A1A1D] border border-white/10 rounded-lg pl-1.5 pr-2 py-1 shrink-0 max-w-[165px]"
            >
              <div className="w-7 h-7 rounded bg-[#F7F7F7] overflow-hidden shrink-0">
                <ResilientImage
                  src={product.image}
                  vectorType={product.vectorType}
                  alt={product.alt}
                  fallbackTitle={product.name}
                  className="w-full h-full object-cover"
                />
              </div>
              <span className="text-[11px] font-medium text-white truncate">
                {product.name}
              </span>
              <button
                type="button"
                onClick={() => onRemove(product.id)}
                aria-label={`Remove ${product.name} from compare`}
                className="text-[#9A968E] hover:text-white cursor-pointer shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}

          {Array.from({ length: emptySlots }).map((_, idx) => (
            <div
              key={`empty-slot-${idx}`}
              className="hidden sm:flex items-center justify-center px-3 py-1.5 rounded-lg border border-dashed border-white/15 text-[10px] text-[#8E8A82] shrink-0"
            >
              + Add item
            </div>
          ))}
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0">
          <button
            type="button"
            onClick={onClear}
            className="text-[11px] text-[#CFCAC0] hover:text-white px-2 py-1 cursor-pointer"
          >
            Clear
          </button>
          <button
            type="button"
            disabled={!canCompare}
            onClick={onOpenCompare}
            className={`h-8 px-3.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
              canCompare
                ? 'bg-[#E5B54F] hover:bg-[#D4A13E] text-[#111111] cursor-pointer'
                : 'bg-white/10 text-[#9A968E] cursor-not-allowed'
            }`}
          >
            <Scale className="w-3.5 h-3.5" />
            <span>
              {canCompare
                ? `Compare (${products.length}/3)`
                : 'Select 2+ to Compare'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}

interface CompareModalProps {
  isOpen: boolean;
  products: Product[];
  currency: Currency;
  onClose: () => void;
  onRemove: (productId: string) => void;
  onClearAll: () => void;
  onSelectProduct: (product: Product) => void;
  onAddToCart: (productId: string, variantId: string) => void;
  onPlaceOrder: (productId: string, variantId: string) => void;
}

export function CompareModal({
  isOpen,
  products,
  currency,
  onClose,
  onRemove,
  onClearAll,
  onSelectProduct,
  onAddToCart,
  onPlaceOrder,
}: CompareModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || products.length === 0) return null;

  const lowestPricePkr = Math.min(...products.map((p) => p.pricePkr));
  const highestRating = Math.max(...products.map((p) => p.rating));

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/60 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Compare Products Side by Side"
      onClick={onClose}
    >
      <div
        className="bg-white border border-[#EAEAEA] rounded-2xl max-w-5xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Dark Luxury Header */}
        <div className="bg-[#0D0D0E] text-white px-6 py-4 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-[#1A1A1D] border border-[#E5B54F]/40 flex items-center justify-center text-[#E5B54F] shrink-0">
              <Scale className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-display text-lg sm:text-xl font-medium text-white">
                Product Comparison
              </h2>
              <p className="text-[11px] text-[#9A968E]">
                Comparing {products.length} of 3 products side-by-side
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onClearAll();
                onClose();
              }}
              className="px-3 py-1.5 rounded-md border border-white/15 text-xs font-medium text-[#CFCAC0] hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            >
              Clear All
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close comparison modal"
              className="w-9 h-9 rounded-md border border-white/15 flex items-center justify-center text-[#CFCAC0] hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Comparison Table */}
        <div className="flex-1 overflow-auto p-4 sm:p-6 bg-[#F8F8F8]">
          <div className="bg-white border border-[#EAEAEA] rounded-xl overflow-x-auto">
            <table className="w-full min-w-[620px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[#EAEAEA] align-top">
                  <th className="w-[140px] sm:w-[170px] p-4 bg-[#FAFAFA] text-[11px] uppercase tracking-wider font-semibold text-[#666666]">
                    Product
                  </th>
                  {products.map((product) => (
                    <th
                      key={product.id}
                      className="p-4 border-l border-[#EAEAEA] font-normal align-top min-w-[180px]"
                    >
                      <div className="space-y-2.5">
                        <div className="relative aspect-[4/3] w-full rounded-lg bg-[#F7F7F7] border border-[#EAEAEA] overflow-hidden">
                          <button
                            type="button"
                            onClick={() => {
                              onSelectProduct(product);
                              onClose();
                            }}
                            className="w-full h-full block cursor-pointer"
                          >
                            <ResilientImage
                              src={product.image}
                              vectorType={product.vectorType}
                              alt={product.alt}
                              fallbackTitle={product.name}
                              className="w-full h-full object-cover"
                            />
                          </button>
                          <button
                            type="button"
                            onClick={() => onRemove(product.id)}
                            aria-label={`Remove ${product.name} from comparison`}
                            className="absolute top-2 right-2 w-7 h-7 rounded-full bg-white/95 border border-[#EAEAEA] flex items-center justify-center text-[#555555] hover:text-[#D93829] cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <div>
                          <p className="text-[10px] uppercase tracking-wider text-[#A6761E] font-semibold">
                            {product.brand}
                          </p>
                          <button
                            type="button"
                            onClick={() => {
                              onSelectProduct(product);
                              onClose();
                            }}
                            className="text-left text-sm font-semibold text-[#141413] hover:text-[#A6761E] transition-colors cursor-pointer mt-0.5"
                          >
                            {product.name}
                          </button>
                          <p className="text-[11px] text-[#666666]">{product.subtitle}</p>
                        </div>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody className="divide-y divide-[#EAEAEA]">
                {/* Price Row */}
                <tr>
                  <td className="p-4 bg-[#FAFAFA] font-semibold text-[#141413]">
                    Price & Savings
                  </td>
                  {products.map((product) => {
                    const isLowest = products.length > 1 && product.pricePkr === lowestPricePkr;
                    return (
                      <td key={`price-${product.id}`} className="p-4 border-l border-[#EAEAEA] align-top">
                        <div className="space-y-1">
                          <div className="flex items-baseline gap-2 flex-wrap">
                            <span className="text-base font-bold text-[#141413] tabular-nums">
                              {formatCurrency(product.pricePkr, currency)}
                            </span>
                            {product.originalPricePkr ? (
                              <span className="text-[11px] text-[#888888] line-through tabular-nums">
                                {formatCurrency(product.originalPricePkr, currency)}
                              </span>
                            ) : null}
                          </div>
                          <div className="flex items-center gap-2 flex-wrap">
                            {product.discountPercent ? (
                              <span className="text-[11px] font-semibold text-[#D93829] tabular-nums">
                                Save {product.discountPercent}%
                              </span>
                            ) : null}
                            {isLowest && (
                              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1C3D32]">
                                <Check className="w-3 h-3" />
                                Best Value
                              </span>
                            )}
                          </div>
                        </div>
                      </td>
                    );
                  })}
                </tr>

                {/* Rating Row */}
                <tr>
                  <td className="p-4 bg-[#FAFAFA] font-semibold text-[#141413]">
                    Customer Rating
                  </td>
                  {products.map((product) => {
                    const isTopRated = products.length > 1 && product.rating === highestRating;
                    return (
                      <td key={`rating-${product.id}`} className="p-4 border-l border-[#EAEAEA] align-top">
                        <div className="space-y-1">
                          <div className="flex items-center gap-1.5">
                            <Star className="w-4 h-4 fill-[#E5A922] text-[#E5A922]" />
                            <span className="font-bold text-[#141413] tabular-nums">
                              {product.rating.toFixed(1)}
                            </span>
                            <span className="text-[#666666] tabular-nums">
                              ({product.reviewLabel} reviews)
                            </span>
                          </div>
                          {isTopRated && (
                            <p className="text-[11px] font-semibold text-[#A6761E]">
                              Highest Rated Selection
                            </p>
                          )}
                        </div>
                      </td>
                    );
                  })}
                </tr>

                {/* Category & SKU */}
                <tr>
                  <td className="p-4 bg-[#FAFAFA] font-semibold text-[#141413]">
                    Department & SKU
                  </td>
                  {products.map((product) => (
                    <td key={`cat-${product.id}`} className="p-4 border-l border-[#EAEAEA] align-top">
                      <p className="font-medium text-[#141413]">{product.category}</p>
                      <p className="text-[11px] font-mono text-[#666666] mt-0.5">{product.sku}</p>
                    </td>
                  ))}
                </tr>

                {/* Availability & Dispatch */}
                <tr>
                  <td className="p-4 bg-[#FAFAFA] font-semibold text-[#141413]">
                    Availability
                  </td>
                  {products.map((product) => {
                    const count = getProductStockCount(product);
                    const avail = getEffectiveAvailability(product);
                    return (
                      <td key={`avail-${product.id}`} className="p-4 border-l border-[#EAEAEA] align-top">
                        <p
                          className={`font-semibold ${
                            avail === 'Out of Stock'
                              ? 'text-[#D93829]'
                              : avail === 'Limited Edition'
                              ? 'text-[#A6761E]'
                              : 'text-[#1C3D32]'
                          }`}
                        >
                          {avail} ({count} {count === 1 ? 'unit' : 'units'})
                        </p>
                        <p className="text-[11px] text-[#666666] mt-0.5">{product.leadTime}</p>
                      </td>
                    );
                  })}
                </tr>

                {/* Key Specifications */}
                <tr>
                  <td className="p-4 bg-[#FAFAFA] font-semibold text-[#141413]">
                    Specifications
                  </td>
                  {products.map((product) => (
                    <td key={`specs-${product.id}`} className="p-4 border-l border-[#EAEAEA] align-top">
                      <ul className="space-y-1.5 text-[#333333]">
                        {product.specs.split('·').map((specLine) => (
                          <li key={specLine.trim()} className="flex items-start gap-1.5">
                            <span className="w-1.5 h-1.5 rounded-full bg-[#E5B54F] mt-1.5 shrink-0" />
                            <span>{specLine.trim()}</span>
                          </li>
                        ))}
                      </ul>
                    </td>
                  ))}
                </tr>

                {/* Origin */}
                <tr>
                  <td className="p-4 bg-[#FAFAFA] font-semibold text-[#141413]">
                    Studio Origin
                  </td>
                  {products.map((product) => (
                    <td
                      key={`origin-${product.id}`}
                      className="p-4 border-l border-[#EAEAEA] text-[#555555] align-top"
                    >
                      {product.origin}
                    </td>
                  ))}
                </tr>

                {/* Variants */}
                <tr>
                  <td className="p-4 bg-[#FAFAFA] font-semibold text-[#141413]">
                    Editions / Variants
                  </td>
                  {products.map((product) => (
                    <td key={`var-${product.id}`} className="p-4 border-l border-[#EAEAEA] align-top">
                      <div className="space-y-1.5">
                        {product.variants.map((variant) => (
                          <div key={variant.id} className="flex items-center gap-2 text-[11px]">
                            <span
                              className="w-3 h-3 rounded-full border border-[#CCCCCC] shrink-0"
                              style={{ backgroundColor: variant.swatchHex }}
                            />
                            <span className="text-[#333333]">{variant.name}</span>
                          </div>
                        ))}
                      </div>
                    </td>
                  ))}
                </tr>

                {/* Action Row */}
                <tr>
                  <td className="p-4 bg-[#FAFAFA] font-semibold text-[#141413]">
                    Quick Action
                  </td>
                  {products.map((product) => {
                    const defaultVariantId = product.variants[0]?.id || '';
                    const outOfStock = isProductOutOfStock(product);
                    return (
                      <td key={`act-${product.id}`} className="p-4 border-l border-[#EAEAEA] align-top">
                        <div className="space-y-2">
                          <button
                            type="button"
                            disabled={outOfStock}
                            onClick={() => onAddToCart(product.id, defaultVariantId)}
                            className={`w-full h-9 rounded-md text-xs font-medium inline-flex items-center justify-center gap-1.5 whitespace-nowrap ${
                              outOfStock
                                ? 'bg-[#EAEAEA] text-[#888888] cursor-not-allowed'
                                : 'bg-[#111111] hover:bg-[#2A2A2E] text-white cursor-pointer'
                            }`}
                          >
                            <ShoppingCart className="w-3.5 h-3.5" />
                            <span>{outOfStock ? 'Out of Stock' : 'Add to Cart'}</span>
                          </button>
                          <button
                            type="button"
                            disabled={outOfStock}
                            onClick={() => {
                              if (outOfStock) return;
                              onClose();
                              onPlaceOrder(product.id, defaultVariantId);
                            }}
                            className={`w-full h-9 rounded-md text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap ${
                              outOfStock
                                ? 'bg-[#F4F4F4] text-[#AAAAAA] cursor-not-allowed'
                                : 'bg-[#E5B54F] hover:bg-[#D4A13E] text-[#111111] cursor-pointer'
                            }`}
                          >
                            <span>{outOfStock ? 'Unavailable' : 'Order Now'}</span>
                            {!outOfStock && <ArrowRight className="w-3.5 h-3.5" />}
                          </button>
                        </div>
                      </td>
                    );
                  })}
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
