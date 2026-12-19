import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { supplierApi, brandApi } from '../../api/services';
import type {
  SupplierResponse,
  SupplierInvoiceResponse,
  SupplierStatsResponse,
  SupplierProfileResponse,
  SupplierDocumentResponse,
  SupplierProductItemResponse,
} from '../../types';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';
import { formatINR, formatDate } from '../../utils/helpers';
import { downloadSupplierReceiptPdf } from '../../utils/receiptGenerator';
import {
  Truck,
  Plus,
  Search,
  Filter,
  Download,
  Calendar,
  CheckCircle2,
  AlertCircle,
  FileText,
  DollarSign,
  Layers,
  History,
  X,
  Printer,
  ChevronRight,
  ExternalLink,
  PlusCircle,
  CreditCard,
  Building,
  RotateCcw,
  Package,
  FileUp,
  Trash2,
  Eye,
  Edit2,
  UserPlus,
  Upload,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';

export const SupplierDashboard: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const currentTab = searchParams.get('tab') || 'details';

  const [stats, setStats] = useState<SupplierStatsResponse | null>(null);
  const [invoices, setInvoices] = useState<SupplierInvoiceResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [statsLoading, setStatsLoading] = useState(false);
  const [totalElements, setTotalElements] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(0);

  // Date Presets for Dashboard Metrics
  const [datePreset, setDatePreset] = useState('all');
  const [statsDateFrom, setStatsDateFrom] = useState('');
  const [statsDateTo, setStatsDateTo] = useState('');

  // Invoice & Product Filters (Requirement 1 & 5)
  const [search, setSearch] = useState(''); // Strict Supplier Name search
  const [supplierFilter, setSupplierFilter] = useState('');
  const [brandFilter, setBrandFilter] = useState('');
  const [identificationFilter, setIdentificationFilter] = useState('');
  const [invoiceNumberFilter, setInvoiceNumberFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [filterDateFrom, setFilterDateFrom] = useState('');
  const [filterDateTo, setFilterDateTo] = useState('');
  const [paymentStatusFilter, setPaymentStatusFilter] = useState('');
  const [suppliersList, setSuppliersList] = useState<SupplierResponse[]>([]);
  const [brandsList, setBrandsList] = useState<string[]>([]);

  // Supplier Details Add/Edit Modal (Requirement 1)
  const [isSupplierModalOpen, setIsSupplierModalOpen] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState<SupplierResponse | null>(null);
  const [supplierFormName, setSupplierFormName] = useState('');
  const [supplierFormContactPerson, setSupplierFormContactPerson] = useState('');
  const [supplierFormMobile, setSupplierFormMobile] = useState('');
  const [supplierFormEmail, setSupplierFormEmail] = useState('');
  const [supplierFormAddress, setSupplierFormAddress] = useState('');
  const [savingSupplier, setSavingSupplier] = useState(false);

  // Supplier Products (Requirement 1 & 4)
  const [supplierProductsList, setSupplierProductsList] = useState<SupplierProductItemResponse[]>([]);
  const [loadingSupplierProducts, setLoadingSupplierProducts] = useState(false);

  // Manual Purchase Entry Modal (Requirements 7 & 8)
  const [isEntryModalOpen, setIsEntryModalOpen] = useState(false);
  const [editingInvoiceId, setEditingInvoiceId] = useState<string | null>(null);
  const [savingInvoice, setSavingInvoice] = useState(false);
  const [entrySupplierName, setEntrySupplierName] = useState('');
  const [entryContactPerson, setEntryContactPerson] = useState('');
  const [entryMobileNumber, setEntryMobileNumber] = useState('');
  const [entryInvoiceNumber, setEntryInvoiceNumber] = useState('');
  const [entryInvoiceDate, setEntryInvoiceDate] = useState(new Date().toISOString().split('T')[0]);
  const [entryInvoiceTime, setEntryInvoiceTime] = useState('11:00 AM');
  const [entryProducts, setEntryProducts] = useState<any[]>([
    {
      brandName: '',
      brandUniqueNumber: '',
      productType: 'FRAME',
      productIdentification: '',
      quantity: 1,
      price: '',
    },
  ]);
  const [entryNetPrice, setEntryNetPrice] = useState<number | ''>('');
  const [entryAdvanceAmount, setEntryAdvanceAmount] = useState<number | ''>(0);
  const [entryPaymentType, setEntryPaymentType] = useState('Bank Transfer');
  const [entryReferenceNumber, setEntryReferenceNumber] = useState('');
  const [entryNotes, setEntryNotes] = useState('');

  // Import Invoices Excel State
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [importFile, setImportFile] = useState<File | null>(null);
  const [importingExcel, setImportingExcel] = useState(false);

  // Supplier PDF Documents Archive State (Requirement 2)
  const [isPdfModalOpen, setIsPdfModalOpen] = useState(false);
  const [uploadingPdf, setUploadingPdf] = useState(false);
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [pdfSupplierName, setPdfSupplierName] = useState('');
  const [pdfInvoiceNumber, setPdfInvoiceNumber] = useState('');
  const [pdfDocumentDate, setPdfDocumentDate] = useState(new Date().toISOString().split('T')[0]);
  const [pdfDocumentType, setPdfDocumentType] = useState<'INVOICE' | 'QUOTATION'>('INVOICE');
  const [pdfNotes, setPdfNotes] = useState('');

  // Repository state
  const [documentsList, setDocumentsList] = useState<SupplierDocumentResponse[]>([]);
  const [documentsLoading, setDocumentsLoading] = useState(false);
  const [docSearch, setDocSearch] = useState('');
  const [docTypeFilter, setDocTypeFilter] = useState('');
  const [docDateFrom, setDocDateFrom] = useState('');
  const [docDateTo, setDocDateTo] = useState('');

  // Payment Recording & Mark as Clear Modal
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [selectedInvoiceForPayment, setSelectedInvoiceForPayment] = useState<SupplierInvoiceResponse | null>(null);
  const [paymentAmount, setPaymentAmount] = useState<number | ''>('');
  const [paymentMethod, setPaymentMethod] = useState('Bank Transfer');
  const [paymentRefNumber, setPaymentRefNumber] = useState('');
  const [paymentNotes, setPaymentNotes] = useState('');
  const [submittingPayment, setSubmittingPayment] = useState(false);

  // Supplier Profile & History Modal
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [supplierProfileData, setSupplierProfileData] = useState<SupplierProfileResponse | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);

  // Receipt Modal / Action
  const [isReceiptModalOpen, setIsReceiptModalOpen] = useState(false);
  const [activeReceiptData, setActiveReceiptData] = useState<any>(null);

  const openNewPurchaseEntry = () => {
    setEditingInvoiceId(null);
    setEntryInvoiceNumber('');
    setEntrySupplierName('');
    setEntryContactPerson('');
    setEntryMobileNumber('');
    setEntryInvoiceDate(new Date().toISOString().split('T')[0]);
    setEntryInvoiceTime('11:00 AM');
    setEntryNetPrice('');
    setEntryAdvanceAmount(0);
    setEntryReferenceNumber('');
    setEntryNotes('');
    setEntryProducts([
      {
        brandName: '',
        brandUniqueNumber: '',
        productType: 'FRAME',
        productIdentification: '',
        quantity: 1,
        price: '',
      },
    ]);
    setIsEntryModalOpen(true);
  };

  const handleOpenEditInvoice = (inv: SupplierInvoiceResponse) => {
    setEditingInvoiceId(inv.id);
    setEntrySupplierName(inv.supplierName || '');
    setEntryContactPerson(inv.contactPerson || '');
    setEntryMobileNumber(inv.mobileNumber || '');
    setEntryInvoiceNumber(inv.invoiceNumber || '');
    setEntryInvoiceDate(inv.invoiceDate || new Date().toISOString().split('T')[0]);
    setEntryInvoiceTime(inv.invoiceTime || '11:00 AM');
    if (inv.products && inv.products.length > 0) {
      setEntryProducts(
        inv.products.map((p) => ({
          brandName: p.brandName || '',
          brandUniqueNumber: p.brandUniqueNumber || '',
          productType: p.productType || 'FRAME',
          productIdentification: p.productIdentification || '',
          quantity: p.quantity || 1,
          price: p.unitCost !== undefined ? p.unitCost : ((p as any).price || ''),
        }))
      );
    } else {
      setEntryProducts([
        {
          brandName: '',
          brandUniqueNumber: '',
          productType: 'FRAME',
          productIdentification: '',
          quantity: 1,
          price: '',
        },
      ]);
    }
    setEntryNetPrice(inv.netPrice !== undefined ? inv.netPrice : '');
    setEntryAdvanceAmount(inv.advanceAmount !== undefined ? inv.advanceAmount : 0);
    setEntryPaymentType(inv.paymentType || 'Bank Transfer');
    setEntryReferenceNumber(inv.paymentHistory?.[0]?.referenceNumber || '');
    setEntryNotes(inv.notes || '');
    setIsEntryModalOpen(true);
  };

  const closeEntryModal = () => {
    setIsEntryModalOpen(false);
    setEditingInvoiceId(null);
    if (searchParams.get('action') || searchParams.get('tab') === 'purchase') {
      const newParams = new URLSearchParams(searchParams);
      newParams.delete('action');
      if (newParams.get('tab') === 'purchase') {
        newParams.delete('tab');
      }
      setSearchParams(newParams, { replace: true });
    }
  };

  // Open modal if action=new or tab=purchase from sidebar (Requirement 7)
  useEffect(() => {
    const action = searchParams.get('action');
    const tab = searchParams.get('tab');
    if (action === 'new' || tab === 'purchase') {
      openNewPurchaseEntry();
    }
  }, [searchParams]);

  // Fetch KPI Stats with Date Range
  const fetchStats = async () => {
    try {
      setStatsLoading(true);
      const res = await supplierApi.getStats({
        dateFrom: statsDateFrom || undefined,
        dateTo: statsDateTo || undefined,
      });
      setStats(res.data.data);
    } catch {
      toast.error('Failed to load supplier statistics');
    } finally {
      setStatsLoading(false);
    }
  };

  // Fetch Invoices
  const fetchInvoices = async () => {
    try {
      setLoading(true);
      const res = await supplierApi.getInvoices({
        page,
        size: 30,
        search: search.trim() || undefined,
        supplierName: supplierFilter || undefined,
        brandName: brandFilter || undefined,
        productIdentification: identificationFilter.trim() || undefined,
        invoiceNumber: invoiceNumberFilter.trim() || undefined,
        productType: categoryFilter || undefined,
        paymentStatus: paymentStatusFilter || undefined,
        dateFrom: filterDateFrom || undefined,
        dateTo: filterDateTo || undefined,
      });
      setInvoices(res.data.data.content);
      setTotalElements(res.data.data.totalElements);
      setTotalPages(res.data.data.totalPages);
    } catch {
      toast.error('Failed to load supplier invoices');
    } finally {
      setLoading(false);
    }
  };

  // Fetch Supplier Products (Requirement 1 & 4)
  const fetchSupplierProducts = async () => {
    try {
      setLoadingSupplierProducts(true);
      const res = await supplierApi.getProducts({
        search: search.trim() || undefined,
        supplierName: supplierFilter || undefined,
        brandName: brandFilter || undefined,
        productIdentification: identificationFilter.trim() || undefined,
        invoiceNumber: invoiceNumberFilter.trim() || undefined,
        productType: categoryFilter || undefined,
        dateFrom: filterDateFrom || undefined,
        dateTo: filterDateTo || undefined,
      });
      setSupplierProductsList(res.data.data);
    } catch {
      // ignore
    } finally {
      setLoadingSupplierProducts(false);
    }
  };

  const refreshSuppliersList = () => {
    supplierApi.getAll().then((res) => setSuppliersList(res.data.data)).catch(() => {});
    brandApi.getAll().then((res) => setBrandsList(res.data.data.map((b) => b.name))).catch(() => {});
  };

  const openAddSupplierModal = () => {
    setEditingSupplier(null);
    setSupplierFormName('');
    setSupplierFormContactPerson('');
    setSupplierFormMobile('');
    setSupplierFormEmail('');
    setSupplierFormAddress('');
    setIsSupplierModalOpen(true);
  };

  const openEditSupplierModal = (sup: SupplierResponse) => {
    setEditingSupplier(sup);
    setSupplierFormName(sup.supplierName || '');
    setSupplierFormContactPerson(sup.contactPerson || '');
    setSupplierFormMobile(sup.mobileNumber || '');
    setSupplierFormEmail(sup.email || '');
    setSupplierFormAddress(sup.address || '');
    setIsSupplierModalOpen(true);
  };

  const handleSaveSupplier = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supplierFormName.trim()) {
      toast.error('Supplier Name is required');
      return;
    }

    try {
      setSavingSupplier(true);
      const payload = {
        supplierName: supplierFormName.trim(),
        contactPerson: supplierFormContactPerson.trim(),
        mobileNumber: supplierFormMobile.trim(),
        email: supplierFormEmail.trim(),
        address: supplierFormAddress.trim(),
      };

      if (editingSupplier) {
        await supplierApi.update(editingSupplier.id, payload);
        toast.success(`Supplier "${payload.supplierName}" updated successfully`);
      } else {
        await supplierApi.create(payload);
        toast.success(`Supplier "${payload.supplierName}" added successfully`);
      }

      setIsSupplierModalOpen(false);
      refreshSuppliersList();
      fetchInvoices();
      fetchSupplierProducts();

      if (isProfileModalOpen && supplierProfileData) {
        handleOpenSupplierProfile(payload.supplierName);
      }
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to save supplier details');
    } finally {
      setSavingSupplier(false);
    }
  };

  useEffect(() => {
    refreshSuppliersList();
  }, []);

  // Handle Preset Date Filter for Metrics
  useEffect(() => {
    const today = new Date();
    const toStr = today.toISOString().split('T')[0];

    if (datePreset === 'all') {
      setStatsDateFrom('');
      setStatsDateTo('');
    } else if (datePreset === 'today') {
      setStatsDateFrom(toStr);
      setStatsDateTo(toStr);
    } else if (datePreset === 'week') {
      const d = new Date();
      d.setDate(d.getDate() - 7);
      setStatsDateFrom(d.toISOString().split('T')[0]);
      setStatsDateTo(toStr);
    } else if (datePreset === 'month') {
      const d = new Date();
      d.setDate(1);
      setStatsDateFrom(d.toISOString().split('T')[0]);
      setStatsDateTo(toStr);
    } else if (datePreset === '3months') {
      const d = new Date();
      d.setMonth(d.getMonth() - 3);
      setStatsDateFrom(d.toISOString().split('T')[0]);
      setStatsDateTo(toStr);
    } else if (datePreset === '6months') {
      const d = new Date();
      d.setMonth(d.getMonth() - 6);
      setStatsDateFrom(d.toISOString().split('T')[0]);
      setStatsDateTo(toStr);
    } else if (datePreset === 'year') {
      const y = today.getFullYear();
      setStatsDateFrom(`${y}-01-01`);
      setStatsDateTo(toStr);
    }
  }, [datePreset]);

  useEffect(() => {
    fetchStats();
  }, [statsDateFrom, statsDateTo]);

  useEffect(() => {
    fetchInvoices();
    fetchSupplierProducts();
  }, [
    page,
    search,
    supplierFilter,
    brandFilter,
    identificationFilter,
    invoiceNumberFilter,
    categoryFilter,
    paymentStatusFilter,
    filterDateFrom,
    filterDateTo,
  ]);

  // Requirement 8: When supplier is selected, auto-populate previously saved contact details
  const handleSupplierSelect = (name: string) => {
    setEntrySupplierName(name);
    const found = suppliersList.find(
      (s) => s.supplierName.toLowerCase() === name.toLowerCase().trim()
    );
    if (found) {
      if (found.contactPerson) setEntryContactPerson(found.contactPerson);
      if (found.mobileNumber) setEntryMobileNumber(found.mobileNumber);
    }
  };

  // Add Product Row in Purchase Entry Form (Requirement 1: Price field included)
  const handleAddEntryProduct = () => {
    setEntryProducts((prev) => [
      ...prev,
      {
        brandName: '',
        brandUniqueNumber: '',
        productType: 'FRAME',
        productIdentification: '',
        quantity: 1,
        price: '',
      },
    ]);
  };

  // Remove Product Row
  const handleRemoveEntryProduct = (idx: number) => {
    if (entryProducts.length <= 1) {
      toast.error('Invoice must include at least one product line');
      return;
    }
    const next = entryProducts.filter((_, i) => i !== idx);
    setEntryProducts(next);
    const sum = next.reduce(
      (acc, p) => acc + (Math.max(0, Number(p.quantity) || 0) * Math.max(0, Number(p.price) || 0)),
      0
    );
    if (sum > 0) setEntryNetPrice(sum);
  };

  // Update Field in Product Row & Automatically calculate totals
  const updateEntryProductField = (idx: number, field: string, value: any) => {
    setEntryProducts((prev) => {
      const next = prev.map((item, i) => {
        if (i !== idx) return item;
        return { ...item, [field]: value };
      });
      if (field === 'quantity' || field === 'price') {
        const sum = next.reduce(
          (acc, p) => acc + (Math.max(0, Number(p.quantity) || 0) * Math.max(0, Number(p.price) || 0)),
          0
        );
        if (sum > 0) {
          setEntryNetPrice(sum);
        }
      }
      return next;
    });
  };

  // Supplier PDF Documents Archive Functions (Requirement 2)
  const fetchDocuments = async () => {
    try {
      setDocumentsLoading(true);
      const res = await supplierApi.getDocuments({
        search: docSearch || undefined,
        documentType: docTypeFilter || undefined,
        dateFrom: docDateFrom || undefined,
        dateTo: docDateTo || undefined,
      });
      setDocumentsList(res.data.data || []);
    } catch (err: any) {
      console.error('Failed to fetch supplier documents:', err);
    } finally {
      setDocumentsLoading(false);
    }
  };

  useEffect(() => {
    fetchDocuments();
  }, [docSearch, docTypeFilter, docDateFrom, docDateTo]);

  const resetPdfModal = () => {
    setPdfFile(null);
    setPdfSupplierName('');
    setPdfInvoiceNumber('');
    setPdfDocumentDate(new Date().toISOString().split('T')[0]);
    setPdfDocumentType('INVOICE');
    setPdfNotes('');
    setIsPdfModalOpen(false);
  };

  const handleUploadPdf = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pdfFile) {
      toast.error('Please select a PDF document');
      return;
    }
    if (!pdfSupplierName.trim()) {
      toast.error('Supplier Name is required');
      return;
    }
    if (!pdfInvoiceNumber.trim()) {
      toast.error('Invoice / Quotation Number is required');
      return;
    }

    try {
      setUploadingPdf(true);
      const fd = new FormData();
      fd.append('file', pdfFile);
      fd.append('supplierName', pdfSupplierName.trim());
      fd.append('invoiceNumber', pdfInvoiceNumber.trim().toUpperCase());
      fd.append('documentDate', pdfDocumentDate);
      fd.append('documentType', pdfDocumentType);
      fd.append('notes', pdfNotes.trim());

      await supplierApi.uploadDocument(fd);
      toast.success(
        `Supplier ${pdfDocumentType === 'QUOTATION' ? 'Quotation' : 'Invoice'} #${pdfInvoiceNumber.toUpperCase()} uploaded and archived!`
      );
      resetPdfModal();
      fetchDocuments();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to upload supplier PDF document');
    } finally {
      setUploadingPdf(false);
    }
  };

  const handleDownloadDocument = async (doc: SupplierDocumentResponse) => {
    try {
      toast.loading('Downloading document...', { id: 'pdf-dl' });
      const res = await supplierApi.downloadDocument(doc.id);
      const blob = new Blob([res.data], { type: doc.mimeType || 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = doc.originalFileName || `${doc.supplierName}_${doc.invoiceNumber}.pdf`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      toast.success('Document downloaded', { id: 'pdf-dl' });
    } catch (err: any) {
      toast.error('Failed to download document', { id: 'pdf-dl' });
    }
  };

  const handleViewDocument = async (doc: SupplierDocumentResponse) => {
    try {
      toast.loading('Opening document preview...', { id: 'pdf-view' });
      const res = await supplierApi.downloadDocument(doc.id);
      const blob = new Blob([res.data], { type: doc.mimeType || 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      window.open(url, '_blank');
      toast.success('Document preview opened', { id: 'pdf-view' });
    } catch (err: any) {
      toast.error('Failed to open document preview', { id: 'pdf-view' });
    }
  };

  const handleDeleteDocument = async (id: string, fileName: string) => {
    if (!window.confirm(`Are you sure you want to delete "${fileName}" from the supplier archive?`)) {
      return;
    }
    try {
      await supplierApi.deleteDocument(id);
      toast.success('Document deleted from archive');
      fetchDocuments();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to delete document');
    }
  };

  // Save Supplier Invoice (Requirements 7, 8 & Edit Purchase Record)
  const handleSaveInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!entrySupplierName.trim() || !entryInvoiceNumber.trim()) {
      toast.error('Supplier Name and Invoice Number are required');
      return;
    }

    const netPriceVal = Number(entryNetPrice) || 0;
    if (netPriceVal <= 0) {
      toast.error('Please enter a valid Net Invoice Price > ₹0');
      return;
    }

    try {
      setSavingInvoice(true);
      const payload = {
        supplierName: entrySupplierName.trim(),
        contactPerson: entryContactPerson.trim(),
        mobileNumber: entryMobileNumber.trim(),
        invoiceNumber: entryInvoiceNumber.trim().toUpperCase(),
        invoiceDate: entryInvoiceDate,
        invoiceTime: entryInvoiceTime,
        products: entryProducts,
        netPrice: netPriceVal,
        advanceAmount: Number(entryAdvanceAmount) || 0,
        paymentType: entryPaymentType,
        referenceNumber: entryReferenceNumber.trim(),
        notes: entryNotes.trim(),
      };

      if (editingInvoiceId) {
        await supplierApi.updateInvoice(editingInvoiceId, payload);
        toast.success(`Supplier purchase record #${payload.invoiceNumber} updated successfully!`);
      } else {
        await supplierApi.createInvoice(payload);
        toast.success(`Supplier invoice #${payload.invoiceNumber} recorded! Stock intake updated.`);
      }

      closeEntryModal();
      refreshSuppliersList();
      fetchStats();
      fetchInvoices();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to save supplier invoice');
    } finally {
      setSavingInvoice(false);
    }
  };

  // Download Import Invoices Excel Template
  const handleDownloadImportTemplate = async () => {
    try {
      toast.loading('Downloading import template...', { id: 'sup-tpl' });
      const res = await supplierApi.downloadImportTemplate();
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'Supplier_Invoices_Import_Template.xlsx');
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      toast.success('Supplier Invoices template downloaded!', { id: 'sup-tpl' });
    } catch {
      toast.error('Failed to download template', { id: 'sup-tpl' });
    }
  };

  // Import Invoices from Excel Spreadsheet
  const handleImportExcel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!importFile) {
      toast.error('Please select an Excel file (.xlsx, .xls) to upload');
      return;
    }

    try {
      setImportingExcel(true);
      toast.loading('Importing supplier invoices...', { id: 'sup-import' });
      const fd = new FormData();
      fd.append('file', importFile);

      const res = await supplierApi.importExcel(fd);
      const { importedCount, skippedCount } = res.data.data;

      if (importedCount > 0 && skippedCount > 0) {
        toast.success(`Imported ${importedCount} invoice(s). Skipped ${skippedCount} duplicate(s).`, {
          id: 'sup-import',
          duration: 5000,
        });
      } else if (importedCount > 0) {
        toast.success(`Successfully imported ${importedCount} supplier invoice(s)!`, {
          id: 'sup-import',
        });
      } else {
        toast.error(
          `All ${skippedCount} invoice(s) in file already exist in database. No duplicates created.`,
          { id: 'sup-import', duration: 6000 }
        );
      }

      setIsImportModalOpen(false);
      setImportFile(null);
      fetchStats();
      fetchInvoices();
      refreshSuppliersList();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to import Excel invoices', { id: 'sup-import' });
    } finally {
      setImportingExcel(false);
    }
  };

  // Open Clickable Supplier Profile
  const handleOpenSupplierProfile = async (supplierName: string) => {
    try {
      setProfileLoading(true);
      setIsProfileModalOpen(true);
      const res = await supplierApi.getProfile(supplierName);
      setSupplierProfileData(res.data.data);
    } catch {
      toast.error('Failed to load supplier profile');
      setIsProfileModalOpen(false);
    } finally {
      setProfileLoading(false);
    }
  };

  // Handle Mark as Clear
  const handleMarkAsClear = async (inv: SupplierInvoiceResponse) => {
    if (inv.balanceAmount <= 0) {
      toast.success('Invoice is already fully cleared!');
      return;
    }

    try {
      const res = await supplierApi.markClear(inv.id, {
        paymentMethod: 'Bank Transfer',
        referenceNumber: `CLR-${Date.now().toString().slice(-6)}`,
        notes: 'Full balance clearance',
      });
      toast.success(`Invoice #${inv.invoiceNumber} marked as CLEARED! Receipt generated.`);
      fetchStats();
      fetchInvoices();

      const receiptNo = res.data.data.paymentRecord?.receiptNumber;
      if (receiptNo) {
        handleViewReceipt(receiptNo);
      }
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to mark cleared');
    }
  };

  // Handle Record Partial Payment
  const handleRecordPartialPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedInvoiceForPayment) return;
    const numAmt = Number(paymentAmount);
    if (!numAmt || numAmt <= 0) {
      toast.error('Payment amount must be greater than zero');
      return;
    }

    try {
      setSubmittingPayment(true);
      const res = await supplierApi.recordPayment(selectedInvoiceForPayment.id, {
        amount: numAmt,
        paymentMethod,
        referenceNumber: paymentRefNumber,
        notes: paymentNotes || 'Partial balance payment',
      });

      toast.success(`Payment of ${formatINR(numAmt)} recorded!`);
      setIsPaymentModalOpen(false);
      fetchStats();
      fetchInvoices();

      const receiptNo = res.data.data.paymentRecord?.receiptNumber;
      if (receiptNo) {
        handleViewReceipt(receiptNo);
      }
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to record payment');
    } finally {
      setSubmittingPayment(false);
    }
  };

  // View & Print Receipt
  const handleViewReceipt = async (receiptNumber: string) => {
    try {
      const res = await supplierApi.getReceipt(receiptNumber);
      setActiveReceiptData(res.data.data);
      setIsReceiptModalOpen(true);
    } catch {
      toast.error('Failed to load receipt details');
    }
  };

  const handleExportExcel = async () => {
    try {
      toast.loading('Exporting supplier invoices...', { id: 'sup-export' });
      const res = await supplierApi.exportExcel();
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `Supplier_Purchases_${new Date().toISOString().split('T')[0]}.xlsx`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast.success('Supplier purchases exported!', { id: 'sup-export' });
    } catch {
      toast.error('Export failed', { id: 'sup-export' });
    }
  };

  // Collect all product rows for Supplier Product Details
  const flattenedSupplierProducts: SupplierProductItemResponse[] = [];

  invoices.forEach((inv) => {
    inv.products.forEach((p) => {
      const uCost = p.unitCost || 0;
      const qty = p.quantity || 1;
      const tCost = p.totalCost || (uCost * qty);
      flattenedSupplierProducts.push({
        id: `${inv.id}_${p.brandUniqueNumber}`,
        invoiceId: inv.id,
        brandName: p.brandName,
        productIdentification: p.productIdentification || '—',
        brandUniqueNumber: p.brandUniqueNumber,
        productType: p.productType,
        quantity: qty,
        unitCost: uCost,
        totalCost: tCost,
        stockIndicator: 'NEW STOCK',
        catalogStock: qty,
        sellingPrice: 0,
        supplierName: inv.supplierName,
        invoiceNumber: inv.invoiceNumber,
        invoiceDate: inv.invoiceDate,
      });
    });
  });

  const displaySupplierProducts = supplierProductsList.length > 0
    ? supplierProductsList
    : flattenedSupplierProducts;

  // Collect all payment records across invoices for Payment History
  const allPaymentRecords: {
    receiptNumber: string;
    supplierName: string;
    invoiceNumber: string;
    date: string;
    time: string;
    amount: number;
    paymentMethod: string;
    remainingBalance: number;
    referenceNumber?: string;
  }[] = [];

  invoices.forEach((inv) => {
    if (Array.isArray(inv.paymentHistory)) {
      inv.paymentHistory.forEach((ph) => {
        allPaymentRecords.push({
          receiptNumber: ph.receiptNumber,
          supplierName: inv.supplierName,
          invoiceNumber: inv.invoiceNumber,
          date: ph.date,
          time: ph.time,
          amount: ph.amount,
          paymentMethod: ph.paymentMethod,
          remainingBalance: ph.remainingBalance,
          referenceNumber: ph.referenceNumber,
        });
      });
    }
  });

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Top Banner Header */}
      <motion.div
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        className="card-premium p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 border-t-4 border-t-emerald-600"
      >
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-black text-[#172554] tracking-tight">Supplier Dashboard</h1>
            <span className="badge-delivered text-[10px]">
              {stats?.totalSuppliers || 0} Registered Suppliers
            </span>
          </div>
          <p className="text-xs font-medium text-slate-500 mt-0.5">
            Vendor Directory, Inbound Stock Intake, Purchase Invoices, Settlement Ledger & Official Receipts
          </p>
        </div>

        {/* Action Buttons & Date Filter: [Date Filter] [Import Supplier PDF] [Export Invoices] [Supplier Purchase Entry] */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center space-x-2 bg-[#EEF2F8]/80 hover:bg-white px-3 py-2 rounded-xl border-[1.5px] border-[#D5DFED] shadow-xs">
            <Calendar className="w-3.5 h-3.5 text-emerald-600" />
            <select
              value={datePreset}
              onChange={(e) => setDatePreset(e.target.value)}
              className="bg-transparent text-xs font-bold text-[#172554] outline-none cursor-pointer"
            >
              <option value="all">All Time History</option>
              <option value="today">Today</option>
              <option value="week">This Week</option>
              <option value="month">This Month</option>
              <option value="3months">Last 3 Months</option>
              <option value="6months">Last 6 Months</option>
              <option value="year">This Year</option>
            </select>
          </div>

          {/* Import Supplier PDF Button (Requirement 2) */}
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => setIsPdfModalOpen(true)}
            className="btn-secondary py-2 px-3 text-xs flex items-center space-x-1.5 text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border-indigo-200 font-extrabold shadow-xs"
            title="Import and archive supplier PDF quotations or invoices"
          >
            <FileUp className="w-3.5 h-3.5 text-indigo-600" />
            <span>Import Supplier PDF</span>
          </motion.button>

          {/* Import Invoices Button */}
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => setIsImportModalOpen(true)}
            className="btn-secondary py-2 px-3 text-xs flex items-center space-x-1.5 text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border-emerald-200 font-extrabold shadow-xs"
            title="Import supplier invoices from Excel spreadsheet (.xlsx, .xls)"
          >
            <Upload className="w-3.5 h-3.5 text-emerald-600" />
            <span>Import Invoices</span>
          </motion.button>

          {/* Export Invoices Button */}
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={handleExportExcel}
            className="btn-secondary py-2 px-3 text-xs flex items-center space-x-1.5 text-teal-700 font-extrabold"
          >
            <Download className="w-3.5 h-3.5 text-teal-600" />
            <span>Export Invoices</span>
          </motion.button>
        </div>
      </motion.div>

      {/* Supplier Sub-navigation Tabs */}
      <div className="flex flex-wrap items-center gap-2 bg-white p-2 rounded-2xl border-[1.5px] border-[#D5DFED] shadow-sm">
        {[
          { id: 'details', label: 'Supplier Details & Invoices', icon: Building },
          { id: 'products', label: 'Supplier Product Details', icon: Package },
          { id: 'payments', label: 'Supplier Payment History', icon: History },
          { id: 'receipts', label: 'Supplier Receipts', icon: FileText },
          { id: 'documents', label: 'Supplier PDF Documents', icon: FileUp },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = currentTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setSearchParams({ tab: tab.id })}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-extrabold transition-all border ${
                isActive
                  ? 'bg-gradient-to-r from-[#172554] via-[#1e3a8a] to-[#2563EB] text-white border-transparent shadow-md shadow-blue-950/20'
                  : 'bg-[#EEF2F8]/70 hover:bg-white text-slate-700 border-[#D5DFED]'
              }`}
            >
              <Icon className="w-4 h-4 text-emerald-400" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* SUMMARY METRIC CARDS (Requirement C.5) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-3">
        <div className="card-premium p-4 border-l-4 border-l-blue-600">
          <p className="text-[10px] font-black text-slate-500 uppercase tracking-wider">Total Suppliers</p>
          <p className="text-xl font-black text-[#172554] mt-1 font-mono">{stats?.totalSuppliers ?? 0}</p>
          <p className="text-[10px] font-bold text-blue-600 mt-0.5">Vendors</p>
        </div>

        <div className="card-premium p-4 border-l-4 border-l-indigo-600">
          <p className="text-[10px] font-black text-slate-500 uppercase tracking-wider">Invoices Received</p>
          <p className="text-xl font-black text-indigo-700 mt-1 font-mono">{stats?.totalInvoicesReceived ?? 0}</p>
          <p className="text-[10px] font-bold text-slate-400 mt-0.5">Purchases</p>
        </div>

        <div className="card-premium p-4 border-l-4 border-l-emerald-600">
          <p className="text-[10px] font-black text-slate-500 uppercase tracking-wider">Active Suppliers</p>
          <p className="text-xl font-black text-emerald-700 mt-1 font-mono">{stats?.activeSuppliers ?? 0}</p>
          <p className="text-[10px] font-bold text-emerald-600 mt-0.5">Active</p>
        </div>

        <div className="card-premium p-4 border-l-4 border-l-teal-600">
          <p className="text-[10px] font-black text-slate-500 uppercase tracking-wider">Net Purchases</p>
          <p className="text-xl font-black text-[#0D9488] mt-1 font-mono">{formatINR(stats?.netPurchaseAmount ?? 0)}</p>
          <p className="text-[10px] font-bold text-slate-400 mt-0.5">Total Invoiced</p>
        </div>

        <div className="card-premium p-4 border-l-4 border-l-emerald-600">
          <p className="text-[10px] font-black text-slate-500 uppercase tracking-wider">Total Paid</p>
          <p className="text-xl font-black text-emerald-700 mt-1 font-mono">{formatINR(stats?.totalPaid ?? 0)}</p>
          <p className="text-[10px] font-bold text-emerald-600 mt-0.5">Settled</p>
        </div>

        <div className="card-premium p-4 border-l-4 border-l-rose-600">
          <p className="text-[10px] font-black text-slate-500 uppercase tracking-wider">Outstanding Bal</p>
          <p className="text-xl font-black text-rose-600 mt-1 font-mono">{formatINR(stats?.totalOutstandingBalance ?? 0)}</p>
          <p className="text-[10px] font-bold text-rose-600 mt-0.5">Payable</p>
        </div>

        <div className="card-premium p-4 border-l-4 border-l-amber-600">
          <p className="text-[10px] font-black text-slate-500 uppercase tracking-wider">Cleared Status</p>
          <p className="text-xl font-black text-[#172554] mt-1 font-mono">
            {stats?.clearedInvoicesCount ?? 0}
            <span className="text-xs text-slate-400 font-bold ml-1">/ {stats?.pendingInvoicesCount ?? 0}</span>
          </p>
          <p className="text-[10px] font-bold text-emerald-600 mt-0.5">Cleared / Pending</p>
        </div>
      </div>

      {/* VIEW 1: SUPPLIER PRODUCT DETAILS (Requirement 1 & 4) */}
      {currentTab === 'products' && (
        <div className="card-premium overflow-hidden space-y-4 p-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#EEF2F8] pb-3">
            <div>
              <h2 className="text-sm font-black text-[#172554] uppercase tracking-wider flex items-center gap-2">
                <Package className="w-4 h-4 text-teal-600" />
                <span>Supplier Product Details</span>
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                All optical products entered through Supplier Purchase Entry with stock batches and pricing
              </p>
            </div>
            <span className="badge-partial self-start sm:self-auto">
              {displaySupplierProducts.length} Product Records
            </span>
          </div>

          {/* Filters Bar for Products View */}
          <div className="p-3 bg-[#EEF2F8]/60 rounded-xl border border-[#D5DFED] flex flex-wrap items-center gap-2.5">
            <div className="relative min-w-[200px] flex-1">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(0);
                }}
                placeholder="Search by Supplier Name only..."
                className="input-modern pl-8 py-1.5 text-xs bg-white"
              />
            </div>

            <select
              value={supplierFilter}
              onChange={(e) => {
                setSupplierFilter(e.target.value);
                setPage(0);
              }}
              className="input-modern py-1.5 px-2.5 text-xs font-bold text-[#172554] cursor-pointer w-auto bg-white"
            >
              <option value="">All Suppliers</option>
              {suppliersList.map((s) => (
                <option key={s.id} value={s.supplierName}>{s.supplierName}</option>
              ))}
            </select>

            <div className="flex items-center gap-1 bg-white px-2 py-1 rounded-lg border border-[#D5DFED]">
              <Calendar className="w-3.5 h-3.5 text-slate-400" />
              <input
                type="date"
                value={filterDateFrom}
                onChange={(e) => {
                  setFilterDateFrom(e.target.value);
                  setPage(0);
                }}
                className="bg-transparent text-[11px] font-mono font-bold text-slate-700 outline-none cursor-pointer"
                title="Date From"
              />
              <span className="text-slate-400 text-xs">to</span>
              <input
                type="date"
                value={filterDateTo}
                onChange={(e) => {
                  setFilterDateTo(e.target.value);
                  setPage(0);
                }}
                className="bg-transparent text-[11px] font-mono font-bold text-slate-700 outline-none cursor-pointer"
                title="Date To"
              />
            </div>

            {(search || supplierFilter || filterDateFrom || filterDateTo) && (
              <button
                onClick={() => {
                  setSearch('');
                  setSupplierFilter('');
                  setFilterDateFrom('');
                  setFilterDateTo('');
                  setPage(0);
                }}
                className="p-1.5 text-xs font-bold text-slate-500 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition-colors flex items-center gap-1"
                title="Reset Filters"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>
            )}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#172554] text-white text-[11px] font-black uppercase tracking-wider">
                  <th className="py-3 px-3 text-center">S.No</th>
                  <th className="py-3 px-3.5">Brand Name</th>
                  <th className="py-3 px-3.5">Product Identification</th>
                  <th className="py-3 px-3.5 font-mono">Unique Number</th>
                  <th className="py-3 px-3.5 text-center">Category</th>
                  <th className="py-3 px-3.5 text-center">Stock Status</th>
                  <th className="py-3 px-3.5 text-center">Quantity</th>
                  <th className="py-3 px-3.5 text-right">Price per Product (₹)</th>
                  <th className="py-3 px-3.5 text-right">Total Amount (₹)</th>
                  <th className="py-3 px-3.5">Supplier Name</th>
                  <th className="py-3 px-3.5">Invoice # & Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D5DFED] text-xs font-semibold text-[#172554]">
                {loadingSupplierProducts ? (
                  <tr>
                    <td colSpan={11} className="py-12 text-center">
                      <LoadingSpinner size="md" />
                    </td>
                  </tr>
                ) : displaySupplierProducts.length === 0 ? (
                  <tr>
                    <td colSpan={11} className="py-12 text-center text-slate-400">
                      No supplier product records found matching current filters
                    </td>
                  </tr>
                ) : (
                  displaySupplierProducts.map((sp, idx) => (
                    <tr key={idx} className="hover:bg-blue-50/40 transition-colors">
                      <td className="py-3 px-3 text-center text-slate-400 font-mono text-[11px]">
                        {idx + 1}
                      </td>
                      <td className="py-3 px-3.5 font-bold text-[#172554]">
                        {sp.brandName}
                      </td>
                      <td className="py-3 px-3.5 text-slate-700 font-bold max-w-xs" title={sp.productIdentification}>
                        <div className="truncate">{sp.productIdentification || '—'}</div>
                      </td>
                      <td className="py-3 px-3.5 font-mono font-black text-[#2563EB]">
                        {sp.brandUniqueNumber || '—'}
                      </td>
                      <td className="py-3 px-3.5 text-center">
                        {sp.productType === 'FRAME' ? (
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-black uppercase border bg-blue-50 text-blue-700 border-blue-200">
                            👓 Frame
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-black uppercase border bg-teal-50 text-teal-700 border-teal-200">
                            🔍 Lens
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-3.5 text-center">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full text-[9px] font-black tracking-wider uppercase border ${
                            sp.stockIndicator === 'OLD STOCK'
                              ? 'bg-amber-100 text-amber-900 border-amber-300'
                              : 'bg-blue-100 text-[#172554] border-blue-300'
                          }`}
                        >
                          {sp.stockIndicator || 'NEW STOCK'}
                        </span>
                      </td>
                      <td className="py-3 px-3.5 text-center font-mono font-black text-[#2563EB]">
                        {sp.quantity}
                      </td>
                      <td className="py-3 px-3.5 text-right font-mono font-bold text-slate-700">
                        {formatINR(sp.unitCost || 0)}
                      </td>
                      <td className="py-3 px-3.5 text-right font-mono font-black text-emerald-700">
                        {formatINR(sp.totalCost || (sp.unitCost * sp.quantity) || 0)}
                      </td>
                      <td className="py-3 px-3.5 text-slate-700 font-bold">
                        <button
                          type="button"
                          onClick={() => handleOpenSupplierProfile(sp.supplierName)}
                          className="hover:text-[#2563EB] hover:underline flex items-center gap-1 text-left"
                        >
                          <span>{sp.supplierName}</span>
                          <ExternalLink className="w-2.5 h-2.5 text-slate-400 shrink-0" />
                        </button>
                      </td>
                      <td className="py-3 px-3.5 font-mono text-slate-600">
                        <div className="font-bold">{sp.invoiceNumber}</div>
                        <div className="text-[10px] text-slate-400">{formatDate(sp.invoiceDate)}</div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* VIEW 2: SUPPLIER PAYMENT HISTORY */}
      {currentTab === 'payments' && (
        <div className="card-premium overflow-hidden space-y-4 p-5">
          <div className="flex items-center justify-between border-b border-[#EEF2F8] pb-3">
            <div>
              <h2 className="text-sm font-black text-[#172554] uppercase tracking-wider flex items-center gap-2">
                <History className="w-4 h-4 text-indigo-600" />
                <span>Supplier Payment History</span>
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Complete chronological disbursement ledger across all registered optical vendors
              </p>
            </div>
            <span className="badge-delivered">{allPaymentRecords.length} Transactions</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#172554] text-white text-[11px] font-black uppercase tracking-wider">
                  <th className="py-3 px-3.5">Receipt #</th>
                  <th className="py-3 px-3.5">Supplier Name</th>
                  <th className="py-3 px-3.5">Invoice #</th>
                  <th className="py-3 px-3.5">Date & Time</th>
                  <th className="py-3 px-3.5">Payment Method</th>
                  <th className="py-3 px-3.5 text-right">Amount Paid</th>
                  <th className="py-3 px-3.5 text-right">Remaining Balance</th>
                  <th className="py-3 px-3.5 text-center">Receipt</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D5DFED] text-xs font-semibold text-[#172554]">
                {allPaymentRecords.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-slate-400">
                      No payment transactions recorded yet
                    </td>
                  </tr>
                ) : (
                  allPaymentRecords.map((p, idx) => (
                    <tr key={idx} className="hover:bg-blue-50/40 transition-colors">
                      <td className="py-3 px-3.5 font-mono font-black text-[#2563EB]">
                        {p.receiptNumber}
                      </td>
                      <td className="py-3 px-3.5 font-bold text-navy">
                        {p.supplierName}
                      </td>
                      <td className="py-3 px-3.5 font-mono text-slate-600">
                        {p.invoiceNumber}
                      </td>
                      <td className="py-3 px-3.5 text-slate-500 font-mono text-[11px]">
                        {p.date} {p.time}
                      </td>
                      <td className="py-3 px-3.5">
                        <span className="px-2 py-0.5 rounded-md bg-[#EEF2F8] text-slate-700 font-bold text-[10px]">
                          {p.paymentMethod}
                        </span>
                      </td>
                      <td className="py-3 px-3.5 text-right font-mono font-black text-emerald-700">
                        {formatINR(p.amount)}
                      </td>
                      <td className="py-3 px-3.5 text-right font-mono text-slate-500">
                        {formatINR(p.remainingBalance)}
                      </td>
                      <td className="py-3 px-3.5 text-center">
                        <button
                          onClick={() => handleViewReceipt(p.receiptNumber)}
                          className="p-1.5 text-slate-500 hover:text-[#2563EB] hover:bg-blue-50 rounded-lg transition-colors"
                          title="View & Download PDF Receipt"
                        >
                          <FileText className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* VIEW 3: SUPPLIER RECEIPTS */}
      {currentTab === 'receipts' && (
        <div className="card-premium overflow-hidden space-y-4 p-5">
          <div className="flex items-center justify-between border-b border-[#EEF2F8] pb-3">
            <div>
              <h2 className="text-sm font-black text-[#172554] uppercase tracking-wider flex items-center gap-2">
                <FileText className="w-4 h-4 text-amber-500" />
                <span>Supplier Receipts Repository</span>
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Official payment disbursement vouchers generated for supplier clearances
              </p>
            </div>
            <span className="badge-delivered">{allPaymentRecords.length} Receipts</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {allPaymentRecords.map((r, idx) => (
              <div
                key={idx}
                className="p-4 rounded-xl bg-white border border-[#D5DFED] shadow-xs hover:border-[#2563EB] transition-all space-y-2.5"
              >
                <div className="flex items-center justify-between border-b border-[#EEF2F8] pb-2">
                  <span className="font-mono font-black text-xs text-[#2563EB]">{r.receiptNumber}</span>
                  <span className="text-[10px] text-slate-400 font-mono">{r.date}</span>
                </div>
                <div className="text-xs space-y-1">
                  <p className="font-bold text-[#172554] truncate">{r.supplierName}</p>
                  <p className="text-[11px] text-slate-500">Invoice Ref: {r.invoiceNumber}</p>
                  <p className="font-mono font-black text-emerald-700 text-sm">{formatINR(r.amount)}</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleViewReceipt(r.receiptNumber)}
                  className="w-full btn-secondary py-1.5 text-xs font-bold flex items-center justify-center gap-1.5"
                >
                  <FileText className="w-3.5 h-3.5 text-teal-600" />
                  <span>View Voucher</span>
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* VIEW 5: SUPPLIER PDF DOCUMENTS ARCHIVE (Requirement 2 & 3) */}
      {currentTab === 'documents' && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-4"
        >
          {/* Header Card */}
          <div className="card-premium p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center space-x-3">
              <div className="p-2.5 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-700">
                <FileUp className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-black text-[#172554] tracking-tight">
                  Supplier PDF Document Archive
                </h3>
                <p className="text-xs text-slate-500 font-medium mt-0.5">
                  Original quotations and invoices securely archived in private cloud storage
                </p>
              </div>
            </div>

            <button
              onClick={() => setIsPdfModalOpen(true)}
              className="btn-primary py-2 px-3.5 text-xs font-bold bg-indigo-600 hover:bg-indigo-700 flex items-center gap-1.5 self-start sm:self-auto shadow-xs"
            >
              <FileUp className="w-3.5 h-3.5" />
              <span>+ Import Supplier PDF</span>
            </button>
          </div>

          {/* Filters Bar */}
          <div className="card-premium p-3 flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search supplier, invoice/quotation #, file name..."
                value={docSearch}
                onChange={(e) => setDocSearch(e.target.value)}
                className="input-modern text-xs pl-8 py-1.5"
              />
            </div>

            <select
              value={docTypeFilter}
              onChange={(e) => setDocTypeFilter(e.target.value)}
              className="input-modern text-xs font-bold py-1.5 w-auto cursor-pointer"
            >
              <option value="">All Document Types</option>
              <option value="INVOICE">Invoices Only</option>
              <option value="QUOTATION">Quotations Only</option>
            </select>

            <div className="flex items-center space-x-2 text-xs font-bold text-slate-600">
              <span>Date:</span>
              <input
                type="date"
                value={docDateFrom}
                onChange={(e) => setDocDateFrom(e.target.value)}
                className="input-modern text-xs py-1 px-2 w-auto"
              />
              <span>to</span>
              <input
                type="date"
                value={docDateTo}
                onChange={(e) => setDocDateTo(e.target.value)}
                className="input-modern text-xs py-1 px-2 w-auto"
              />
            </div>
          </div>

          {/* Documents Table */}
          <div className="card-premium p-0 overflow-hidden">
            {documentsLoading ? (
              <div className="py-16 flex justify-center">
                <LoadingSpinner size="md" />
              </div>
            ) : documentsList.length === 0 ? (
              <div className="py-14 text-center text-slate-500 space-y-2">
                <FileText className="w-8 h-8 text-slate-400 mx-auto" />
                <p className="text-xs font-bold text-slate-700">No supplier PDF documents found in archive.</p>
                <p className="text-[11px] text-slate-400">Click "+ Import Supplier PDF" to upload and store original supplier quotations or invoices.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="bg-[#172554] text-white uppercase text-[10px] tracking-wider font-extrabold">
                    <tr>
                      <th className="py-3 px-3.5">Type</th>
                      <th className="py-3 px-3.5">Supplier Name</th>
                      <th className="py-3 px-3.5">Invoice / Quotation #</th>
                      <th className="py-3 px-3.5">Doc Date</th>
                      <th className="py-3 px-3.5">Original File</th>
                      <th className="py-3 px-3.5">Uploaded By</th>
                      <th className="py-3 px-3.5">Notes</th>
                      <th className="py-3 px-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#D5DFED]">
                    {documentsList.map((doc) => (
                      <tr key={doc.id} className="hover:bg-[#EEF2F8]/60 transition-colors">
                        <td className="py-3 px-3.5 whitespace-nowrap">
                          {doc.documentType === 'QUOTATION' ? (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-purple-50 text-purple-700 border border-purple-200">
                              QUOTATION
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-blue-50 text-blue-700 border border-blue-200">
                              INVOICE
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-3.5 font-bold text-[#172554] whitespace-nowrap">
                          {doc.supplierName}
                        </td>
                        <td className="py-3 px-3.5 font-mono font-bold text-[#2563EB] whitespace-nowrap">
                          {doc.invoiceNumber}
                        </td>
                        <td className="py-3 px-3.5 font-mono text-slate-600 whitespace-nowrap">
                          {doc.documentDate}
                        </td>
                        <td className="py-3 px-3.5">
                          <div className="flex items-center gap-1.5 max-w-[200px] truncate" title={doc.originalFileName}>
                            <FileText className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                            <span className="font-medium text-slate-700 truncate">{doc.originalFileName}</span>
                            <span className="text-[10px] text-slate-400 font-mono shrink-0">
                              ({(doc.fileSize / 1024).toFixed(0)} KB)
                            </span>
                          </div>
                        </td>
                        <td className="py-3 px-3.5 text-slate-600 whitespace-nowrap text-[11px]">
                          {doc.uploadedByName || 'Admin'}
                        </td>
                        <td className="py-3 px-3.5 text-slate-500 max-w-[150px] truncate" title={doc.notes || '—'}>
                          {doc.notes || '—'}
                        </td>
                        <td className="py-3 px-3.5 text-right whitespace-nowrap">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => handleViewDocument(doc)}
                              className="px-2 py-1 bg-white hover:bg-blue-50 text-blue-700 border border-blue-200 rounded-lg text-[11px] font-bold flex items-center gap-1 shadow-2xs"
                              title="View PDF in browser"
                            >
                              <ExternalLink className="w-3 h-3 text-blue-600" />
                              <span>View</span>
                            </button>
                            <button
                              onClick={() => handleDownloadDocument(doc)}
                              className="px-2 py-1 bg-white hover:bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-lg text-[11px] font-bold flex items-center gap-1 shadow-2xs"
                              title="Download PDF"
                            >
                              <Download className="w-3 h-3 text-emerald-600" />
                              <span>Download</span>
                            </button>
                            <button
                              onClick={() => handleDeleteDocument(doc.id, doc.originalFileName)}
                              className="p-1 hover:bg-rose-50 text-slate-400 hover:text-rose-600 rounded-lg border border-transparent hover:border-rose-200 transition-colors"
                              title="Delete from archive"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </motion.div>
      )}

      {/* VIEW 4: DEFAULT SUPPLIER DETAILS & INVOICES */}
      {currentTab === 'details' && (
        <>
          {/* Search & Filter Bar (Requirement 1 & 5) */}
          <div className="card-premium p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="relative flex-1 min-w-[240px]">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(0);
                }}
                placeholder="Search by Supplier Name only (e.g. Suryaa, Luxottica)..."
                className="input-modern pl-9 py-2 text-xs"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={supplierFilter}
                onChange={(e) => {
                  setSupplierFilter(e.target.value);
                  setPage(0);
                }}
                className="input-modern py-1.5 px-2.5 text-xs font-bold text-[#172554] cursor-pointer w-auto"
              >
                <option value="">All Suppliers</option>
                {suppliersList.map((s) => (
                  <option key={s.id} value={s.supplierName}>{s.supplierName}</option>
                ))}
              </select>

              <div className="flex items-center gap-1 bg-[#EEF2F8]/70 px-2 py-1 rounded-lg border border-[#D5DFED]">
                <Calendar className="w-3.5 h-3.5 text-slate-400" />
                <input
                  type="date"
                  value={filterDateFrom}
                  onChange={(e) => {
                    setFilterDateFrom(e.target.value);
                    setPage(0);
                  }}
                  className="bg-transparent text-[11px] font-mono font-bold text-slate-700 outline-none cursor-pointer"
                  title="Filter Date From"
                />
                <span className="text-slate-400 text-xs">to</span>
                <input
                  type="date"
                  value={filterDateTo}
                  onChange={(e) => {
                    setFilterDateTo(e.target.value);
                    setPage(0);
                  }}
                  className="bg-transparent text-[11px] font-mono font-bold text-slate-700 outline-none cursor-pointer"
                  title="Filter Date To"
                />
              </div>

              <select
                value={paymentStatusFilter}
                onChange={(e) => {
                  setPaymentStatusFilter(e.target.value);
                  setPage(0);
                }}
                className="input-modern py-1.5 px-2.5 text-xs font-bold text-[#172554] cursor-pointer w-auto"
              >
                <option value="">All Payment Statuses</option>
                <option value="CLEARED">✅ Cleared (₹0 Balance)</option>
                <option value="PARTIAL">🟡 Partially Paid</option>
                <option value="PENDING">🔴 Balance Pending</option>
              </select>

              {(search || supplierFilter || filterDateFrom || filterDateTo || paymentStatusFilter) && (
                <button
                  onClick={() => {
                    setSearch('');
                    setSupplierFilter('');
                    setFilterDateFrom('');
                    setFilterDateTo('');
                    setPaymentStatusFilter('');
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

          {/* Supplier Invoices Table (Requirement 6: Simplified Product Display) */}
          <div className="card-premium overflow-hidden">
            {loading ? (
              <div className="py-24 flex justify-center">
                <LoadingSpinner size="lg" />
              </div>
            ) : invoices.length === 0 ? (
              <div className="py-16 text-center space-y-3">
                <Building className="w-12 h-12 text-slate-300 mx-auto" />
                <p className="text-sm font-bold text-slate-600">No supplier invoices found matching filters</p>
                <button
                  onClick={openNewPurchaseEntry}
                  className="btn-primary py-2 px-4 text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <Plus className="w-4 h-4" />
                  <span>Record Your First Supplier Purchase</span>
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-[#172554] text-white text-[11px] font-black uppercase tracking-wider">
                      <th className="py-3 px-3.5">Invoice #</th>
                      <th className="py-3 px-3.5">Supplier Name (Click for History)</th>
                      <th className="py-3 px-3.5">Date & Time</th>
                      <th className="py-3 px-3.5">Products Received</th>
                      <th className="py-3 px-3.5 text-center">Quantities</th>
                      <th className="py-3 px-3.5 text-right">Net Price</th>
                      <th className="py-3 px-3.5 text-right">Total Paid</th>
                      <th className="py-3 px-3.5 text-right">Balance</th>
                      <th className="py-3 px-3.5 text-center">Status</th>
                      <th className="py-3 px-3.5 text-center">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#D5DFED] text-xs font-semibold text-[#172554]">
                    {invoices.map((inv) => {
                      const isCleared = inv.paymentStatus === 'CLEARED';
                      const isPartial = inv.paymentStatus === 'PARTIAL';

                      return (
                        <tr key={inv.id} className="hover:bg-blue-50/40 transition-colors">
                          <td className="py-3 px-3.5 font-mono font-black text-[#2563EB]">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span>{inv.invoiceNumber}</span>
                              {documentsList.some((d) => d.invoiceNumber === inv.invoiceNumber) && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    const d = documentsList.find((doc) => doc.invoiceNumber === inv.invoiceNumber);
                                    if (d) handleViewDocument(d);
                                  }}
                                  className="inline-flex items-center gap-0.5 px-1.5 py-0.5 text-[9px] font-bold bg-indigo-50 text-indigo-700 hover:bg-indigo-100 rounded border border-indigo-200 cursor-pointer"
                                  title="View archived supplier quotation/invoice PDF"
                                >
                                  <FileText className="w-2.5 h-2.5 text-rose-500" />
                                  <span>PDF</span>
                                </button>
                              )}
                            </div>
                          </td>

                          {/* Clickable Supplier Name with Edit Action */}
                          <td className="py-3 px-3.5">
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleOpenSupplierProfile(inv.supplierName)}
                                className="font-bold text-navy hover:text-[#2563EB] hover:underline flex items-center gap-1 group text-left"
                              >
                                <span>{inv.supplierName}</span>
                                <ExternalLink className="w-3 h-3 text-slate-400 group-hover:text-[#2563EB] shrink-0" />
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  const found = suppliersList.find(
                                    (s) => s.supplierName.toLowerCase() === inv.supplierName.toLowerCase()
                                  ) || {
                                    id: inv.supplierId ? String(inv.supplierId) : inv.supplierName,
                                    supplierName: inv.supplierName,
                                    contactPerson: inv.contactPerson,
                                    mobileNumber: inv.mobileNumber,
                                  };
                                  openEditSupplierModal(found as any);
                                }}
                                className="p-1 text-slate-400 hover:text-[#2563EB] hover:bg-blue-50 rounded transition-colors"
                                title="Edit Supplier Details"
                              >
                                <Edit2 className="w-3 h-3" />
                              </button>
                            </div>
                            {(inv.contactPerson || inv.mobileNumber) && (
                              <p className="text-[10px] text-slate-400 font-mono mt-0.5">
                                {inv.contactPerson}{inv.mobileNumber ? ` (${inv.mobileNumber})` : ''}
                              </p>
                            )}
                          </td>

                          <td className="py-3 px-3.5 text-slate-500 font-mono text-[11px]">
                            <div>{formatDate(inv.invoiceDate)}</div>
                            <div className="text-[10px] text-slate-400">{inv.invoiceTime || '—'}</div>
                          </td>

                          {/* Products Received Column (Simplified) */}
                          <td className="py-3 px-3.5 max-w-xs">
                            <div className="space-y-1">
                              {inv.products.map((p, pIdx) => (
                                <div key={pIdx} className="text-[11px] truncate text-slate-700 flex items-center justify-between gap-2 bg-slate-50 px-2 py-0.5 rounded border border-slate-100">
                                  <span className="font-bold text-[#172554] truncate">
                                    {p.brandName} {p.brandUniqueNumber ? `[${p.brandUniqueNumber}]` : ''}
                                  </span>
                                  <span className="text-[10px] font-mono text-slate-500 shrink-0">
                                    Qty: <strong>{p.quantity}</strong> ({p.productType === 'FRAME' ? 'F' : 'L'})
                                  </span>
                                </div>
                              ))}
                            </div>
                          </td>

                          <td className="py-3 px-3.5 text-center">
                            <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-[#EEF2F8] text-[11px] font-bold text-slate-800">
                              <span>{inv.totalQuantity} Total</span>
                            </span>
                          </td>

                          <td className="py-3 px-3.5 text-right font-mono font-bold text-[#172554]">
                            {formatINR(inv.netPrice)}
                          </td>

                          <td className="py-3 px-3.5 text-right font-mono font-bold text-emerald-700">
                            {formatINR(inv.totalPaid)}
                          </td>

                          <td className="py-3 px-3.5 text-right font-mono font-black">
                            <span className={inv.balanceAmount > 0 ? 'text-rose-600' : 'text-emerald-700'}>
                              {formatINR(inv.balanceAmount)}
                            </span>
                          </td>

                          <td className="py-3 px-3.5 text-center">
                            {isCleared ? (
                              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-50 text-emerald-700 border border-emerald-200">
                                Cleared
                              </span>
                            ) : isPartial ? (
                              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-black bg-amber-50 text-amber-700 border border-amber-200">
                                Partial
                              </span>
                            ) : (
                              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-black bg-rose-50 text-rose-700 border border-rose-200">
                                Pending
                              </span>
                            )}
                          </td>

                          <td className="py-3 px-3.5 text-center">
                            <div className="flex items-center justify-center space-x-1.5">
                              {/* Edit Supplier Purchase Record */}
                              <button
                                onClick={() => handleOpenEditInvoice(inv)}
                                className="p-1 text-slate-500 hover:text-[#2563EB] hover:bg-blue-50 rounded-lg transition-colors"
                                title="Edit Supplier Purchase Entry"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>

                              {inv.balanceAmount > 0 ? (
                                <>
                                  <button
                                    onClick={() => handleMarkAsClear(inv)}
                                    className="px-2 py-1 rounded-md text-[10px] font-black bg-emerald-600 text-white hover:bg-emerald-700 shadow-xs transition-colors"
                                    title="Record full final payment & mark cleared"
                                  >
                                    Mark as Clear
                                  </button>
                                  <button
                                    onClick={() => {
                                      setSelectedInvoiceForPayment(inv);
                                      setPaymentAmount(inv.balanceAmount);
                                      setIsPaymentModalOpen(true);
                                    }}
                                    className="p-1 text-[#2563EB] hover:bg-blue-50 rounded-lg transition-colors"
                                    title="Record partial payment"
                                  >
                                    <PlusCircle className="w-4 h-4" />
                                  </button>
                                </>
                              ) : (
                                <span className="text-[10px] font-black text-emerald-700 px-2 py-0.5 rounded-md bg-emerald-50">
                                  ✓ Paid
                                </span>
                              )}

                              {inv.paymentHistory && inv.paymentHistory.length > 0 && (
                                <button
                                  onClick={() => {
                                    const latestReceipt = inv.paymentHistory[inv.paymentHistory.length - 1].receiptNumber;
                                    handleViewReceipt(latestReceipt);
                                  }}
                                  className="p-1 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                                  title="View Payment Receipt"
                                >
                                  <FileText className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}

      {/* Manual Purchase Entry Modal (Requirements 7 & 8) */}
      <AnimatePresence>
        {isEntryModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0F172A]/60 backdrop-blur-xs">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-2xl shadow-2xl border-[1.5px] border-[#D5DFED] w-full max-w-3xl overflow-hidden max-h-[90vh] flex flex-col"
            >
              <div className="p-4 bg-[#172554] text-white flex items-center justify-between shrink-0">
                <div className="flex items-center space-x-2">
                  {editingInvoiceId ? (
                    <Edit2 className="w-4 h-4 text-emerald-400" />
                  ) : (
                    <Truck className="w-4 h-4 text-emerald-400" />
                  )}
                  <h3 className="text-sm font-black uppercase tracking-wider">
                    {editingInvoiceId ? 'Edit Supplier Purchase Entry' : 'Supplier Purchase Entry Form'}
                  </h3>
                </div>
                <button onClick={closeEntryModal} className="text-slate-300 hover:text-white p-1">
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleSaveInvoice} className="p-5 space-y-4 overflow-y-auto flex-1">
                {/* 1. Supplier & Invoice Information (Requirement 8) */}
                <div className="p-3.5 rounded-xl bg-[#EEF2F8]/70 border border-[#D5DFED] space-y-3">
                  <h4 className="text-xs font-black text-[#172554] uppercase tracking-wider flex items-center gap-1.5">
                    <Building className="w-3.5 h-3.5 text-blue-600" />
                    <span>1. Supplier & Invoice Information</span>
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {/* 1. Supplier Name */}
                    <div>
                      <label className="label-modern">
                        Supplier Name <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        list="suppliers-entry-list"
                        value={entrySupplierName}
                        onChange={(e) => handleSupplierSelect(e.target.value)}
                        placeholder="e.g. Luxottica India"
                        className="input-modern font-bold text-navy text-xs"
                        required
                      />
                      <datalist id="suppliers-entry-list">
                        {suppliersList.map((s) => (
                          <option key={s.id} value={s.supplierName} />
                        ))}
                      </datalist>
                    </div>

                    {/* 2. Contact Person Name */}
                    <div>
                      <label className="label-modern">Contact Person Name</label>
                      <input
                        type="text"
                        value={entryContactPerson}
                        onChange={(e) => setEntryContactPerson(e.target.value)}
                        placeholder="e.g. Vikram Malhotra"
                        className="input-modern font-bold text-xs"
                      />
                    </div>

                    {/* 3. Contact Phone Number */}
                    <div>
                      <label className="label-modern">Contact Phone Number</label>
                      <input
                        type="tel"
                        value={entryMobileNumber}
                        onChange={(e) => setEntryMobileNumber(e.target.value)}
                        placeholder="e.g. 9811223344"
                        className="input-modern font-mono font-bold text-xs"
                      />
                    </div>

                    {/* 4. Invoice Number */}
                    <div>
                      <label className="label-modern">
                        Invoice Number <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={entryInvoiceNumber}
                        onChange={(e) => setEntryInvoiceNumber(e.target.value.toUpperCase())}
                        placeholder="e.g. LUX-2026-901"
                        className="input-modern font-mono font-black uppercase text-[#2563EB] text-xs"
                        required
                      />
                    </div>

                    {/* 5. Invoice Date */}
                    <div>
                      <label className="label-modern">Invoice Date</label>
                      <input
                        type="date"
                        value={entryInvoiceDate}
                        onChange={(e) => setEntryInvoiceDate(e.target.value)}
                        className="input-modern font-bold text-xs cursor-pointer"
                        required
                      />
                    </div>

                    {/* 6. Invoice Time */}
                    <div>
                      <label className="label-modern">Invoice Time</label>
                      <input
                        type="text"
                        value={entryInvoiceTime}
                        onChange={(e) => setEntryInvoiceTime(e.target.value)}
                        placeholder="11:30 AM"
                        className="input-modern font-bold text-xs"
                      />
                    </div>
                  </div>
                </div>

                {/* 2. Optical Products Received (Requirement 1: Price field & Line calculations) */}
                <div className="p-3.5 rounded-xl bg-white border border-[#D5DFED] space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-black text-[#172554] uppercase tracking-wider flex items-center gap-1.5">
                      <Layers className="w-3.5 h-3.5 text-teal-600" />
                      <span>2. Optical Products Received ({entryProducts.length})</span>
                    </h4>
                    <button
                      type="button"
                      onClick={handleAddEntryProduct}
                      className="px-2.5 py-1 bg-teal-50 border border-teal-200 text-teal-700 hover:bg-teal-100 rounded-lg text-xs font-bold flex items-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>+ Add Product Line</span>
                    </button>
                  </div>

                  <div className="space-y-3">
                    {entryProducts.map((p, idx) => {
                      const qty = Math.max(0, Number(p.quantity) || 0);
                      const unitPrice = Math.max(0, Number(p.price) || 0);
                      const lineTotal = qty * unitPrice;

                      return (
                        <div key={idx} className="p-3 rounded-xl bg-[#EEF2F8]/60 border border-[#D5DFED] space-y-2">
                          <div className="flex items-center justify-between text-xs font-bold text-slate-600">
                            <span className="flex items-center gap-2">
                              <span>Product Line #{idx + 1}</span>
                              <span className="px-2 py-0.5 rounded-md bg-white border border-[#D5DFED] text-[11px] font-mono text-slate-700">
                                Line Total: <strong className="text-emerald-700">{formatINR(lineTotal)}</strong>
                              </span>
                            </span>
                            {entryProducts.length > 1 && (
                              <button
                                type="button"
                                onClick={() => handleRemoveEntryProduct(idx)}
                                className="text-slate-400 hover:text-rose-600 p-0.5"
                                title="Remove Line"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>

                          {/* Fields: Brand Name, Category, Product Identification, Unique Number, Quantity, Price per Product (₹) (Requirement 2) */}
                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2.5">
                            {/* 1. Brand Name */}
                            <div className="lg:col-span-2">
                              <label className="label-modern">
                                Brand Name <span className="text-rose-500">*</span>
                              </label>
                              <input
                                type="text"
                                value={p.brandName}
                                onChange={(e) => updateEntryProductField(idx, 'brandName', e.target.value)}
                                placeholder="e.g. OCTAVIA"
                                className="input-modern text-xs font-bold"
                                required
                              />
                            </div>

                            {/* 2. Category */}
                            <div className="lg:col-span-2">
                              <label className="label-modern">Category</label>
                              <select
                                value={p.productType}
                                onChange={(e) => updateEntryProductField(idx, 'productType', e.target.value)}
                                className="input-modern text-xs font-bold cursor-pointer"
                              >
                                <option value="FRAME">👓 Frame</option>
                                <option value="LENS">🔍 Lens</option>
                              </select>
                            </div>

                            {/* 3. Product Identification */}
                            <div className="lg:col-span-3">
                              <label className="label-modern">
                                Product Identification <span className="text-rose-500">*</span>
                              </label>
                              <input
                                type="text"
                                value={p.productIdentification}
                                onChange={(e) => updateEntryProductField(idx, 'productIdentification', e.target.value)}
                                placeholder="e.g. M-259416-2250, RB Classic"
                                className="input-modern text-xs font-bold text-slate-800"
                                required
                              />
                            </div>

                            {/* 4. Unique Number */}
                            <div className="lg:col-span-2">
                              <label className="label-modern">
                                Unique Number <span className="text-rose-500">*</span>
                              </label>
                              <input
                                type="text"
                                value={p.brandUniqueNumber}
                                onChange={(e) => updateEntryProductField(idx, 'brandUniqueNumber', e.target.value.toUpperCase())}
                                placeholder="e.g. 019674"
                                className="input-modern text-xs font-mono font-bold uppercase text-[#2563EB]"
                                required
                              />
                            </div>

                            {/* 5. Quantity */}
                            <div className="lg:col-span-1">
                              <label className="label-modern">
                                Qty <span className="text-rose-500">*</span>
                              </label>
                              <input
                                type="number"
                                min="1"
                                value={p.quantity}
                                onChange={(e) => updateEntryProductField(idx, 'quantity', e.target.value)}
                                className="input-modern text-xs font-bold font-mono text-center px-1"
                                required
                              />
                            </div>

                            {/* 6. Price per Product (₹) */}
                            <div className="lg:col-span-2">
                              <label className="label-modern">
                                Price per Product (₹) <span className="text-rose-500">*</span>
                              </label>
                              <div className="relative">
                                <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-xs">₹</span>
                                <input
                                  type="number"
                                  min="0"
                                  value={p.price}
                                  onChange={(e) => updateEntryProductField(idx, 'price', e.target.value === '' ? '' : Number(e.target.value))}
                                  placeholder="e.g. 290"
                                  className="input-modern text-xs font-bold font-mono pl-6 text-[#2563EB]"
                                  required
                                />
                              </div>
                            </div>
                          </div>

                          {/* Calculated Amount Display per product line */}
                          <div className="flex items-center justify-between text-[11px] bg-white/80 px-2.5 py-1 rounded-lg border border-slate-200/80">
                            <span className="text-slate-500 font-medium">
                              Calculation: <span className="font-bold text-slate-700">{qty} unit{qty !== 1 ? 's' : ''} × {formatINR(unitPrice)}</span>
                            </span>
                            <span className="font-bold text-emerald-700 font-mono">
                              Total Product Amount: {formatINR(lineTotal)}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* 3. Payment & Settlement Details */}
                <div className="p-3.5 rounded-xl bg-[#EEF2F8]/70 border border-[#D5DFED] space-y-3">
                  <h4 className="text-xs font-black text-[#172554] uppercase tracking-wider flex items-center gap-1.5">
                    <CreditCard className="w-3.5 h-3.5 text-indigo-600" />
                    <span>3. Payment & Settlement Details</span>
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    <div>
                      <label className="label-modern">
                        Net Invoice Price (₹) <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="number"
                        min="1"
                        value={entryNetPrice}
                        onChange={(e) => setEntryNetPrice(e.target.value === '' ? '' : Number(e.target.value))}
                        placeholder="e.g. 25000"
                        className="input-modern font-mono font-black text-[#2563EB] text-xs"
                        required
                      />
                    </div>

                    <div>
                      <label className="label-modern">Advance Paid Amount (₹)</label>
                      <input
                        type="number"
                        min="0"
                        value={entryAdvanceAmount}
                        onChange={(e) => setEntryAdvanceAmount(e.target.value === '' ? '' : Number(e.target.value))}
                        placeholder="0"
                        className="input-modern font-mono font-bold text-emerald-700 text-xs"
                      />
                      <span className="text-[10px] text-slate-500 mt-0.5 block">Initial amount paid to supplier</span>
                    </div>

                    <div>
                      <label className="label-modern">Payment Method</label>
                      <select
                        value={entryPaymentType}
                        onChange={(e) => setEntryPaymentType(e.target.value)}
                        className="input-modern font-bold text-xs cursor-pointer"
                      >
                        <option value="Bank Transfer">Bank Transfer (NEFT/RTGS)</option>
                        <option value="UPI">UPI / Google Pay</option>
                        <option value="Cash">Cash</option>
                        <option value="Cheque">Cheque</option>
                        <option value="Credit Card">Credit Card</option>
                      </select>
                    </div>

                    <div>
                      <label className="label-modern">Remaining Balance</label>
                      <div className="h-10 px-3 rounded-xl bg-white border border-[#D5DFED] flex items-center justify-end font-mono font-black text-rose-600 text-xs">
                        {formatINR(
                          Math.max(
                            0,
                            (entryNetPrice !== '' ? Number(entryNetPrice) : 0) - (Number(entryAdvanceAmount) || 0)
                          )
                        )}
                      </div>
                      <span className="text-[10px] text-slate-500 mt-0.5 block text-right font-medium">Net Price − Advance</span>
                    </div>
                  </div>
                </div>

                <div className="pt-2 flex items-center justify-end space-x-2">
                  <button
                    type="button"
                    onClick={closeEntryModal}
                    className="btn-secondary py-2 px-4 text-xs"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={savingInvoice}
                    className="btn-primary py-2 px-5 text-xs font-bold bg-emerald-600 hover:bg-emerald-700"
                  >
                    {savingInvoice
                      ? 'Saving Changes...'
                      : editingInvoiceId
                      ? 'Save Changes'
                      : 'Save Supplier Invoice & Intake Stock'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Import Supplier PDF Modal (Requirement 2: Quotations & Invoices Archive) */}
      <AnimatePresence>
        {isPdfModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0F172A]/60 backdrop-blur-xs">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-2xl shadow-2xl border-[1.5px] border-[#D5DFED] w-full max-w-lg overflow-hidden flex flex-col"
            >
              <div className="p-4 bg-gradient-to-r from-[#172554] to-indigo-900 text-white flex items-center justify-between shrink-0">
                <div className="flex items-center space-x-2">
                  <FileUp className="w-4 h-4 text-indigo-300" />
                  <h3 className="text-sm font-black uppercase tracking-wider">
                    Import Supplier PDF Document
                  </h3>
                </div>
                <button onClick={resetPdfModal} className="text-slate-300 hover:text-white p-1">
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleUploadPdf} className="p-5 space-y-4 overflow-y-auto max-h-[85vh]">
                {/* Information Callout */}
                <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 text-amber-900 text-xs flex items-start gap-2.5">
                  <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-black block uppercase text-[10px] tracking-wide text-amber-800">
                      Archive & Storage Only:
                    </span>
                    <p className="text-[11px] leading-relaxed text-amber-800 mt-0.5">
                      Uploaded PDFs are securely stored in private cloud storage for audit and viewing. PDF import does <strong>NOT</strong> create purchase entries, modify stock, or change financial ledgers.
                    </p>
                  </div>
                </div>

                {/* PDF File Input */}
                <div>
                  <label className="label-modern">
                    Select PDF Document <span className="text-rose-500">*</span>
                  </label>
                  <div className="mt-1 flex justify-center px-4 pt-5 pb-6 border-2 border-dashed border-[#D5DFED] hover:border-indigo-500 rounded-xl bg-[#EEF2F8]/50 transition-all cursor-pointer relative">
                    <input
                      type="file"
                      accept="application/pdf,.pdf"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          if (file.size > 15 * 1024 * 1024) {
                            toast.error('File size exceeds 15 MB limit');
                            return;
                          }
                          setPdfFile(file);
                        }
                      }}
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                      required
                    />
                    <div className="space-y-1 text-center">
                      <FileText className="mx-auto h-8 w-8 text-indigo-600" />
                      <div className="text-xs text-slate-700">
                        {pdfFile ? (
                          <span className="font-black text-indigo-700">{pdfFile.name} ({(pdfFile.size / 1024 / 1024).toFixed(2)} MB)</span>
                        ) : (
                          <>
                            <span className="font-extrabold text-indigo-600 hover:text-indigo-500">
                              Choose a PDF file
                            </span>
                            <span className="text-slate-500"> or drag and drop</span>
                          </>
                        )}
                      </div>
                      <p className="text-[10px] text-slate-400">PDF documents up to 15 MB</p>
                    </div>
                  </div>
                </div>

                {/* Document Metadata Fields */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {/* Supplier Name */}
                  <div className="sm:col-span-2">
                    <label className="label-modern">
                      Supplier Name <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      list="pdf-suppliers-list"
                      value={pdfSupplierName}
                      onChange={(e) => setPdfSupplierName(e.target.value)}
                      placeholder="e.g. Luxottica India"
                      className="input-modern text-xs font-bold"
                      required
                    />
                    <datalist id="pdf-suppliers-list">
                      {suppliersList.map((s) => (
                        <option key={s.id} value={s.supplierName} />
                      ))}
                    </datalist>
                  </div>

                  {/* Invoice / Quotation Number */}
                  <div>
                    <label className="label-modern">
                      Invoice / Quotation # <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={pdfInvoiceNumber}
                      onChange={(e) => setPdfInvoiceNumber(e.target.value.toUpperCase())}
                      placeholder="e.g. LUX-9921"
                      className="input-modern font-mono font-black uppercase text-[#2563EB] text-xs"
                      required
                    />
                  </div>

                  {/* Document Type */}
                  <div>
                    <label className="label-modern">
                      Document Type <span className="text-rose-500">*</span>
                    </label>
                    <select
                      value={pdfDocumentType}
                      onChange={(e) => setPdfDocumentType(e.target.value as any)}
                      className="input-modern text-xs font-bold cursor-pointer"
                    >
                      <option value="INVOICE">📄 Supplier Invoice</option>
                      <option value="QUOTATION">📑 Supplier Quotation</option>
                    </select>
                  </div>

                  {/* Document Date */}
                  <div className="sm:col-span-2">
                    <label className="label-modern">
                      Document Date <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="date"
                      value={pdfDocumentDate}
                      onChange={(e) => setPdfDocumentDate(e.target.value)}
                      className="input-modern text-xs font-bold cursor-pointer"
                      required
                    />
                  </div>

                  {/* Optional Notes */}
                  <div className="sm:col-span-2">
                    <label className="label-modern">Optional Notes / Remarks</label>
                    <textarea
                      rows={2}
                      value={pdfNotes}
                      onChange={(e) => setPdfNotes(e.target.value)}
                      placeholder="e.g. Seasonal quotation including 10% discount on frames"
                      className="input-modern text-xs font-medium"
                    />
                  </div>
                </div>

                <div className="pt-2 flex items-center justify-end space-x-2">
                  <button
                    type="button"
                    onClick={resetPdfModal}
                    className="btn-secondary py-2 px-4 text-xs"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={uploadingPdf}
                    className="btn-primary py-2 px-5 text-xs font-bold bg-indigo-600 hover:bg-indigo-700 flex items-center gap-1.5"
                  >
                    <FileUp className="w-3.5 h-3.5" />
                    <span>{uploadingPdf ? 'Uploading to Storage...' : 'Upload & Archive PDF'}</span>
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Import Supplier Invoices Excel Modal */}
      <AnimatePresence>
        {isImportModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0F172A]/60 backdrop-blur-xs">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-2xl shadow-2xl border-[1.5px] border-[#D5DFED] w-full max-w-lg overflow-hidden flex flex-col"
            >
              <div className="p-4 bg-gradient-to-r from-[#172554] to-emerald-900 text-white flex items-center justify-between shrink-0">
                <div className="flex items-center space-x-2">
                  <Upload className="w-4 h-4 text-emerald-300" />
                  <h3 className="text-sm font-black uppercase tracking-wider">
                    Import Supplier Invoices (Excel)
                  </h3>
                </div>
                <button
                  onClick={() => {
                    setIsImportModalOpen(false);
                    setImportFile(null);
                  }}
                  className="text-slate-300 hover:text-white p-1"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleImportExcel} className="p-5 space-y-4">
                <div className="p-3.5 bg-emerald-50/80 border border-emerald-200 rounded-xl text-xs text-emerald-950 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-extrabold flex items-center gap-1.5 text-emerald-900">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>Upload Supplier Invoices Spreadsheet (.xlsx, .xls)</span>
                    </p>
                    <button
                      type="button"
                      onClick={handleDownloadImportTemplate}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white border border-emerald-300 text-emerald-800 hover:bg-emerald-100 text-[11px] font-extrabold shadow-2xs transition-colors"
                    >
                      <Download className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Download Template</span>
                    </button>
                  </div>
                  <p className="text-[11px] text-emerald-800 leading-relaxed">
                    Supports spreadsheets with columns: <strong>Supplier Name</strong>, <strong>Contact Person</strong>, <strong>Invoice Number</strong>, <strong>Invoice Date</strong>, <strong>Invoice Time</strong>, <strong>Brand Name</strong>, <strong>Product Identification</strong>, <strong>Unique Number</strong>, <strong>Category</strong>, <strong>Quantity</strong>, <strong>Price</strong>, <strong>Place</strong>, <strong>Net Invoice Amount</strong>, <strong>Advance Amount</strong>, <strong>Payment Method</strong>.
                  </p>
                  <p className="text-[10px] text-slate-500 font-medium">
                    * Duplicate invoices with identical Supplier Name & Invoice Number are automatically skipped to safeguard existing stock records.
                  </p>
                </div>

                <div className="border-2 border-dashed border-[#D5DFED] hover:border-emerald-500 rounded-xl p-6 text-center bg-[#EEF2F8]/40 transition-colors relative">
                  <input
                    type="file"
                    accept=".xlsx,.xls,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel"
                    id="supplier-excel-import-file"
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                    onChange={(e) => {
                      if (e.target.files && e.target.files[0]) {
                        setImportFile(e.target.files[0]);
                      }
                    }}
                  />
                  <div className="space-y-2 pointer-events-none">
                    <Upload className="w-8 h-8 text-emerald-600 mx-auto" />
                    <p className="text-xs font-bold text-navy">
                      {importFile ? importFile.name : 'Click or drag & drop Excel invoice file here'}
                    </p>
                    <p className="text-[10px] text-slate-400">
                      {importFile
                        ? `${(importFile.size / 1024).toFixed(1)} KB`
                        : 'Supports Excel spreadsheets (.xlsx, .xls) up to 15 MB'}
                    </p>
                  </div>
                </div>

                <div className="pt-2 flex items-center justify-end space-x-2">
                  <button
                    type="button"
                    onClick={() => {
                      setIsImportModalOpen(false);
                      setImportFile(null);
                    }}
                    className="btn-secondary py-2 px-4 text-xs"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={!importFile || importingExcel}
                    className="btn-primary py-2 px-5 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 flex items-center gap-1.5"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>{importingExcel ? 'Importing Invoices...' : 'Import Invoices'}</span>
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Record Partial Payment Modal */}
      <AnimatePresence>
        {isPaymentModalOpen && selectedInvoiceForPayment && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0F172A]/60 backdrop-blur-xs">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-2xl shadow-2xl border-[1.5px] border-[#D5DFED] w-full max-w-md overflow-hidden"
            >
              <div className="p-4 bg-[#172554] text-white flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <CreditCard className="w-4 h-4 text-emerald-400" />
                  <h3 className="text-sm font-black uppercase tracking-wider">
                    Record Payment: #{selectedInvoiceForPayment.invoiceNumber}
                  </h3>
                </div>
                <button onClick={() => setIsPaymentModalOpen(false)} className="text-slate-300 hover:text-white p-1">
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleRecordPartialPayment} className="p-5 space-y-4">
                <div className="p-3 bg-[#EEF2F8] rounded-xl text-xs space-y-1">
                  <p className="font-bold text-navy">
                    Supplier: {selectedInvoiceForPayment.supplierName}
                  </p>
                  <p className="font-mono text-slate-600">
                    Outstanding Balance: <span className="font-bold text-rose-600">{formatINR(selectedInvoiceForPayment.balanceAmount)}</span>
                  </p>
                </div>

                <div>
                  <label className="label-modern">Payment Amount (₹)</label>
                  <input
                    type="number"
                    min="1"
                    max={selectedInvoiceForPayment.balanceAmount}
                    value={paymentAmount}
                    onChange={(e) => setPaymentAmount(e.target.value === '' ? '' : Number(e.target.value))}
                    className="input-modern font-mono font-black text-emerald-700 text-sm"
                    required
                  />
                </div>

                <div>
                  <label className="label-modern">Payment Method</label>
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    className="input-modern font-bold text-xs cursor-pointer"
                  >
                    <option value="Bank Transfer">Bank Transfer (NEFT/RTGS)</option>
                    <option value="UPI">UPI / Google Pay</option>
                    <option value="Cash">Cash</option>
                    <option value="Cheque">Cheque</option>
                    <option value="Credit Card">Credit Card</option>
                  </select>
                </div>

                <div>
                  <label className="label-modern">Transaction / Reference Number</label>
                  <input
                    type="text"
                    value={paymentRefNumber}
                    onChange={(e) => setPaymentRefNumber(e.target.value)}
                    placeholder="e.g. UTR12345678"
                    className="input-modern font-mono text-xs font-bold"
                  />
                </div>

                <div>
                  <label className="label-modern">Notes</label>
                  <input
                    type="text"
                    value={paymentNotes}
                    onChange={(e) => setPaymentNotes(e.target.value)}
                    placeholder="e.g. Part payment against invoice"
                    className="input-modern text-xs"
                  />
                </div>

                <div className="pt-2 border-t border-[#D5DFED] flex items-center justify-end space-x-2">
                  <button
                    type="button"
                    onClick={() => setIsPaymentModalOpen(false)}
                    className="btn-secondary py-2 px-4 text-xs"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submittingPayment}
                    className="btn-primary py-2 px-5 text-xs font-bold bg-emerald-600 hover:bg-emerald-700"
                  >
                    {submittingPayment ? 'Recording...' : 'Submit Payment & Generate Receipt'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Supplier Profile & History Modal */}
      <AnimatePresence>
        {isProfileModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0F172A]/60 backdrop-blur-xs">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-2xl shadow-2xl border-[1.5px] border-[#D5DFED] w-full max-w-3xl overflow-hidden flex flex-col max-h-[88vh]"
            >
              <div className="p-4 bg-[#172554] text-white flex items-center justify-between shrink-0">
                <div className="flex items-center space-x-2">
                  <Building className="w-4 h-4 text-cyan-300" />
                  <h3 className="text-sm font-black uppercase tracking-wider">
                    Supplier Profile & Chronological Payment History
                  </h3>
                </div>
                <button onClick={() => setIsProfileModalOpen(false)} className="text-slate-300 hover:text-white p-1">
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-5 overflow-y-auto flex-1 space-y-4">
                {profileLoading || !supplierProfileData ? (
                  <div className="py-20 flex justify-center">
                    <LoadingSpinner size="md" />
                  </div>
                ) : (
                  <>
                    <div className="p-4 rounded-xl bg-[#EEF2F8] border border-[#D5DFED] space-y-3">
                      <div className="flex items-center justify-between border-b border-slate-200/60 pb-2">
                        <div className="flex items-center gap-2">
                          <Building className="w-4 h-4 text-blue-600" />
                          <span className="text-xs font-black text-[#172554] uppercase tracking-wider">Vendor Profile</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            const found = suppliersList.find(
                              (s) => s.supplierName.toLowerCase() === supplierProfileData.supplier.supplierName.toLowerCase()
                            ) || supplierProfileData.supplier;
                            openEditSupplierModal(found as any);
                          }}
                          className="px-2.5 py-1 bg-white hover:bg-blue-50 text-[#2563EB] border border-blue-200 rounded-lg text-xs font-bold flex items-center gap-1 shadow-2xs"
                        >
                          <Edit2 className="w-3 h-3" />
                          <span>Edit Supplier Details</span>
                        </button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                        <div>
                          <p className="text-[10px] font-bold text-slate-500 uppercase">Supplier Name</p>
                          <p className="text-sm font-black text-[#172554] mt-0.5">
                            {supplierProfileData.supplier.supplierName}
                          </p>
                        </div>
                        <div>
                          <p className="text-[10px] font-bold text-slate-500 uppercase">Contact Info</p>
                          <p className="text-xs font-semibold text-slate-700 mt-0.5">
                            {supplierProfileData.supplier.contactPerson || '—'}
                            {supplierProfileData.supplier.mobileNumber ? ` (+91 ${supplierProfileData.supplier.mobileNumber})` : ''}
                          </p>
                          {supplierProfileData.supplier.email && (
                            <p className="text-[10px] text-slate-500 mt-0.5">{supplierProfileData.supplier.email}</p>
                          )}
                        </div>
                        <div>
                          <p className="text-[10px] font-bold text-slate-500 uppercase">Total Purchases</p>
                          <p className="text-sm font-mono font-black text-[#2563EB] mt-0.5">
                            {formatINR(supplierProfileData.totalPurchaseAmount)}
                          </p>
                        </div>
                        <div>
                          <p className="text-[10px] font-bold text-slate-500 uppercase">Outstanding Balance</p>
                          <p className="text-sm font-mono font-black text-rose-600 mt-0.5">
                            {formatINR(supplierProfileData.outstandingBalance)}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <h4 className="text-xs font-black text-[#172554] uppercase tracking-wider flex items-center gap-1.5">
                        <History className="w-3.5 h-3.5 text-indigo-600" />
                        <span>All Payment Transactions ({supplierProfileData.paymentHistory.length})</span>
                      </h4>

                      {supplierProfileData.paymentHistory.length === 0 ? (
                        <p className="text-xs text-slate-500 py-4 text-center">No payment transactions recorded yet.</p>
                      ) : (
                        <table className="w-full text-left border-collapse text-xs">
                          <thead>
                            <tr className="bg-[#EEF2F8] text-[#172554] font-black uppercase text-[10px] tracking-wider border-b border-[#D5DFED]">
                              <th className="py-2.5 px-3">Receipt #</th>
                              <th className="py-2.5 px-3">Invoice #</th>
                              <th className="py-2.5 px-3">Date & Time</th>
                              <th className="py-2.5 px-3">Method</th>
                              <th className="py-2.5 px-3 text-right">Amount Paid</th>
                              <th className="py-2.5 px-3 text-right">Remaining Balance</th>
                              <th className="py-2.5 px-3 text-center">Receipt</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#D5DFED] font-semibold text-[#172554]">
                            {supplierProfileData.paymentHistory.map((p, idx) => (
                              <tr key={idx} className="hover:bg-blue-50/30">
                                <td className="py-2 px-3 font-mono font-black text-[#2563EB]">
                                  {p.receiptNumber}
                                </td>
                                <td className="py-2 px-3 font-mono font-bold">
                                  {p.invoiceNumber}
                                </td>
                                <td className="py-2 px-3 text-slate-500 font-mono text-[11px]">
                                  {p.date} {p.time}
                                </td>
                                <td className="py-2 px-3">
                                  {p.paymentMethod}
                                </td>
                                <td className="py-2 px-3 text-right font-mono font-black text-emerald-700">
                                  {formatINR(p.amount)}
                                </td>
                                <td className="py-2 px-3 text-right font-mono text-slate-500">
                                  {formatINR(p.remainingBalance)}
                                </td>
                                <td className="py-2 px-3 text-center">
                                  <button
                                    onClick={() => handleViewReceipt(p.receiptNumber)}
                                    className="p-1 text-slate-500 hover:text-indigo-600 rounded-lg"
                                    title="View & Download Receipt"
                                  >
                                    <FileText className="w-3.5 h-3.5" />
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      )}
                    </div>
                  </>
                )}
              </div>

              <div className="p-3 bg-[#EEF2F8] border-t border-[#D5DFED] flex justify-end shrink-0">
                <button
                  type="button"
                  onClick={() => setIsProfileModalOpen(false)}
                  className="btn-secondary py-1.5 px-4 text-xs"
                >
                  Close
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Add / Edit Supplier Modal (Requirement 1: Add/Edit supplier details) */}
      <AnimatePresence>
        {isSupplierModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0F172A]/60 backdrop-blur-xs">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-2xl shadow-2xl border-[1.5px] border-[#D5DFED] w-full max-w-lg overflow-hidden flex flex-col"
            >
              <div className="p-4 bg-[#172554] text-white flex items-center justify-between shrink-0">
                <div className="flex items-center space-x-2">
                  <Building className="w-4 h-4 text-emerald-400" />
                  <h3 className="text-sm font-black uppercase tracking-wider">
                    {editingSupplier ? 'Edit Supplier Details' : 'Add New Supplier Vendor'}
                  </h3>
                </div>
                <button
                  onClick={() => setIsSupplierModalOpen(false)}
                  className="text-slate-300 hover:text-white p-1"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleSaveSupplier} className="p-5 space-y-3.5">
                <div>
                  <label className="label-modern">
                    Supplier Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={supplierFormName}
                    onChange={(e) => setSupplierFormName(e.target.value)}
                    placeholder="e.g. Suryaa Opticals, Luxottica"
                    className="input-modern font-bold text-navy text-xs"
                    required
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="label-modern">Contact Person Name</label>
                    <input
                      type="text"
                      value={supplierFormContactPerson}
                      onChange={(e) => setSupplierFormContactPerson(e.target.value)}
                      placeholder="e.g. Mahendra Kumar"
                      className="input-modern font-semibold text-xs"
                    />
                  </div>

                  <div>
                    <label className="label-modern">Mobile / Contact Phone</label>
                    <input
                      type="tel"
                      value={supplierFormMobile}
                      onChange={(e) => setSupplierFormMobile(e.target.value)}
                      placeholder="e.g. 8897757012"
                      className="input-modern font-mono font-semibold text-xs"
                    />
                  </div>
                </div>

                <div>
                  <label className="label-modern">Email Address</label>
                  <input
                    type="email"
                    value={supplierFormEmail}
                    onChange={(e) => setSupplierFormEmail(e.target.value)}
                    placeholder="e.g. supplier@example.com"
                    className="input-modern font-semibold text-xs"
                  />
                </div>

                <div>
                  <label className="label-modern">Business Address / Shop Location</label>
                  <textarea
                    rows={2}
                    value={supplierFormAddress}
                    onChange={(e) => setSupplierFormAddress(e.target.value)}
                    placeholder="e.g. #13-29-2/3, KGH Up Road, Opp. Prahlada Kalyana Mandapam, Visakhapatnam - 530002"
                    className="input-modern text-xs resize-none"
                  />
                </div>

                <div className="pt-3 border-t border-[#D5DFED] flex items-center justify-end space-x-2">
                  <button
                    type="button"
                    onClick={() => setIsSupplierModalOpen(false)}
                    className="btn-secondary py-2 px-4 text-xs"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={savingSupplier}
                    className="btn-primary py-2 px-5 text-xs font-bold"
                  >
                    {savingSupplier ? 'Saving...' : editingSupplier ? 'Save Changes' : 'Register Supplier'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Supplier Receipt Modal (Redesigned Clean Premium Business Invoice Style - Requirement 3) */}
      <AnimatePresence>
        {isReceiptModalOpen && activeReceiptData && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-[#0F172A]/70 backdrop-blur-xs overflow-y-auto">
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              className="bg-white rounded-2xl shadow-2xl border-[1.5px] border-[#D5DFED] w-full max-w-3xl overflow-hidden flex flex-col my-auto max-h-[92vh]"
            >
              {/* Modal Top Bar */}
              <div className="p-3.5 sm:p-4 bg-[#172554] text-white flex items-center justify-between shrink-0">
                <div className="flex items-center space-x-2">
                  <FileText className="w-4 h-4 text-teal-400" />
                  <h3 className="text-xs sm:text-sm font-black uppercase tracking-wider">
                    Supplier Payment Receipt — {activeReceiptData.receiptNumber}
                  </h3>
                </div>
                <button
                  onClick={() => setIsReceiptModalOpen(false)}
                  className="text-slate-300 hover:text-white p-1 rounded-lg hover:bg-white/10 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Printable Invoice Container */}
              <div id="supplier-receipt-content" className="p-5 sm:p-7 space-y-5 text-xs text-[#172554] overflow-y-auto flex-1">
                {/* Receipt Header */}
                <div className="flex flex-col sm:flex-row sm:items-start justify-between pb-4 border-b-2 border-[#172554] gap-4">
                  <div>
                    <h1 className="text-xl sm:text-2xl font-black text-[#172554] tracking-tight">
                      SRI SAI SMART OPTICALS
                    </h1>
                    <p className="text-xs font-bold text-[#0D9488] uppercase tracking-wider mt-0.5">
                      Supplier Payment Receipt
                    </p>
                    <p className="text-[11px] text-slate-500 font-medium mt-1">
                      A Clear Vision for Better Business • Official Accounts Disbursement Voucher
                    </p>
                  </div>
                  <div className="sm:text-right shrink-0 bg-[#EEF2F8] p-3 rounded-xl border border-[#D5DFED]">
                    <span className="text-[10px] font-black uppercase tracking-widest text-slate-500 block">
                      Receipt Number
                    </span>
                    <span className="font-mono font-black text-base sm:text-lg text-[#2563EB]">
                      {activeReceiptData.receiptNumber}
                    </span>
                    <span className="block text-[10px] font-bold text-slate-500 mt-1">
                      Date: {activeReceiptData.paymentDate} • {activeReceiptData.paymentTime || '12:00 PM'}
                    </span>
                  </div>
                </div>

                {/* Meta Information Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {/* Supplier Card */}
                  <div className="p-3.5 rounded-xl bg-[#EEF2F8]/80 border border-[#D5DFED] space-y-1">
                    <p className="text-[10px] font-black text-[#0D9488] uppercase tracking-wider">
                      Supplier Information
                    </p>
                    <p className="text-sm font-black text-[#172554]">{activeReceiptData.supplierName}</p>
                    <div className="text-[11px] text-slate-600 space-y-0.5 pt-0.5 font-medium">
                      <p>
                        <strong className="text-slate-700">Contact Person:</strong>{' '}
                        {activeReceiptData.contactPerson || activeReceiptData.supplierContact?.contactPerson || 'Authorized Representative'}
                      </p>
                      <p>
                        <strong className="text-slate-700">Contact Number:</strong>{' '}
                        {activeReceiptData.contactNumber || activeReceiptData.supplierContact?.mobileNumber
                          ? `+91 ${activeReceiptData.contactNumber || activeReceiptData.supplierContact?.mobileNumber}`
                          : '—'}
                      </p>
                      {activeReceiptData.supplierContact?.address && (
                        <p>
                          <strong className="text-slate-700">Address:</strong> {activeReceiptData.supplierContact.address}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Invoice Reference Card */}
                  <div className="p-3.5 rounded-xl bg-[#EEF2F8]/80 border border-[#D5DFED] space-y-1">
                    <p className="text-[10px] font-black text-[#2563EB] uppercase tracking-wider">
                      Invoice & Payment Reference
                    </p>
                    <div className="text-[11px] text-slate-600 space-y-1 font-medium">
                      <p className="flex justify-between">
                        <span className="text-slate-500">Supplier Invoice Number:</span>
                        <span className="font-mono font-bold text-[#172554]">{activeReceiptData.invoiceNumber}</span>
                      </p>
                      <p className="flex justify-between">
                        <span className="text-slate-500">Invoice Date:</span>
                        <span className="font-bold text-[#172554]">{activeReceiptData.invoiceDate}</span>
                      </p>
                      <p className="flex justify-between">
                        <span className="text-slate-500">Payment Date:</span>
                        <span className="font-bold text-[#172554]">{activeReceiptData.paymentDate}</span>
                      </p>
                      <p className="flex justify-between">
                        <span className="text-slate-500">Payment Time:</span>
                        <span className="font-bold text-[#172554]">{activeReceiptData.paymentTime || '12:00 PM'}</span>
                      </p>
                    </div>
                  </div>
                </div>

                {/* Product Details Table (Requirement 3) */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-black text-[#172554] uppercase tracking-wider flex items-center gap-1.5">
                      <Package className="w-3.5 h-3.5 text-[#0D9488]" />
                      <span>Product Details In This Purchase</span>
                    </h4>
                    <span className="text-[10px] font-bold text-slate-500">
                      Total: {activeReceiptData.products?.length || 0} product line(s)
                    </span>
                  </div>

                  <div className="border border-[#D5DFED] rounded-xl overflow-hidden shadow-xs">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-[#172554] text-white text-[10px] font-black uppercase tracking-wider">
                          <th className="py-2.5 px-3 text-center">S.No</th>
                          <th className="py-2.5 px-3">Brand</th>
                          <th className="py-2.5 px-3">Product Name</th>
                          <th className="py-2.5 px-3 text-center">Unique Number</th>
                          <th className="py-2.5 px-3 text-center">Category</th>
                          <th className="py-2.5 px-3 text-center">Quantity</th>
                          <th className="py-2.5 px-3 text-right">Unit Price</th>
                          <th className="py-2.5 px-3 text-right">Total</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#D5DFED] font-semibold text-[#172554]">
                        {(activeReceiptData.products || []).map((p: any, idx: number) => {
                          const unitCost = Number(p.unitCost || p.price || 0);
                          const totalCost = Number(p.totalCost || (unitCost * (p.quantity || 1)));
                          return (
                            <tr key={idx} className="hover:bg-blue-50/30">
                              <td className="py-2 px-3 text-center font-mono text-slate-500">{idx + 1}</td>
                              <td className="py-2 px-3 font-bold text-[#172554]">{p.brandName}</td>
                              <td className="py-2 px-3 text-slate-600 max-w-[140px] truncate">
                                {p.productIdentification || p.brandName || '—'}
                              </td>
                              <td className="py-2 px-3 text-center font-mono font-bold text-[#0D9488]">
                                {p.brandUniqueNumber || '—'}
                              </td>
                              <td className="py-2 px-3 text-center">
                                <span className={`inline-block px-1.5 py-0.5 rounded text-[10px] font-bold ${
                                  p.productType === 'FRAME' ? 'bg-blue-50 text-blue-700' : 'bg-teal-50 text-teal-700'
                                }`}>
                                  {p.productType === 'FRAME' ? 'Frame' : 'Lens'}
                                </span>
                              </td>
                              <td className="py-2 px-3 text-center font-mono font-bold">{p.quantity || 1}</td>
                              <td className="py-2 px-3 text-right font-mono text-slate-600">
                                {unitCost > 0 ? formatINR(unitCost) : '—'}
                              </td>
                              <td className="py-2 px-3 text-right font-mono font-bold text-[#172554]">
                                {totalCost > 0 ? formatINR(totalCost) : '—'}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Financial Summary Box (Requirement 3) */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start pt-2">
                  <div className="p-4 rounded-xl bg-[#EEF2F8] border border-[#D5DFED] space-y-2">
                    <p className="text-[10px] font-black uppercase tracking-wider text-[#172554]">
                      Payment & Settlement Information
                    </p>
                    <div className="text-xs space-y-1 font-semibold text-slate-700">
                      <p className="flex justify-between">
                        <span className="text-slate-500">Payment Method:</span>
                        <span className="font-bold text-[#172554]">{activeReceiptData.paymentMethod || 'Cash'}</span>
                      </p>
                      <p className="flex justify-between">
                        <span className="text-slate-500">Payment Status:</span>
                        <span className={`font-black uppercase px-2 py-0.5 rounded text-[10px] ${
                          (activeReceiptData.remainingBalance || 0) <= 0
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}>
                          {activeReceiptData.paymentStatus || ((activeReceiptData.remainingBalance || 0) <= 0 ? 'CLEARED' : 'PARTIAL')}
                        </span>
                      </p>
                      <p className="flex justify-between">
                        <span className="text-slate-500">Recorded By:</span>
                        <span className="font-bold text-[#172554]">{activeReceiptData.recordedByName || 'Admin'}</span>
                      </p>
                    </div>
                  </div>

                  {/* Totals Breakdown */}
                  <div className="p-4 rounded-xl bg-gradient-to-br from-[#172554] to-[#1e3a8a] text-white shadow-md space-y-2.5">
                    <div className="flex justify-between text-xs text-blue-100/90 font-medium">
                      <span>Net Invoice Amount:</span>
                      <span className="font-mono font-bold">{formatINR(activeReceiptData.netInvoiceAmount)}</span>
                    </div>
                    <div className="flex justify-between text-xs text-blue-100/90 font-medium">
                      <span>Previous Payments:</span>
                      <span className="font-mono font-bold">{formatINR(activeReceiptData.previousPayments || 0)}</span>
                    </div>
                    <div className="flex justify-between text-sm text-teal-300 font-extrabold pt-1 border-t border-white/15">
                      <span>Amount Paid Now:</span>
                      <span className="font-mono text-base font-black text-white">
                        {formatINR(activeReceiptData.amountPaidNow ?? activeReceiptData.amountPaid)}
                      </span>
                    </div>
                    <div className="flex justify-between text-xs pt-1 border-t border-white/15">
                      <span className="text-rose-200 font-semibold">Remaining Balance:</span>
                      <span className="font-mono font-black text-rose-300 text-sm">
                        {(activeReceiptData.remainingBalance || 0) <= 0
                          ? '₹0 (CLEARED)'
                          : formatINR(activeReceiptData.remainingBalance)}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="pt-2 text-[10px] text-slate-400 text-center border-t border-slate-200">
                  This is a computer generated official optical ERP disbursement voucher. Sri Sai Smart Opticals.
                </div>
              </div>

              {/* Modal Footer Controls */}
              <div className="p-3 bg-[#EEF2F8] border-t border-[#D5DFED] flex flex-wrap items-center justify-between gap-2 shrink-0">
                <span className="text-[10px] text-slate-500 font-semibold">
                  A4 Printable Voucher Format • Sri Sai Smart Opticals
                </span>
                <div className="flex items-center space-x-2">
                  <button
                    type="button"
                    onClick={() => {
                      const printContent = document.getElementById('supplier-receipt-content');
                      if (printContent) {
                        const win = window.open('', '', 'height=700,width=900');
                        if (win) {
                          win.document.write('<html><head><title>Supplier Receipt - ' + activeReceiptData.receiptNumber + '</title>');
                          win.document.write('<link rel="stylesheet" href="/src/index.css" />');
                          win.document.write('<style>body{font-family:sans-serif;padding:20px;} table{width:100%;border-collapse:collapse;} th,td{border:1px solid #ddd;padding:8px;text-align:left;}</style>');
                          win.document.write('</head><body>');
                          win.document.write(printContent.innerHTML);
                          win.document.write('</body></html>');
                          win.document.close();
                          win.focus();
                          setTimeout(() => {
                            win.print();
                            win.close();
                          }, 300);
                        }
                      }
                    }}
                    className="btn-secondary py-1.5 px-3.5 text-xs font-bold flex items-center gap-1.5 text-[#172554] border-[#D5DFED] hover:bg-white"
                  >
                    <span>Print Receipt</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      try {
                        downloadSupplierReceiptPdf(activeReceiptData);
                        toast.success('PDF Receipt downloaded!');
                      } catch {
                        toast.error('Failed to download PDF');
                      }
                    }}
                    className="btn-primary py-1.5 px-4 text-xs font-bold flex items-center gap-1.5 bg-[#0D9488] hover:bg-teal-700"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download PDF</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsReceiptModalOpen(false)}
                    className="btn-secondary py-1.5 px-3 text-xs"
                  >
                    Close
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
export default SupplierDashboard;
