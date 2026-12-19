import React, { useState, useEffect, useRef } from 'react';
import { productApi, brandApi } from '../../api/services';
import type { ProductResponse, InventoryLogResponse } from '../../types';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';
import { formatINR } from '../../utils/helpers';
import {
  Package,
  Plus,
  Search,
  Filter,
  Download,
  Upload,
  Edit2,
  Trash2,
  FileSpreadsheet,
  AlertTriangle,
  History,
  X,
  Glasses,
  CheckCircle2,
  Boxes,
  RotateCcw,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';

export const ProductDetails: React.FC = () => {
  const [products, setProducts] = useState<ProductResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [totalElements, setTotalElements] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(0);

  // Filters
  const [search, setSearch] = useState('');
  const [brandFilter, setBrandFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [stockFilter, setStockFilter] = useState('');
  const [availableBrands, setAvailableBrands] = useState<string[]>([]);

  // Add / Edit Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<ProductResponse | null>(null);
  const [formBrand, setFormBrand] = useState('');
  const [formType, setFormType] = useState<'FRAME' | 'LENS'>('FRAME');
  const [formUniqueNumber, setFormUniqueNumber] = useState('');
  const [formIdentification, setFormIdentification] = useState('');
  const [formPrice, setFormPrice] = useState<number | ''>('');
  const [formCostPrice, setFormCostPrice] = useState<number | ''>('');
  const [formQuantity, setFormQuantity] = useState<number | ''>(0);
  const [formThreshold, setFormThreshold] = useState<number | ''>(5);
  const [formBatchType, setFormBatchType] = useState<'NEW STOCK' | 'OLD STOCK'>('NEW STOCK');
  const [formBatchDate, setFormBatchDate] = useState('');
  const [formPlace, setFormPlace] = useState('');
  const [stockAdjustmentNotes, setStockAdjustmentNotes] = useState('');
  const [saving, setSaving] = useState(false);

  // Excel Import Modal
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [importFile, setImportFile] = useState<File | null>(null);
  const [updateStockInExcel, setUpdateStockInExcel] = useState(false);
  const [importing, setImporting] = useState(false);
  const [importErrors, setImportErrors] = useState<any[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Inventory Movement Ledger Modal
  const [isLedgerModalOpen, setIsLedgerModalOpen] = useState(false);
  const [ledgerLogs, setLedgerLogs] = useState<InventoryLogResponse[]>([]);
  const [ledgerLoading, setLedgerLoading] = useState(false);
  const [ledgerProductUnique, setLedgerProductUnique] = useState('');

  const fetchBrands = async () => {
    try {
      const res = await brandApi.getAll();
      setAvailableBrands(res.data.data.map((b) => b.name));
    } catch {
      // fallback
    }
  };

  const fetchProducts = async () => {
    try {
      setLoading(true);
      const res = await productApi.getAll({
        page,
        size: 15,
        search: search.trim() || undefined,
        brandName: brandFilter || undefined,
        productType: typeFilter || undefined,
        stockStatus: stockFilter || undefined,
      });
      setProducts(res.data.data.content);
      setTotalElements(res.data.data.totalElements);
      setTotalPages(res.data.data.totalPages);
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to load products');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBrands();
  }, []);

  useEffect(() => {
    fetchProducts();
  }, [page, brandFilter, typeFilter, stockFilter]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(0);
    fetchProducts();
  };

  const openAddModal = () => {
    setEditingProduct(null);
    setFormBrand('');
    setFormType('FRAME');
    setFormUniqueNumber('');
    setFormIdentification('');
    setFormPrice('');
    setFormCostPrice('');
    setFormQuantity(0);
    setFormThreshold(5);
    setFormBatchType('NEW STOCK');
    setFormBatchDate(new Date().toISOString().split('T')[0]);
    setFormPlace('');
    setStockAdjustmentNotes('');
    setIsModalOpen(true);
  };

  const openEditModal = (p: ProductResponse) => {
    setEditingProduct(p);
    setFormBrand(p.brandName);
    setFormType(p.productType);
    setFormUniqueNumber(p.brandUniqueNumber);
    setFormIdentification(p.productIdentification);
    setFormPrice(p.price);
    setFormCostPrice(p.costPrice || '');
    setFormQuantity(p.quantity);
    setFormThreshold(p.lowStockThreshold ?? 5);
    setFormBatchType((p.stockBatchType as any) || (p.stockIndicator as any) || 'NEW STOCK');
    setFormBatchDate(p.stockBatchDate || (p.createdAt ? p.createdAt.split('T')[0] : ''));
    setFormPlace(p.place || '');
    setStockAdjustmentNotes('');
    setIsModalOpen(true);
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formBrand.trim() || !formUniqueNumber.trim() || formPrice === '') {
      toast.error('Brand Name, Unique Number and Selling Price are required');
      return;
    }

    try {
      setSaving(true);
      const payload: any = {
        brandName: formBrand.trim(),
        productType: formType,
        brandUniqueNumber: formUniqueNumber.trim().toUpperCase(),
        productIdentification: formIdentification.trim(),
        price: Number(formPrice) || 0,
        costPrice: Number(formCostPrice) || 0,
        quantity: Number(formQuantity) || 0,
        lowStockThreshold: Number(formThreshold) || 5,
        stockBatchType: formBatchType,
        stockBatchDate: formBatchDate || undefined,
        place: formPlace.trim(),
        stockAdjustmentNotes: stockAdjustmentNotes.trim() || undefined,
      };

      if (editingProduct) {
        await productApi.update(editingProduct.id, payload);
        toast.success(`Product [${payload.brandUniqueNumber}] updated successfully!`);
      } else {
        await productApi.create(payload);
        toast.success(`Product [${payload.brandUniqueNumber}] created successfully!`);
      }

      setIsModalOpen(false);
      fetchProducts();
      fetchBrands();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to save product');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteProduct = async (p: ProductResponse) => {
    if (!window.confirm(`Are you sure you want to delete [${p.brandUniqueNumber}] ${p.brandName}?`)) {
      return;
    }

    try {
      const res = await productApi.delete(p.id);
      toast.success(res.data.message || 'Product removed');
      fetchProducts();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Delete failed');
    }
  };

  const handleExportExcel = async () => {
    try {
      toast.loading('Preparing master products Excel...', { id: 'export-toast' });
      const res = await productApi.exportExcel();
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `Master_Products_Inventory_${new Date().toISOString().split('T')[0]}.xlsx`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast.success('Master products Excel exported!', { id: 'export-toast' });
    } catch {
      toast.error('Failed to export Excel', { id: 'export-toast' });
    }
  };

  const handleDownloadTemplate = async () => {
    try {
      toast.loading('Downloading template...', { id: 'tpl-toast' });
      const res = await productApi.downloadTemplate();
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'Master_Products_Upload_Template.xlsx');
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast.success('Template downloaded!', { id: 'tpl-toast' });
    } catch {
      toast.error('Failed to download template', { id: 'tpl-toast' });
    }
  };

  const handleImportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!importFile) {
      toast.error('Please select an Excel (.xlsx) file to upload');
      return;
    }

    try {
      setImporting(true);
      setImportErrors([]);
      const res = await productApi.importExcel(importFile, updateStockInExcel);
      const data = res.data.data;
      if (data.errorCount > 0) {
        setImportErrors(data.errors);
        toast(`Imported ${data.successCount} items with ${data.errorCount} error(s). Review below.`);
      } else {
        toast.success(`Successfully imported/updated ${data.successCount} master products!`);
        setIsImportModalOpen(false);
      }
      fetchProducts();
      fetchBrands();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Excel import failed');
    } finally {
      setImporting(false);
    }
  };

  const openLedgerModal = async (uniqueNumber?: string) => {
    setLedgerProductUnique(uniqueNumber || '');
    setIsLedgerModalOpen(true);
    setLedgerLoading(true);
    try {
      const res = await productApi.getInventoryLogs({
        productUniqueNumber: uniqueNumber || undefined,
        size: 50,
      });
      setLedgerLogs(res.data.data.content);
    } catch {
      toast.error('Failed to load inventory logs');
    } finally {
      setLedgerLoading(false);
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Top Banner Header */}
      <motion.div
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        className="card-premium p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 border-t-4 border-t-[#2563EB]"
      >
        <div className="flex items-start space-x-3.5">
          <div className="w-11 h-11 rounded-xl bg-gradient-to-tr from-[#172554] via-[#2563EB] to-[#0D9488] text-white flex items-center justify-center shadow-md shadow-blue-500/25 shrink-0">
            <Package className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-black text-[#172554] tracking-tight">Product Details & Inventory</h1>
              <span className="badge-delivered text-[10px]">
                {totalElements} Active Products
              </span>
            </div>
            <p className="text-xs font-medium text-slate-500 mt-0.5">
              Admin-controlled Master Product Catalog, Predefined Selling Prices & Live Stock Tracking
            </p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => openLedgerModal()}
            className="btn-secondary py-2 px-3 text-xs flex items-center space-x-1.5 text-slate-700 font-extrabold"
          >
            <History className="w-3.5 h-3.5 text-indigo-600" />
            <span>Stock Ledger</span>
          </motion.button>

          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={handleExportExcel}
            className="btn-secondary py-2 px-3 text-xs flex items-center space-x-1.5 text-teal-700 font-extrabold"
          >
            <Download className="w-3.5 h-3.5 text-teal-600" />
            <span>Export Excel</span>
          </motion.button>

          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => {
              setImportFile(null);
              setImportErrors([]);
              setIsImportModalOpen(true);
            }}
            className="btn-secondary py-2 px-3 text-xs flex items-center space-x-1.5 text-[#2563EB] font-extrabold"
          >
            <Upload className="w-3.5 h-3.5 text-[#2563EB]" />
            <span>Import Excel</span>
          </motion.button>

          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={openAddModal}
            className="btn-primary py-2 px-3.5 text-xs flex items-center space-x-1.5 shadow-sm"
          >
            <Plus className="w-4 h-4" />
            <span>Add New Product</span>
          </motion.button>
        </div>
      </motion.div>

      {/* Inventory Quantity Breakdown KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="card-premium p-4 border-l-4 border-l-[#2563EB]">
          <p className="text-[10px] font-black text-slate-500 uppercase tracking-wider">Total Quantity</p>
          <p className="text-xl font-black text-[#172554] mt-1 font-mono">
            {products.reduce((sum, p) => sum + (p.quantity || 0), 0)}
          </p>
          <p className="text-[10px] font-bold text-[#2563EB] mt-0.5">All Optical Stock</p>
        </div>

        <div className="card-premium p-4 border-l-4 border-l-blue-600">
          <p className="text-[10px] font-black text-slate-500 uppercase tracking-wider">Frames</p>
          <p className="text-xl font-black text-blue-700 mt-1 font-mono">
            {products.reduce((sum, p) => sum + (p.productType === 'FRAME' ? (p.frameQuantity ?? p.quantity ?? 0) : 0), 0)}
          </p>
          <p className="text-[10px] font-bold text-blue-600 mt-0.5">Available Eyewear Frames</p>
        </div>

        <div className="card-premium p-4 border-l-4 border-l-teal-600">
          <p className="text-[10px] font-black text-slate-500 uppercase tracking-wider">Lens</p>
          <p className="text-xl font-black text-teal-700 mt-1 font-mono">
            {products.reduce((sum, p) => sum + (p.productType === 'LENS' ? (p.lensQuantity ?? p.quantity ?? 0) : 0), 0)}
          </p>
          <p className="text-[10px] font-bold text-teal-600 mt-0.5">Available Optical Lenses</p>
        </div>

        <div className="card-premium p-4 border-l-4 border-l-amber-500">
          <p className="text-[10px] font-black text-slate-500 uppercase tracking-wider">Low Stock / Reorder</p>
          <p className="text-xl font-black text-amber-600 mt-1 font-mono">
            {products.filter((p) => p.quantity <= (p.lowStockThreshold ?? 5)).length}
          </p>
          <p className="text-[10px] font-bold text-amber-600 mt-0.5">Below Threshold (&le; 5)</p>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="card-premium p-4 flex flex-wrap items-center justify-between gap-3">
        <form onSubmit={handleSearchSubmit} className="flex-1 min-w-[260px] relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by Brand Name, Unique Number (e.g. 019674), Product Identification..."
            className="input-modern pl-9 pr-20 text-xs font-semibold"
          />
          <button
            type="submit"
            className="absolute right-1.5 top-1/2 -translate-y-1/2 px-3 py-1.5 bg-[#2563EB] text-white rounded-lg text-[11px] font-bold hover:bg-blue-700 transition-colors"
          >
            Search
          </button>
        </form>

        <div className="flex flex-wrap items-center gap-2">
          {/* Brand Filter */}
          <select
            value={brandFilter}
            onChange={(e) => {
              setBrandFilter(e.target.value);
              setPage(0);
            }}
            className="input-modern py-1.5 px-2.5 text-xs font-bold text-[#172554] cursor-pointer w-auto"
          >
            <option value="">All Brands</option>
            {availableBrands.map((b) => (
              <option key={b} value={b}>{b}</option>
            ))}
          </select>

          {/* Product Type Filter */}
          <select
            value={typeFilter}
            onChange={(e) => {
              setTypeFilter(e.target.value);
              setPage(0);
            }}
            className="input-modern py-1.5 px-2.5 text-xs font-bold text-[#172554] cursor-pointer w-auto"
          >
            <option value="">All Types (Frame & Lens)</option>
            <option value="FRAME">👓 Frames Only</option>
            <option value="LENS">🔍 Lenses Only</option>
          </select>

          {/* Stock Status Filter */}
          <select
            value={stockFilter}
            onChange={(e) => {
              setStockFilter(e.target.value);
              setPage(0);
            }}
            className="input-modern py-1.5 px-2.5 text-xs font-bold text-[#172554] cursor-pointer w-auto"
          >
            <option value="">All Stock Statuses</option>
            <option value="IN_STOCK">🟢 In Stock (&gt; 5)</option>
            <option value="LOW_STOCK">🟡 Low Stock (1 - 5)</option>
            <option value="OUT_OF_STOCK">🔴 Out of Stock (0)</option>
          </select>

          {(search || brandFilter || typeFilter || stockFilter) && (
            <button
              onClick={() => {
                setSearch('');
                setBrandFilter('');
                setTypeFilter('');
                setStockFilter('');
                setPage(0);
              }}
              className="p-2 text-xs font-bold text-slate-500 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition-colors flex items-center gap-1"
              title="Reset Filters"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
          )}
        </div>
      </div>

      {/* Products Table */}
      <div className="card-premium overflow-hidden">
        {loading ? (
          <div className="py-24 flex justify-center">
            <LoadingSpinner size="lg" />
          </div>
        ) : products.length === 0 ? (
          <div className="py-16 text-center space-y-3">
            <Boxes className="w-12 h-12 text-slate-300 mx-auto" />
            <p className="text-sm font-bold text-slate-600">No products match your search/filter criteria</p>
            <button onClick={openAddModal} className="btn-primary py-2 px-4 text-xs font-bold inline-flex items-center gap-1.5">
              <Plus className="w-4 h-4" />
              <span>Add Your First Master Product</span>
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#172554] text-white text-[11px] font-black uppercase tracking-wider">
                  <th className="py-3 px-3.5">Unique Number</th>
                  <th className="py-3 px-3.5">Company Name</th>
                  <th className="py-3 px-3.5 text-center">Frames</th>
                  <th className="py-3 px-3.5 text-center">Lenses</th>
                  <th className="py-3 px-3.5 text-center">Quantity</th>
                  <th className="py-3 px-3.5">Product Identification</th>
                  <th className="py-3 px-3.5">Place</th>
                  <th className="py-3 px-3.5 text-center">Status</th>
                  <th className="py-3 px-3.5 text-right">Selling Price (₹)</th>
                  <th className="py-3 px-3.5 text-right">Wholesale Cost (₹)</th>
                  <th className="py-3 px-3.5 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D5DFED] text-xs font-semibold text-[#172554]">
                {products.map((p) => {
                  const isOutOfStock = p.quantity <= 0;
                  const isLowStock = p.quantity > 0 && p.quantity <= (p.lowStockThreshold ?? 5);
                  const isFrame = p.productType === 'FRAME';

                  return (
                    <tr key={p.id} className="hover:bg-blue-50/40 transition-colors">
                      <td className="py-3 px-3.5 font-mono font-black text-[#2563EB]">
                        <div>{p.brandUniqueNumber}</div>
                      </td>
                      <td className="py-3 px-3.5 font-bold text-navy">
                        {p.brandName}
                      </td>
                      <td className="py-3 px-3.5 text-center">
                        {isFrame ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-black bg-blue-50 text-blue-700 border border-blue-200">
                            Frames
                          </span>
                        ) : (
                          <span className="text-slate-400 font-bold">-</span>
                        )}
                      </td>
                      <td className="py-3 px-3.5 text-center">
                        {!isFrame ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-black bg-teal-50 text-teal-700 border border-teal-200">
                            Lenses
                          </span>
                        ) : (
                          <span className="text-slate-400 font-bold">-</span>
                        )}
                      </td>
                      <td className="py-3 px-3.5 text-center font-mono font-black text-sm text-[#2563EB]">
                        {p.quantity}
                      </td>
                      <td className="py-3 px-3.5 text-slate-600 max-w-xs" title={p.productIdentification}>
                        <div className="truncate font-semibold">{p.productIdentification || '—'}</div>
                      </td>
                      <td className="py-3 px-3.5">
                        {p.place ? (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
                            {p.place}
                          </span>
                        ) : (
                          <span className="text-[11px] text-slate-400 italic">Location Not Assigned</span>
                        )}
                      </td>
                      <td className="py-3 px-3.5 text-center">
                        <div className="flex flex-col items-center gap-1">
                          {isOutOfStock ? (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-black bg-rose-50 text-rose-700 border border-rose-200">
                              Out of Stock
                            </span>
                          ) : isLowStock ? (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-black bg-amber-50 text-amber-700 border border-amber-200">
                              Low Stock
                            </span>
                          ) : (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-50 text-emerald-700 border border-emerald-200">
                              In Stock
                            </span>
                          )}
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded-full text-[9px] font-black tracking-wider uppercase shadow-2xs ${p.stockIndicator === 'OLD STOCK'
                              ? 'bg-amber-100 text-amber-900 border border-amber-300'
                              : 'bg-blue-100 text-[#172554] border border-blue-300'
                              }`}
                            title={`Batch Date: ${p.stockBatchDate || 'Initial'}`}
                          >
                            {p.stockIndicator || 'NEW STOCK'}
                          </span>
                        </div>
                      </td>
                      <td className="py-3 px-3.5 text-right font-mono font-extrabold text-[#2563EB]">
                        {formatINR(p.price)}
                      </td>
                      <td className="py-3 px-3.5 text-right font-mono text-slate-500">
                        {p.costPrice ? formatINR(p.costPrice) : '—'}
                      </td>
                      <td className="py-3 px-3.5 text-center">
                        <div className="flex items-center justify-center space-x-1.5">
                          <button
                            onClick={() => openLedgerModal(p.brandUniqueNumber)}
                            className="p-1.5 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                            title="View Stock Movement Ledger"
                          >
                            <History className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => openEditModal(p)}
                            className="p-1.5 text-slate-500 hover:text-[#2563EB] hover:bg-blue-50 rounded-lg transition-colors"
                            title="Edit Product & Prices"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleDeleteProduct(p)}
                            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                            title="Delete Product"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="p-3.5 border-t border-[#D5DFED] bg-[#EEF2F8]/40 flex items-center justify-between text-xs font-bold text-slate-600">
            <span>
              Showing Page {page + 1} of {totalPages} ({totalElements} total products)
            </span>
            <div className="flex items-center space-x-2">
              <button
                disabled={page === 0}
                onClick={() => setPage((prev) => Math.max(0, prev - 1))}
                className="btn-secondary py-1.5 px-3 text-xs disabled:opacity-50"
              >
                Previous
              </button>
              <button
                disabled={page >= totalPages - 1}
                onClick={() => setPage((prev) => prev + 1)}
                className="btn-secondary py-1.5 px-3 text-xs disabled:opacity-50"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Add / Edit Product Modal */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0F172A]/60 backdrop-blur-xs">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-2xl shadow-2xl border-[1.5px] border-[#D5DFED] w-full max-w-xl overflow-hidden"
            >
              <div className="p-4 bg-[#172554] text-white flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <Package className="w-4 h-4 text-cyan-300" />
                  <h3 className="text-sm font-black uppercase tracking-wider">
                    {editingProduct ? `Edit Product: ${editingProduct.brandUniqueNumber}` : 'Add Master Product'}
                  </h3>
                </div>
                <button onClick={() => setIsModalOpen(false)} className="text-slate-300 hover:text-white p-1">
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleSaveProduct} className="p-5 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="label-modern">
                      Brand Name <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={formBrand}
                      onChange={(e) => setFormBrand(e.target.value)}
                      placeholder="e.g. Ray-Ban, Essilor"
                      className="input-modern font-bold text-navy"
                      required
                    />
                  </div>

                  <div>
                    <label className="label-modern">
                      Product Type <span className="text-rose-500">*</span>
                    </label>
                    <select
                      value={formType}
                      onChange={(e) => setFormType(e.target.value as any)}
                      className="input-modern font-bold text-navy cursor-pointer"
                      required
                    >
                      <option value="FRAME">👓 Frame</option>
                      <option value="LENS">🔍 Lens</option>
                    </select>
                  </div>

                  <div>
                    <label className="label-modern">
                      Unique Number <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={formUniqueNumber}
                      onChange={(e) => setFormUniqueNumber(e.target.value.toUpperCase())}
                      placeholder="e.g. 019674, RB101, ES205"
                      className="input-modern font-mono font-black uppercase text-[#2563EB]"
                      required
                    />
                  </div>

                  <div>
                    <label className="label-modern">
                      Predefined Selling Price (₹) <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={formPrice}
                      onChange={(e) => setFormPrice(e.target.value === '' ? '' : Number(e.target.value))}
                      placeholder="e.g. 2500"
                      className="input-modern font-mono font-black text-[#2563EB]"
                      required
                    />
                  </div>

                  <div>
                    <label className="label-modern">Wholesale Cost Price (₹) [Confidential]</label>
                    <input
                      type="number"
                      min="0"
                      value={formCostPrice}
                      onChange={(e) => setFormCostPrice(e.target.value === '' ? '' : Number(e.target.value))}
                      placeholder="e.g. 1600"
                      className="input-modern font-mono font-bold text-slate-600"
                    />
                  </div>

                  <div>
                    <label className="label-modern">
                      Available Stock Quantity <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={formQuantity}
                      onChange={(e) => setFormQuantity(e.target.value === '' ? '' : Number(e.target.value))}
                      placeholder="e.g. 15"
                      className="input-modern font-mono font-bold text-emerald-700"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="label-modern">Product Identification (Model Number / Description)</label>
                  <input
                    type="text"
                    value={formIdentification}
                    onChange={(e) => setFormIdentification(e.target.value)}
                    placeholder="e.g. M-259416-2250, RB Classic, Crizal Prevencia"
                    className="input-modern text-xs font-semibold"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="label-modern">Stock Batch Classification</label>
                    <select
                      value={formBatchType}
                      onChange={(e) => setFormBatchType(e.target.value as any)}
                      className="input-modern font-bold text-navy cursor-pointer text-xs"
                    >
                      <option value="NEW STOCK">✨ NEW STOCK (Latest Stock Batch)</option>
                      <option value="OLD STOCK">📦 OLD STOCK (Previous Stock Batch)</option>
                    </select>
                  </div>

                  <div>
                    <label className="label-modern">Stock Batch Date</label>
                    <input
                      type="date"
                      value={formBatchDate}
                      onChange={(e) => setFormBatchDate(e.target.value)}
                      className="input-modern font-mono text-xs font-bold"
                    />
                  </div>
                </div>

                <div>
                  <label className="label-modern">Place (Physical Storage Location)</label>
                  <input
                    type="text"
                    value={formPlace}
                    onChange={(e) => setFormPlace(e.target.value)}
                    placeholder="e.g. Cupboard, Rekha, Store Room, Shelf A"
                    className="input-modern text-xs font-semibold"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="label-modern">Low-Stock Alert Threshold</label>
                    <input
                      type="number"
                      min="1"
                      value={formThreshold}
                      onChange={(e) => setFormThreshold(e.target.value === '' ? '' : Number(e.target.value))}
                      placeholder="Default: 5"
                      className="input-modern font-bold text-amber-600"
                    />
                  </div>

                  {editingProduct && (
                    <div>
                      <label className="label-modern">Stock Adjustment Notes</label>
                      <input
                        type="text"
                        value={stockAdjustmentNotes}
                        onChange={(e) => setStockAdjustmentNotes(e.target.value)}
                        placeholder="e.g. Physical stock count check"
                        className="input-modern text-xs"
                      />
                    </div>
                  )}
                </div>

                <div className="pt-3 border-t border-[#D5DFED] flex items-center justify-end space-x-2">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="btn-secondary py-2 px-4 text-xs"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="btn-primary py-2 px-5 text-xs font-bold"
                  >
                    {saving ? 'Saving...' : editingProduct ? 'Save Product Changes' : 'Create Master Product'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Excel Import Modal */}
      <AnimatePresence>
        {isImportModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0F172A]/60 backdrop-blur-xs">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-2xl shadow-2xl border-[1.5px] border-[#D5DFED] w-full max-w-lg overflow-hidden"
            >
              <div className="p-4 bg-[#172554] text-white flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <FileSpreadsheet className="w-4 h-4 text-teal-300" />
                  <h3 className="text-sm font-black uppercase tracking-wider">
                    Master Product Excel Import
                  </h3>
                </div>
                <button onClick={() => setIsImportModalOpen(false)} className="text-slate-300 hover:text-white p-1">
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleImportSubmit} className="p-5 space-y-4">
                <div className="p-3 bg-blue-50 border border-blue-200 rounded-xl text-xs space-y-1.5 text-[#172554]">
                  <p className="font-extrabold flex items-center gap-1.5 text-[#2563EB]">
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    <span>Expected Master Product Excel Columns:</span>
                  </p>
                  <p className="font-mono text-[11px] text-slate-700 pl-5">
                    Unique Number | Company Name | Frames | Lenses | Quantity | Cost Price | Original Selling Price | Place
                  </p>
                  <p className="text-[11px] text-slate-500 pl-5">
                    Rules: Specify <strong>Frames</strong> and <strong>-</strong> for Frames; or <strong>-</strong> and <strong>Lenses</strong> for Lenses. Never populate both.
                  </p>
                  <div className="pt-1.5 pl-5">
                    <button
                      type="button"
                      onClick={handleDownloadTemplate}
                      className="text-xs font-bold text-[#2563EB] hover:underline flex items-center gap-1"
                    >
                      <Download className="w-3 h-3" />
                      <span>Download Pre-styled Master Template (.xlsx)</span>
                    </button>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="label-modern">Select Excel (.xlsx) File</label>
                  <input
                    type="file"
                    ref={fileInputRef}
                    accept=".xlsx, application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                    onChange={(e) => setImportFile(e.target.files?.[0] || null)}
                    className="input-modern py-2 text-xs file:mr-3 file:py-1 file:px-2.5 file:rounded-md file:border-0 file:text-xs file:font-bold file:bg-[#2563EB] file:text-white hover:file:bg-blue-700 cursor-pointer"
                  />
                </div>

                {/* Requirement B.1: Clearly distinguish between updating product details vs stock quantities */}
                <div className="p-3.5 rounded-xl border-[1.5px] border-[#D5DFED] bg-[#EEF2F8]/60 space-y-2">
                  <div className="flex items-center space-x-2">
                    <input
                      type="checkbox"
                      id="updateStockCheckbox"
                      checked={updateStockInExcel}
                      onChange={(e) => setUpdateStockInExcel(e.target.checked)}
                      className="w-4 h-4 text-[#2563EB] rounded cursor-pointer"
                    />
                    <label htmlFor="updateStockCheckbox" className="text-xs font-extrabold text-[#172554] cursor-pointer">
                      Also overwrite existing stock quantities from this sheet
                    </label>
                  </div>
                  <p className="text-[11px] text-slate-500 pl-6">
                    {updateStockInExcel
                      ? '⚠️ Stock quantities in MongoDB will be updated to match the sheet numbers.'
                      : '🛡️ Safe Mode: Only product details and predefined selling prices will be updated. Current inventory stock counts will be strictly preserved.'}
                  </p>
                </div>

                {importErrors.length > 0 && (
                  <div className="p-3 max-h-36 overflow-y-auto bg-rose-50 border border-rose-200 rounded-xl text-[11px] text-rose-700 space-y-1">
                    <p className="font-bold flex items-center gap-1">
                      <AlertTriangle className="w-3.5 h-3.5 text-rose-600" />
                      <span>Validation Errors ({importErrors.length}):</span>
                    </p>
                    {importErrors.map((err, idx) => (
                      <p key={idx}>
                        Row {err.rowNumber}: <span className="font-bold">{err.field}</span> — {err.error}
                      </p>
                    ))}
                  </div>
                )}

                <div className="pt-3 border-t border-[#D5DFED] flex items-center justify-end space-x-2">
                  <button
                    type="button"
                    onClick={() => setIsImportModalOpen(false)}
                    className="btn-secondary py-2 px-4 text-xs"
                  >
                    Close
                  </button>
                  <button
                    type="submit"
                    disabled={importing || !importFile}
                    className="btn-primary py-2 px-5 text-xs font-bold"
                  >
                    {importing ? 'Processing Sheet...' : 'Upload & Import Master Excel'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Inventory Movement Ledger Modal */}
      <AnimatePresence>
        {isLedgerModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0F172A]/60 backdrop-blur-xs">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-2xl shadow-2xl border-[1.5px] border-[#D5DFED] w-full max-w-3xl overflow-hidden flex flex-col max-h-[85vh]"
            >
              <div className="p-4 bg-[#172554] text-white flex items-center justify-between shrink-0">
                <div className="flex items-center space-x-2">
                  <History className="w-4 h-4 text-amber-300" />
                  <h3 className="text-sm font-black uppercase tracking-wider">
                    Inventory Movement History / Stock Ledger
                    {ledgerProductUnique ? ` — [${ledgerProductUnique}]` : ''}
                  </h3>
                </div>
                <button onClick={() => setIsLedgerModalOpen(false)} className="text-slate-300 hover:text-white p-1">
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-4 overflow-y-auto flex-1">
                {ledgerLoading ? (
                  <div className="py-16 flex justify-center">
                    <LoadingSpinner size="md" />
                  </div>
                ) : ledgerLogs.length === 0 ? (
                  <div className="py-12 text-center text-xs font-semibold text-slate-500">
                    No stock movements recorded yet.
                  </div>
                ) : (
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-[#EEF2F8] text-[#172554] font-black uppercase text-[10px] tracking-wider border-b border-[#D5DFED]">
                        <th className="py-2.5 px-3">Date & Time</th>
                        <th className="py-2.5 px-3">Product #</th>
                        <th className="py-2.5 px-3">Movement Type</th>
                        <th className="py-2.5 px-3 text-right">Change</th>
                        <th className="py-2.5 px-3 text-right">Balance</th>
                        <th className="py-2.5 px-3">Order / Invoice Ref</th>
                        <th className="py-2.5 px-3">Notes</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#D5DFED] font-semibold text-[#172554]">
                      {ledgerLogs.map((l) => {
                        const isDeduction = l.quantity < 0;
                        return (
                          <tr key={l.id} className="hover:bg-blue-50/30">
                            <td className="py-2 px-3 text-slate-500 font-mono text-[11px]">
                              {l.date} {l.time}
                            </td>
                            <td className="py-2 px-3 font-mono font-bold text-[#2563EB]">
                              {l.productUniqueNumber}
                            </td>
                            <td className="py-2 px-3 font-bold">
                              <span
                                className={`inline-block px-2 py-0.5 rounded text-[10px] font-black uppercase ${l.movementType === 'CUSTOMER_DELIVERED'
                                  ? 'bg-rose-50 text-rose-700'
                                  : l.movementType === 'SUPPLIER_RECEIVED'
                                    ? 'bg-emerald-50 text-emerald-700'
                                    : l.movementType === 'DELIVERY_REVERSED'
                                      ? 'bg-amber-50 text-amber-700'
                                      : 'bg-blue-50 text-blue-700'
                                  }`}
                              >
                                {l.movementType.replace('_', ' ')}
                              </span>
                            </td>
                            <td className={`py-2 px-3 text-right font-mono font-black ${isDeduction ? 'text-rose-600' : 'text-emerald-600'}`}>
                              {l.quantity > 0 ? `+${l.quantity}` : l.quantity}
                            </td>
                            <td className="py-2 px-3 text-right font-mono font-bold text-navy">
                              {l.newStock} units
                            </td>
                            <td className="py-2 px-3 font-mono text-[11px] text-slate-600">
                              {l.referenceOrderNumber || l.referenceInvoiceNumber || '—'}
                            </td>
                            <td className="py-2 px-3 text-slate-500 max-w-xs truncate" title={l.notes}>
                              {l.notes || '—'}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                )}
              </div>

              <div className="p-3 bg-[#EEF2F8] border-t border-[#D5DFED] flex justify-end shrink-0">
                <button
                  type="button"
                  onClick={() => setIsLedgerModalOpen(false)}
                  className="btn-secondary py-1.5 px-4 text-xs"
                >
                  Close
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
