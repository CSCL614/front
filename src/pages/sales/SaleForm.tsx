import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { salesApi, adminApi, brandApi, productApi } from '../../api/services';
import { useAuth } from '../../contexts/AuthContext';
import type {
  SaleRequest,
  SaleItem,
  UserResponse,
  DiscountType,
  PaymentMethod,
  ProductType,
  ProductResponse,
} from '../../types';
import { PAYMENT_METHODS } from '../../types';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';
import { formatINR } from '../../utils/helpers';
import {
  ArrowLeft,
  Save,
  IndianRupee,
  Glasses,
  UserCheck,
  CreditCard,
  Plus,
  Trash2,
  Check,
  ChevronDown,
  Sparkles,
  Package,
  Layers,
  AlertCircle,
  Boxes,
  ShieldCheck,
  Search,
  MapPin,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';

interface SaleItemState {
  tempId: string;
  brandName: string;
  productType: 'FRAME' | 'LENS';
  brandUniqueNumber: string;
  productIdentification: string;
  availableStock: number;
  frameQuantity?: number;
  lensQuantity?: number;
  place?: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  costPrice: number;
}

interface ProductComboboxProps {
  item: SaleItemState;
  catalog: ProductResponse[];
  isAdmin: boolean;
  onSelect: (product: ProductResponse) => void;
  onBrandChange: (brand: string) => void;
}

const ProductCombobox: React.FC<ProductComboboxProps> = ({
  item,
  catalog,
  isAdmin,
  onSelect,
  onBrandChange,
}) => {
  const [searchTerm, setSearchTerm] = useState(item.brandName || '');
  const [isOpen, setIsOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);

  // Sync displayed search term when item changes externally
  useEffect(() => {
    if (item.brandName && !isOpen) {
      const label = item.productIdentification
        ? `${item.brandName} - ${item.productIdentification}`
        : item.brandName;
      setSearchTerm(label);
    } else if (!item.brandName && !isOpen) {
      setSearchTerm('');
    }
  }, [item.brandName, item.productIdentification, isOpen]);

  // Click outside listener
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Filter matching active products across brand name, model name, and unique number (case-insensitive)
  const query = searchTerm.trim().toLowerCase();
  const matching = catalog.filter((p) => {
    if (!query) return true;
    const matchBrand = p.brandName.toLowerCase().includes(query);
    const matchModel = (p.productIdentification || '').toLowerCase().includes(query);
    const matchUnique = p.brandUniqueNumber.toLowerCase().includes(query);
    const combined = `${p.brandName} - ${p.productIdentification || ''}`.toLowerCase();
    return matchBrand || matchModel || matchUnique || combined.includes(query);
  });

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!isOpen) {
      if (e.key === 'ArrowDown' || e.key === 'Enter') {
        setIsOpen(true);
      }
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightedIndex((prev) => (matching.length > 0 ? (prev + 1) % matching.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightedIndex((prev) => (matching.length > 0 ? (prev - 1 + matching.length) % matching.length : 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (matching.length > 0 && highlightedIndex >= 0 && highlightedIndex < matching.length) {
        const selected = matching[highlightedIndex];
        onSelect(selected);
        setSearchTerm(`${selected.brandName} - ${selected.productIdentification || selected.brandUniqueNumber}`);
        setIsOpen(false);
      }
    } else if (e.key === 'Escape') {
      setIsOpen(false);
    }
  };

  return (
    <div ref={containerRef} className="relative">
      <div className="relative">
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => {
            setSearchTerm(e.target.value);
            onBrandChange(e.target.value);
            setIsOpen(true);
            setHighlightedIndex(0);
          }}
          onFocus={() => setIsOpen(true)}
          onKeyDown={handleKeyDown}
          placeholder="Search by Brand (e.g. OCTAVIA), Model or Unique #..."
          className="input-modern font-bold text-navy text-xs pr-8"
          required
        />
        <Search className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
      </div>

      {isOpen && (
        <div className="absolute left-0 right-0 top-full mt-1.5 bg-white rounded-xl shadow-2xl border-[1.5px] border-[#2563EB]/40 z-50 max-h-72 overflow-y-auto divide-y divide-[#EEF2F8]">
          <div className="p-2 bg-[#172554] text-white text-[10px] font-black uppercase tracking-wider flex items-center justify-between sticky top-0 z-10">
            <span>Matching Optical Variants ({matching.length})</span>
            <span className="text-cyan-300 font-sans normal-case text-[9px]">Use ↑↓ arrows + Enter to select</span>
          </div>

          {matching.length === 0 ? (
            <div className="p-3 text-center text-xs text-slate-500 font-medium">
              No matching products found. You can enter details manually.
            </div>
          ) : (
            matching.map((p, idx) => {
              const isSelected = idx === highlightedIndex;
              return (
                <div
                  key={p.id}
                  onMouseEnter={() => setHighlightedIndex(idx)}
                  onClick={() => {
                    onSelect(p);
                    setSearchTerm(`${p.brandName} - ${p.productIdentification || p.brandUniqueNumber}`);
                    setIsOpen(false);
                  }}
                  className={`p-2.5 cursor-pointer transition-colors text-xs ${
                    isSelected ? 'bg-blue-50/80 border-l-4 border-l-[#2563EB]' : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center space-x-2">
                      <span className="font-black text-[#172554] text-xs">{p.brandName}</span>
                      <span className="text-slate-600 font-semibold text-xs">
                        {p.productIdentification || 'Standard Model'}
                      </span>
                    </div>

                    <div className="flex items-center space-x-1.5 shrink-0">
                      <span className={`px-1.5 py-0.5 rounded text-[9px] font-black uppercase ${
                        p.productType === 'FRAME' ? 'bg-blue-100 text-blue-800' : 'bg-teal-100 text-teal-800'
                      }`}>
                        {p.productType === 'FRAME' ? '👓 Frame' : '🔍 Lens'}
                      </span>
                      <span className={`px-1.5 py-0.5 rounded text-[9px] font-black uppercase ${
                        p.stockIndicator === 'OLD STOCK'
                          ? 'bg-amber-100 text-amber-900 border border-amber-300'
                          : 'bg-emerald-100 text-emerald-900 border border-emerald-300'
                      }`}>
                        {p.stockIndicator || 'NEW STOCK'}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 text-[11px] mt-1 pt-1 border-t border-slate-100">
                    <div className="flex items-center flex-wrap gap-x-2 gap-y-1 text-slate-500">
                      <span className="font-mono font-bold text-[#0D9488]">
                        Unique #: {p.brandUniqueNumber}
                      </span>
                      <span>•</span>
                      <span className="font-semibold text-slate-700">
                        Stock: {p.quantity} units
                      </span>
                      <span>•</span>
                      <span className={`inline-flex items-center gap-1 font-bold px-1.5 py-0.5 rounded border text-[10px] ${
                        p.place
                          ? 'text-indigo-700 bg-indigo-50 border-indigo-200/80'
                          : 'text-slate-500 bg-slate-50 border-slate-200'
                      }`}>
                        <MapPin className="w-2.5 h-2.5 shrink-0" />
                        Place: {p.place || 'Location Not Assigned'}
                      </span>
                    </div>

                    <div className="flex items-center space-x-2 shrink-0">
                      {isAdmin && p.costPrice !== undefined && (
                        <span className="font-mono text-slate-600 text-[10px] bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200">
                          Wholesale: ₹{p.costPrice}
                        </span>
                      )}
                      <span className="font-mono font-black text-[#2563EB] text-xs">
                        ₹{p.price}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
};

export const SaleForm: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const { user } = useAuth();
  const isAdmin = user?.role === 'ADMIN';

  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(isEdit);
  const [salespersons, setSalespersons] = useState<UserResponse[]>([]);

  // Master Catalog cache for fast live stock & price auto-population
  const [catalog, setCatalog] = useState<ProductResponse[]>([]);
  const [availableBrands, setAvailableBrands] = useState<string[]>([]);

  // Order Fields
  const [stickerNumber, setStickerNumber] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [customerMobile, setCustomerMobile] = useState('');
  const [expectedDeliveryDate, setExpectedDeliveryDate] = useState('');
  const [deliveryStatus, setDeliveryStatus] = useState<'PENDING' | 'DELIVERED'>('PENDING');
  const [salespersonId, setSalespersonId] = useState('');

  // Multiple Products Line Items
  const [items, setItems] = useState<SaleItemState[]>([
    {
      tempId: 'item-1',
      brandName: '',
      productType: 'FRAME',
      brandUniqueNumber: '',
      productIdentification: '',
      availableStock: 0,
      quantity: 1,
      unitPrice: 0,
      totalPrice: 0,
      costPrice: 0,
    },
  ]);

  // Dynamic View Place state per product line (keyed by tempId)
  const [revealedPlaces, setRevealedPlaces] = useState<Record<string, { place: string; loading?: boolean }>>({});

  // Financial & Discount Fields
  const [discountType, setDiscountType] = useState<DiscountType>('NONE');
  const [discountValue, setDiscountValue] = useState<number | ''>('');
  const [advanceAmount, setAdvanceAmount] = useState<number | ''>(0);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Cash');

  // Clearance action in edit mode
  const [remainingBalance, setRemainingBalance] = useState(0);
  const [clearingBalance, setClearingBalance] = useState(false);

  // Fetch initial brands and catalog
  useEffect(() => {
    brandApi.getAll()
      .then((res) => setAvailableBrands(res.data.data.map((b) => b.name)))
      .catch(() => {});

    productApi.searchCatalog({})
      .then((res) => setCatalog(res.data.data))
      .catch(() => {});

    if (isAdmin) {
      adminApi.getSalespersons()
        .then((res) => setSalespersons(res.data.data))
        .catch(() => {});
    }

    if (!isEdit) {
      salesApi.getNextStickerNumber()
        .then((res) => {
          if (res.data.data?.nextStickerNumber) {
            setStickerNumber(res.data.data.nextStickerNumber);
          }
        })
        .catch(() => {});
    }
  }, [isAdmin, isEdit]);

  // Load order data if in edit mode
  useEffect(() => {
    if (isEdit && id) {
      salesApi.getById(id)
        .then((res) => {
          const s = res.data.data;
          setStickerNumber(s.stickerNumber);
          setCustomerName(s.customerName);
          setCustomerMobile(s.customerMobile);
          setExpectedDeliveryDate(s.expectedDeliveryDate);
          setDeliveryStatus(s.deliveryStatus || 'PENDING');
          setDiscountType(s.discountType || 'NONE');
          setDiscountValue(s.discountValue || '');
          setAdvanceAmount(s.advanceAmount);
          setRemainingBalance(s.remainingBalance);
          setPaymentMethod((s.paymentMethod as PaymentMethod) || 'Cash');
          setSalespersonId(s.salespersonId);

          if (Array.isArray(s.items) && s.items.length > 0) {
            setItems(
              s.items.map((it, idx) => ({
                tempId: `item-${idx + 1}`,
                brandName: it.brandName,
                productType: (it.productType === 'LENS' ? 'LENS' : 'FRAME'),
                brandUniqueNumber: it.brandUniqueNumber,
                productIdentification: it.productIdentification,
                availableStock: 0,
                quantity: it.quantity || 1,
                unitPrice: it.unitPrice || 0,
                totalPrice: it.totalPrice || (it.unitPrice * (it.quantity || 1)),
                costPrice: it.costPrice || 0,
              }))
            );
          } else {
            // Legacy single product
            setItems([
              {
                tempId: 'item-1',
                brandName: s.companyName,
                productType: (s.productType === 'LENS' ? 'LENS' : 'FRAME'),
                brandUniqueNumber: s.stickerNumber,
                productIdentification: `${s.companyName} (${s.productType || 'FRAME'})`,
                availableStock: 0,
                quantity: 1,
                unitPrice: s.originalSellingPrice || s.sellingPrice,
                totalPrice: s.originalSellingPrice || s.sellingPrice,
                costPrice: s.costPrice || 0,
              },
            ]);
          }
        })
        .catch(() => toast.error('Failed to load order for editing'))
        .finally(() => setInitialLoading(false));
    }
  }, [isEdit, id]);

  // Multi-item handlers
  const handleAddItem = () => {
    const newItem: SaleItemState = {
      tempId: `item-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      brandName: '',
      productType: 'FRAME',
      brandUniqueNumber: '',
      productIdentification: '',
      availableStock: 0,
      quantity: 1,
      unitPrice: 0,
      totalPrice: 0,
      costPrice: 0,
    };
    setItems((prev) => [...prev, newItem]);
    toast.success('Added another product line to order');
  };

  const handleRemoveItem = (tempId: string) => {
    if (items.length <= 1) {
      toast.error('An order must contain at least one product');
      return;
    }
    setItems((prev) => prev.filter((it) => it.tempId !== tempId));
  };

  const updateItemField = (tempId: string, updates: Partial<SaleItemState>) => {
    setItems((prev) =>
      prev.map((it) => {
        if (it.tempId !== tempId) return it;
        const merged = { ...it, ...updates };

        // Auto calculate item total price: unitPrice * quantity
        if ('unitPrice' in updates || 'quantity' in updates) {
          merged.totalPrice = Math.max(0, (merged.unitPrice || 0) * (merged.quantity || 1));
        }
        return merged;
      })
    );
  };

  /**
   * Automatic Product Matching & Price / Stock Auto-Population (Requirements A.2 & B.2)
   */
  const handleProductSelect = (tempId: string, matchedProduct: ProductResponse) => {
    setItems((prev) =>
      prev.map((it) => {
        if (it.tempId !== tempId) return it;
        const unitPrice = matchedProduct.price || 0;
        const qty = it.quantity || 1;
        const isFrameMatch = matchedProduct.productType === 'FRAME';
        return {
          ...it,
          brandName: matchedProduct.brandName,
          productType: matchedProduct.productType,
          brandUniqueNumber: matchedProduct.brandUniqueNumber,
          productIdentification: matchedProduct.productIdentification || `${matchedProduct.brandName} (${matchedProduct.productType})`,
          availableStock: matchedProduct.quantity,
          frameQuantity: isFrameMatch ? matchedProduct.quantity : 0,
          lensQuantity: !isFrameMatch ? matchedProduct.quantity : 0,
          place: matchedProduct.place || '',
          unitPrice,
          totalPrice: unitPrice * qty,
          costPrice: matchedProduct.costPrice || 0,
        };
      })
    );
    toast.success(`Loaded [${matchedProduct.brandUniqueNumber}]: ₹${matchedProduct.price} (${matchedProduct.stockIndicator || 'NEW STOCK'} • ${matchedProduct.quantity} in stock)`);
    setRevealedPlaces((prev) => {
      if (!(tempId in prev)) return prev;
      const next = { ...prev };
      delete next[tempId];
      return next;
    });
  };

  const handleToggleViewPlace = async (item: SaleItemState) => {
    const tempId = item.tempId;
    if (tempId in revealedPlaces) {
      setRevealedPlaces((prev) => {
        const next = { ...prev };
        delete next[tempId];
        return next;
      });
      return;
    }

    const cleanUnique = item.brandUniqueNumber.trim().toUpperCase();
    if (!cleanUnique) {
      setRevealedPlaces((prev) => ({ ...prev, [tempId]: { place: '' } }));
      return;
    }

    // First check live catalog match by Unique Number, then verify dynamically from MongoDB API
    const catalogMatch = catalog.find((c) => c.brandUniqueNumber.toUpperCase() === cleanUnique);
    setRevealedPlaces((prev) => ({
      ...prev,
      [tempId]: { place: catalogMatch?.place || item.place || '', loading: true },
    }));

    try {
      const res = await productApi.getById(cleanUnique);
      const freshPlace = res.data?.data?.place || '';
      setRevealedPlaces((prev) => ({
        ...prev,
        [tempId]: { place: freshPlace, loading: false },
      }));
    } catch {
      setRevealedPlaces((prev) => ({
        ...prev,
        [tempId]: { place: catalogMatch?.place || item.place || '', loading: false },
      }));
    }
  };

  // Computations
  const subtotal = items.reduce((sum, it) => sum + (it.totalPrice || 0), 0);
  const totalCost = items.reduce((sum, it) => sum + ((it.costPrice || 0) * (it.quantity || 1)), 0);
  const numDiscVal = Number(discountValue) || 0;

  let calculatedDiscount = 0;
  if (discountType === 'PERCENTAGE') {
    calculatedDiscount = Math.round((subtotal * numDiscVal) / 100);
  } else if (discountType === 'FIXED') {
    calculatedDiscount = numDiscVal;
  }
  calculatedDiscount = Math.max(0, Math.min(subtotal, calculatedDiscount));

  const finalBillAmount = Math.max(0, subtotal - calculatedDiscount);
  const numAdvance = Number(advanceAmount) || 0;
  const computedRemaining = Math.max(0, finalBillAmount - numAdvance);
  const grossProfit = finalBillAmount - totalCost;
  const profitMargin = finalBillAmount > 0 ? ((grossProfit / finalBillAmount) * 100).toFixed(1) : '0';

  const handleMobileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const digitsOnly = e.target.value.replace(/\D/g, '').slice(0, 10);
    setCustomerMobile(digitsOnly);
  };

  const handleMarkBalanceCleared = async () => {
    if (!id || remainingBalance <= 0) return;
    try {
      setClearingBalance(true);
      const res = await salesApi.clearBalance(id, paymentMethod, 'Marked balance cleared in Order Edit');
      const updated = res.data.data;
      setAdvanceAmount(updated.advanceAmount);
      setRemainingBalance(0);
      toast.success(`Customer balance cleared! ₹${updated.advanceAmount} total payment recorded.`);
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to clear customer balance');
    } finally {
      setClearingBalance(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!stickerNumber || !customerName || !customerMobile || !expectedDeliveryDate) {
      toast.error('Please fill in all mandatory customer & order fields (*)');
      return;
    }

    if (!/^\d{10}$/.test(customerMobile.trim())) {
      toast.error('Customer phone number must be exactly 10 digits (digits only)');
      return;
    }

    // Validate items
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      if (!it.brandName.trim()) {
        toast.error(`Product #${i + 1}: Brand name is required`);
        return;
      }
      if (!it.brandUniqueNumber.trim()) {
        toast.error(`Product #${i + 1}: Brand Unique Number is required`);
        return;
      }
      if (it.quantity < 1) {
        toast.error(`Product #${i + 1}: Quantity must be at least 1`);
        return;
      }
    }

    try {
      setLoading(true);

      const payloadItems: SaleItem[] = items.map((it) => ({
        brandName: it.brandName.trim(),
        productType: it.productType,
        brandUniqueNumber: it.brandUniqueNumber.trim().toUpperCase(),
        productIdentification: it.productIdentification.trim(),
        quantity: it.quantity,
        unitPrice: it.unitPrice,
        totalPrice: it.totalPrice,
        costPrice: isAdmin ? it.costPrice : undefined,
      }));

      // Combined brand name
      const distinctBrands = Array.from(new Set(items.map((it) => it.brandName.trim()))).join(', ');
      const distinctTypes = Array.from(new Set(items.map((it) => it.productType)));
      const combinedType: ProductType = distinctTypes.length === 1 ? distinctTypes[0] : 'UNSPECIFIED';

      const payload: SaleRequest = {
        stickerNumber: stickerNumber.trim().toUpperCase(),
        companyName: distinctBrands || 'Optical',
        productType: combinedType,
        items: payloadItems,
        costPrice: isAdmin ? totalCost : 0,
        originalSellingPrice: subtotal,
        discountType,
        discountValue: numDiscVal,
        advanceAmount: numAdvance,
        paymentMethod,
        expectedDeliveryDate,
        deliveryStatus,
        customerName: customerName.trim(),
        customerMobile: customerMobile.trim(),
        salespersonId: (isAdmin && salespersonId) ? salespersonId : undefined,
      };

      if (isEdit && id) {
        await salesApi.update(id, payload);
        toast.success('Order updated successfully!');
      } else {
        await salesApi.create(payload);
        toast.success(`Order created successfully with ${items.length} product(s)!`);
      }
      navigate('/sales');
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to save order');
    } finally {
      setLoading(false);
    }
  };

  if (initialLoading) {
    return <div className="py-20 flex justify-center"><LoadingSpinner size="lg" /></div>;
  }

  const currentBalanceStatus = (isEdit ? remainingBalance : computedRemaining) === 0
    ? 'CLEARED'
    : (numAdvance > 0 ? 'PARTIAL' : 'PENDING');

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Top Header */}
      <div className="card-premium p-4 flex flex-wrap items-center justify-between gap-3 border-t-4 border-t-[#2563EB]">
        <button
          onClick={() => navigate('/sales')}
          className="btn-secondary py-2 px-3.5 text-xs space-x-2"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Orders List</span>
        </button>
        <div className="flex items-center space-x-2">
          {stickerNumber && <span className="sticker-badge">{stickerNumber}</span>}
          <span className="badge-partial">
            <Sparkles className="w-3 h-3" />
            {isEdit ? 'Editing Customer Order' : 'New Optical Order Entry'}
          </span>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Section 1: Customer Information */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="card-premium p-6"
        >
          <h2 className="text-sm font-black text-[#172554] uppercase tracking-wider mb-5 pb-3 border-b border-[#EEF2F8] flex items-center space-x-2.5">
            <span className="w-8 h-8 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-center text-[#2563EB]">
              <UserCheck className="w-4 h-4" />
            </span>
            <span>Customer & Fulfillment Information</span>
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="label-modern">
                Customer / Patient Full Name <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="e.g. Ramesh Kumar"
                className="input-modern font-bold text-[#172554]"
                required
              />
            </div>

            <div>
              <label className="label-modern">
                Mobile Phone Number (10 digits) <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400 select-none">
                  +91
                </span>
                <input
                  type="text"
                  maxLength={10}
                  value={customerMobile}
                  onChange={handleMobileChange}
                  placeholder="9876543210"
                  className="input-modern pl-11 font-mono font-bold tracking-wider"
                  required
                />
              </div>
            </div>

            <div>
              <label className="label-modern">
                Expected Delivery Date <span className="text-rose-500">*</span>
              </label>
              <input
                type="date"
                value={expectedDeliveryDate}
                onChange={(e) => setExpectedDeliveryDate(e.target.value)}
                className="input-modern font-bold cursor-pointer"
                required
              />
            </div>

            <div>
              <label className="label-modern">Delivery Status</label>
              <select
                value={deliveryStatus}
                onChange={(e) => setDeliveryStatus(e.target.value as any)}
                className="input-modern cursor-pointer font-bold"
              >
                <option value="PENDING">⏳ Pending (In Lab / Fitting)</option>
                <option value="DELIVERED">✅ Delivered to Customer</option>
              </select>
            </div>
          </div>

          {isAdmin && (
            <div className="mt-4 pt-4 border-t border-[#EEF2F8] max-w-sm">
              <label className="label-modern">Assign Order to Sales Executive</label>
              <select
                value={salespersonId}
                onChange={(e) => setSalespersonId(e.target.value)}
                className="input-modern font-bold text-[#172554] cursor-pointer"
              >
                <option value="">Myself (System Administrator)</option>
                {salespersons.map((sp) => (
                  <option key={sp.id} value={sp.id}>
                    {sp.fullName} (@{sp.username})
                  </option>
                ))}
              </select>
            </div>
          )}
        </motion.div>

        {/* Section 2: Multiple Products in One Customer Order (Requirement B.4) */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28, delay: 0.05 }}
          className="card-premium p-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5 pb-3 border-b border-[#EEF2F8]">
            <h2 className="text-sm font-black text-[#172554] uppercase tracking-wider flex items-center space-x-2.5">
              <span className="w-8 h-8 rounded-xl bg-teal-50 border border-teal-200 flex items-center justify-center text-[#0D9488]">
                <Layers className="w-4 h-4" />
              </span>
              <span>Optical Products in This Order ({items.length})</span>
            </h2>

            {/* Add Another Product Button */}
            <motion.button
              type="button"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={handleAddItem}
              className="btn-primary py-2 px-3.5 text-xs flex items-center space-x-1.5 shadow-sm"
            >
              <Plus className="w-4 h-4" />
              <span>Add Another Product (+)</span>
            </motion.button>
          </div>

          <div className="space-y-4">
            {items.map((item, idx) => {
              return (
                <div
                  key={item.tempId}
                  className="p-4 rounded-2xl bg-white border-[1.5px] border-[#D5DFED] shadow-sm hover:border-[#2563EB]/50 transition-all space-y-3.5"
                >
                  <div className="flex items-center justify-between border-b border-[#EEF2F8] pb-2.5">
                    <div className="flex items-center space-x-2">
                      <span className="w-6 h-6 rounded-lg bg-[#172554] text-white text-[11px] font-black flex items-center justify-center">
                        {idx + 1}
                      </span>
                      <span className="text-xs font-black text-[#172554] uppercase tracking-wide">
                        Product #{idx + 1}
                      </span>
                    </div>

                    {items.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveItem(item.tempId)}
                        className="text-xs font-bold text-slate-400 hover:text-rose-600 p-1 flex items-center gap-1 transition-colors"
                        title="Remove product"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Remove</span>
                      </button>
                    )}
                  </div>

                  {/* Product Form Row */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
                    {/* Brand / Model / Variant Combobox (Requirement 8 & 9) */}
                    <div className="lg:col-span-3">
                      <label className="label-modern flex items-center justify-between">
                        <span>Brand / Model Search <span className="text-rose-500">*</span></span>
                        <span className="text-[10px] text-[#2563EB] font-bold">Auto-fills price & stock</span>
                      </label>
                      <ProductCombobox
                        item={item}
                        catalog={catalog}
                        isAdmin={isAdmin}
                        onSelect={(product) => handleProductSelect(item.tempId, product)}
                        onBrandChange={(brand) => updateItemField(item.tempId, { brandName: brand })}
                      />
                    </div>

                    {/* Product Type (Frame / Lens) */}
                    <div>
                      <label className="label-modern">
                        Category <span className="text-rose-500">*</span>
                      </label>
                      <select
                        value={item.productType}
                        onChange={(e) => {
                          const newType = e.target.value as 'FRAME' | 'LENS';
                          const match = catalog.find(
                            (c) => c.brandUniqueNumber.toUpperCase() === item.brandUniqueNumber.trim().toUpperCase() && c.productType === newType
                          );
                          if (match) {
                            handleProductSelect(item.tempId, match);
                          } else {
                            updateItemField(item.tempId, {
                              productType: newType,
                              availableStock: 0,
                              frameQuantity: 0,
                              lensQuantity: 0,
                            });
                          }
                        }}
                        className="input-modern cursor-pointer font-bold text-xs"
                        required
                      >
                        <option value="FRAME">👓 Frame</option>
                        <option value="LENS">🔍 Lens</option>
                      </select>
                    </div>

                    {/* Product Unique Number */}
                    <div>
                      <label className="label-modern">
                        Unique Number <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={item.brandUniqueNumber}
                        onChange={(e) => {
                          const val = e.target.value.toUpperCase();
                          // Look for exact match in catalog to auto-fill price, stock & place
                          const match = catalog.find(
                            (c) => c.brandUniqueNumber.toUpperCase() === val.trim()
                          );
                          if (match) {
                            updateItemField(item.tempId, { brandUniqueNumber: val });
                            handleProductSelect(item.tempId, match);
                          } else {
                            updateItemField(item.tempId, { brandUniqueNumber: val, place: '' });
                            setRevealedPlaces((prev) => {
                              if (!(item.tempId in prev)) return prev;
                              const next = { ...prev };
                              delete next[item.tempId];
                              return next;
                            });
                          }
                        }}
                        placeholder="e.g. 019674"
                        className="input-modern font-mono font-black uppercase text-[#2563EB] text-xs"
                        required
                      />
                    </div>

                    {/* LIVE AVAILABLE STOCK DISPLAY - CATEGORY SPECIFIC */}
                    <div>
                      <label className="text-[11px] font-extrabold text-[#172554] uppercase tracking-wider block mb-1.5 truncate" title={item.productType === 'FRAME' ? 'Available Frames' : 'Available Lens'}>
                        {item.productType === 'FRAME' ? 'Available Frames' : 'Available Lens'}
                      </label>
                      <div className="h-10 px-3 rounded-xl bg-[#EEF2F8] border-[1.5px] border-[#D5DFED] flex items-center justify-between text-xs select-none">
                        <span className="font-mono font-black text-emerald-700">
                          {(() => {
                            const matched = catalog.find((c) => c.brandUniqueNumber.toUpperCase() === item.brandUniqueNumber.trim().toUpperCase());
                            const isMatchCategory = matched && matched.productType === item.productType;
                            const stockCount = isMatchCategory ? matched.quantity : (item.productType === 'FRAME' ? (item.frameQuantity ?? 0) : (item.lensQuantity ?? 0));
                            return stockCount > 0 ? `${stockCount} ${item.productType === 'FRAME' ? 'Frames' : 'Lens'}` : `0 ${item.productType === 'FRAME' ? 'Frames' : 'Lens'}`;
                          })()}
                        </span>
                        <Boxes className="w-3.5 h-3.5 text-slate-400" />
                      </div>
                    </div>
                  </div>

                  {/* Identification and Quantity/Pricing Row */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 pt-1">
                    <div className={isAdmin ? "lg:col-span-4" : "lg:col-span-7"}>
                      <label className="label-modern">Product Identification / Specifications</label>
                      <input
                        type="text"
                        value={item.productIdentification}
                        onChange={(e) => updateItemField(item.tempId, { productIdentification: e.target.value })}
                        placeholder="e.g. Aviator Classic Gold 58mm"
                        className="input-modern text-xs h-10"
                      />
                    </div>

                    {/* Quantity */}
                    <div className="lg:col-span-2">
                      <label className="label-modern">
                        Quantity <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="number"
                        min="1"
                        value={item.quantity}
                        onChange={(e) => updateItemField(item.tempId, { quantity: Math.max(1, parseInt(e.target.value, 10) || 1) })}
                        className="input-modern font-mono font-black text-center text-xs h-10"
                        required
                      />
                    </div>

                    {/* Wholesale Price (₹) - Admin Only */}
                    {isAdmin && (
                      <div className="lg:col-span-3">
                        <label className="label-modern">
                          Wholesale Price (₹)
                        </label>
                        <div className="relative">
                          <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-xs select-none">
                            ₹
                          </span>
                          <input
                            type="number"
                            min="0"
                            value={item.costPrice}
                            onChange={(e) => updateItemField(item.tempId, { costPrice: Math.max(0, parseFloat(e.target.value) || 0) })}
                            placeholder="0"
                            className="input-modern pl-6 font-mono font-black text-slate-800 text-xs h-10"
                          />
                        </div>
                      </div>
                    )}

                    {/* Selling Price (₹) */}
                    <div className="lg:col-span-3">
                      <label className="label-modern">
                        Selling Price (₹) <span className="text-rose-500">*</span>
                      </label>
                      <div className="relative">
                        <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-xs select-none">
                          ₹
                        </span>
                        <input
                          type="number"
                          min="0"
                          value={item.unitPrice}
                          disabled={!isAdmin} // Sales Executives must not change master product prices
                          onChange={(e) => updateItemField(item.tempId, { unitPrice: Math.max(0, parseFloat(e.target.value) || 0) })}
                          placeholder="0"
                          className={`input-modern pl-6 font-mono font-black text-[#2563EB] text-xs h-10 ${!isAdmin ? 'bg-[#EEF2F8] cursor-not-allowed text-slate-700' : ''}`}
                          required
                        />
                        {!isAdmin && (
                          <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[9px] font-black uppercase tracking-wider text-slate-500 bg-white/90 px-1.5 py-0.5 rounded border border-slate-200">
                            Master Price
                          </span>
                        )}
                      </div>
                      {!isAdmin && (
                        <p className="text-[9px] text-slate-400 mt-0.5">Predefined from Master Product Excel</p>
                      )}
                    </div>
                  </div>

                  {/* View Place Action inside middle product section */}
                  <div className="flex flex-wrap items-center gap-2.5 pt-0.5">
                    <button
                      type="button"
                      onClick={() => handleToggleViewPlace(item)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-extrabold bg-[#EEF2F8] hover:bg-blue-50 text-[#172554] hover:text-[#2563EB] border border-[#D5DFED] hover:border-[#2563EB]/40 transition-colors shadow-2xs cursor-pointer"
                    >
                      <MapPin className="w-3 h-3 text-[#2563EB] shrink-0" />
                      <span>View Place</span>
                    </button>

                    {revealedPlaces[item.tempId] && (
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold border select-none ${
                          revealedPlaces[item.tempId].place
                            ? 'bg-indigo-50 text-indigo-800 border-indigo-200'
                            : 'bg-slate-50 text-slate-500 border-slate-200 italic'
                        }`}
                      >
                        <MapPin
                          className={`w-3 h-3 shrink-0 ${
                            revealedPlaces[item.tempId].place ? 'text-indigo-600' : 'text-slate-400'
                          }`}
                        />
                        <span>
                          {revealedPlaces[item.tempId].loading && !revealedPlaces[item.tempId].place
                            ? 'Checking location...'
                            : revealedPlaces[item.tempId].place || 'Location Not Assigned'}
                        </span>
                      </span>
                    )}
                  </div>

                  {/* Line Profit for Admin */}
                  {isAdmin && (
                    <div className="pt-2 border-t border-[#EEF2F8] flex items-center justify-between text-xs">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1">
                        <ShieldCheck className="w-3.5 h-3.5 text-blue-600" />
                        Admin Intelligence
                      </span>
                      <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                        Line Profit: {formatINR(item.totalPrice - ((item.costPrice || 0) * (item.quantity || 1)))}
                      </span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </motion.div>

        {/* Section 3: Pricing, Discount & Final Bill Amount */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28, delay: 0.1 }}
          className="card-premium p-6"
        >
          <h2 className="text-sm font-black text-[#172554] uppercase tracking-wider mb-5 pb-3 border-b border-[#EEF2F8] flex items-center space-x-2.5">
            <span className="w-8 h-8 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-600">
              <IndianRupee className="w-4 h-4" />
            </span>
            <span>Order Summary & Final Bill Calculation</span>
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="label-modern">Combined Products Subtotal (₹)</label>
              <div className="h-10 px-3.5 rounded-xl bg-[#EEF2F8] border-[1.5px] border-[#D5DFED] flex items-center justify-between font-mono font-black text-[#172554]">
                <span>₹{subtotal.toLocaleString('en-IN')}</span>
                <span className="text-[11px] text-slate-500 font-sans font-bold">{items.length} product(s)</span>
              </div>
            </div>

            <div>
              <label className="label-modern">Order Discount Type</label>
              <select
                value={discountType}
                onChange={(e) => setDiscountType(e.target.value as DiscountType)}
                className="input-modern cursor-pointer font-bold"
              >
                <option value="NONE">No Discount</option>
                <option value="PERCENTAGE">Percentage (%)</option>
                <option value="FIXED">Fixed Amount (₹)</option>
              </select>
            </div>

            {discountType !== 'NONE' && (
              <div>
                <label className="label-modern">
                  Discount Value ({discountType === 'PERCENTAGE' ? '%' : '₹'})
                </label>
                <input
                  type="number"
                  min="0"
                  value={discountValue}
                  onChange={(e) => setDiscountValue(e.target.value === '' ? '' : Number(e.target.value))}
                  placeholder="0"
                  className="input-modern font-bold text-amber-600"
                />
              </div>
            )}
          </div>

          {/* Pricing KPI Pills */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-5 pt-4 border-t border-[#D5DFED]">
            <div className="p-3.5 rounded-xl bg-[#EEF2F8]/80 border-[1.5px] border-[#D5DFED]">
              <p className="text-[10px] font-extrabold text-slate-500 uppercase">Discount Deducted</p>
              <p className="text-lg font-black text-amber-600 mt-0.5 tabular-nums">₹{calculatedDiscount}</p>
            </div>

            <div className="p-3.5 rounded-xl bg-blue-50/80 border-[1.5px] border-blue-200">
              <p className="text-[10px] font-extrabold text-blue-700 uppercase">Final Bill Amount</p>
              <p className="text-lg font-black text-[#2563EB] mt-0.5 tabular-nums">{formatINR(finalBillAmount)}</p>
            </div>

            {/* Admin Only: Gross Profit & Profit Margin (Hidden completely for Sales Executive as per Requirement A.2) */}
            {isAdmin ? (
              <>
                <div className="p-3.5 rounded-xl bg-emerald-50/80 border-[1.5px] border-emerald-200">
                  <p className="text-[10px] font-extrabold text-emerald-700 uppercase">Gross Profit</p>
                  <p className="text-lg font-black text-emerald-700 mt-0.5 tabular-nums">{formatINR(grossProfit)}</p>
                </div>
                <div className="p-3.5 rounded-xl bg-teal-50/80 border-[1.5px] border-teal-200">
                  <p className="text-[10px] font-extrabold text-teal-700 uppercase">Profit Margin</p>
                  <p className="text-lg font-black text-[#0D9488] mt-0.5 tabular-nums">{profitMargin}%</p>
                </div>
              </>
            ) : (
              <div className="col-span-2 p-3.5 rounded-xl bg-teal-50/60 border-[1.5px] border-teal-200 flex items-center justify-between">
                <p className="text-xs font-bold text-teal-900">
                  Sri Sai Smart Opticals — Order Guaranteed
                </p>
                <span className="badge-delivered text-[10px]">VERIFIED PRICING</span>
              </div>
            )}
          </div>
        </motion.div>

        {/* Section 4: Payment & Advance Collection */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28, delay: 0.15 }}
          className="card-premium p-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 mb-5 pb-3 border-b border-[#EEF2F8]">
            <h2 className="text-sm font-black text-[#172554] uppercase tracking-wider flex items-center space-x-2.5">
              <span className="w-8 h-8 rounded-xl bg-indigo-50 border border-indigo-200 flex items-center justify-center text-indigo-600">
                <CreditCard className="w-4 h-4" />
              </span>
              <span>Payment Details & Advance Collected</span>
            </h2>

            <div>
              {currentBalanceStatus === 'CLEARED' ? (
                <span className="badge-delivered">Balance Cleared (Fully Paid)</span>
              ) : currentBalanceStatus === 'PARTIAL' ? (
                <span className="badge-partial">Partially Paid</span>
              ) : (
                <span className="badge-overdue">Balance Pending</span>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="label-modern">Advance Collected (₹)</label>
              <input
                type="number"
                min="0"
                value={advanceAmount}
                onChange={(e) => setAdvanceAmount(e.target.value === '' ? '' : Number(e.target.value))}
                placeholder="0"
                className="input-modern font-bold text-emerald-700"
              />
            </div>

            <div>
              <label className="label-modern">Payment Method</label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                className="input-modern cursor-pointer font-bold"
              >
                {PAYMENT_METHODS.map((method) => (
                  <option key={method} value={method}>
                    {method}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="label-modern">Remaining Balance (₹)</label>
              <div
                className={`h-10 px-3.5 rounded-xl border-[1.5px] flex items-center font-mono font-black text-base ${
                  (isEdit ? remainingBalance : computedRemaining) === 0
                    ? 'bg-emerald-50 border-emerald-300 text-emerald-700'
                    : 'bg-rose-50 border-rose-300 text-rose-700'
                }`}
              >
                {formatINR(isEdit ? remainingBalance : computedRemaining)}
              </div>
            </div>
          </div>

          {/* Quick Clear Balance Option in Edit Mode */}
          {isEdit && remainingBalance > 0 && (
            <div className="mt-5 p-3.5 rounded-xl bg-amber-50 border border-amber-200 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center space-x-2">
                <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                <span className="text-xs font-bold text-amber-900">
                  Customer has an outstanding balance of {formatINR(remainingBalance)}.
                </span>
              </div>
              <button
                type="button"
                disabled={clearingBalance}
                onClick={handleMarkBalanceCleared}
                className="px-3.5 py-1.5 rounded-lg text-xs font-black bg-emerald-600 hover:bg-emerald-700 text-white transition-all shadow-xs"
              >
                {clearingBalance ? 'Clearing...' : 'Mark Balance as Cleared (Record Full Payment)'}
              </button>
            </div>
          )}
        </motion.div>

        {/* Submit Actions */}
        <div className="flex items-center justify-end space-x-3 pt-2">
          <button
            type="button"
            onClick={() => navigate('/sales')}
            className="btn-secondary py-2.5 px-6 text-xs font-extrabold"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={loading}
            className="btn-primary py-2.5 px-8 text-xs font-black tracking-wide space-x-2 shadow-lg shadow-blue-600/25"
          >
            <Save className="w-4 h-4" />
            <span>{loading ? 'Saving Order...' : isEdit ? 'Update Customer Order' : 'Complete & Save Order'}</span>
          </button>
        </div>
      </form>
    </div>
  );
};
