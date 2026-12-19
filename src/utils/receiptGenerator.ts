import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { SaleResponse } from '../types';

const formatRs = (amount?: number): string => {
  const num = Number(amount) || 0;
  return `Rs. ${num.toLocaleString('en-IN')}`;
};

const formatDisplayDate = (dateStr?: string): string => {
  if (!dateStr) return 'N/A';
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    return d.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return dateStr;
  }
};

/**
 * Requirement D: Customer Bill & Receipt Generation with Multiple Products Table
 */
export const downloadOrderReceiptPdf = (sale: SaleResponse): void => {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const navy: [number, number, number] = [23, 37, 84];        // #172554
  const royalBlue: [number, number, number] = [37, 99, 235]; // #2563EB
  const teal: [number, number, number] = [13, 148, 136];      // #0D9488
  const slateText: [number, number, number] = [51, 65, 85];
  const mutedText: [number, number, number] = [100, 116, 139];
  const borderCol: [number, number, number] = [213, 223, 237];
  const softBg: [number, number, number] = [238, 242, 248];

  // 1. Top Navy Header Banner
  doc.setFillColor(...navy);
  doc.rect(0, 0, pageWidth, 34, 'F');

  // Accent gradient strip under header
  doc.setFillColor(...teal);
  doc.rect(0, 34, pageWidth, 2.2, 'F');

  // Shop Branding (Left)
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.text('SRI SAI SMART OPTICALS', 15, 16);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(191, 219, 254);
  doc.text('A Clear Vision for Better Business', 15, 23);
  doc.setFontSize(8);
  doc.text('Smart Optical Order Management & Billing Tax Invoice', 15, 28.5);

  // Receipt Title & Sticker Pill (Right)
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text('CUSTOMER RECEIPT / BILL', pageWidth - 15, 14, { align: 'right' });

  doc.setFillColor(...royalBlue);
  doc.roundedRect(pageWidth - 62, 17.5, 47, 8, 2, 2, 'F');
  doc.setFont('courier', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(255, 255, 255);
  doc.text(sale.stickerNumber || 'N/A', pageWidth - 38.5, 22.8, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(191, 219, 254);
  doc.text(`Bill Date: ${formatDisplayDate(sale.saleDate)}`, pageWidth - 15, 30, { align: 'right' });

  // 2. Customer & Order Info Two-Column Cards
  const cardTop = 42;
  const cardHeight = 34;
  const colGap = 6;
  const cardWidth = (pageWidth - 30 - colGap) / 2;

  // Left Card: Customer Details
  doc.setFillColor(...softBg);
  doc.setDrawColor(...borderCol);
  doc.setLineWidth(0.4);
  doc.roundedRect(15, cardTop, cardWidth, cardHeight, 3, 3, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(...royalBlue);
  doc.text('CUSTOMER / PATIENT DETAILS', 20, cardTop + 7);

  doc.setFontSize(11);
  doc.setTextColor(...navy);
  doc.text(sale.customerName || 'Walk-in Customer', 20, cardTop + 14.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(...slateText);
  doc.text(`Mobile: +91 ${sale.customerMobile || 'N/A'}`, 20, cardTop + 21);
  doc.text(`Attended By: ${sale.salespersonName || 'Optical Executive'}`, 20, cardTop + 27.5);

  // Right Card: Order & Delivery Info
  const rightX = 15 + cardWidth + colGap;
  doc.setFillColor(...softBg);
  doc.setDrawColor(...borderCol);
  doc.roundedRect(rightX, cardTop, cardWidth, cardHeight, 3, 3, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(...teal);
  doc.text('ORDER & FULFILLMENT DETAILS', rightX + 5, cardTop + 7);

  const isCleared = (sale.remainingBalance || 0) <= 0;
  const isPartial = !isCleared && (sale.advanceAmount || 0) > 0;
  const payStatusText = isCleared ? 'FULLY PAID' : isPartial ? 'PARTIALLY PAID' : 'PAYMENT PENDING';
  const delStatusText = sale.deliveryStatus === 'DELIVERED' ? 'DELIVERED' : 'PENDING (IN LAB/FITTING)';

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(...slateText);
  doc.text(`Bill Ref / Sticker: ${sale.stickerNumber}`, rightX + 5, cardTop + 14);
  doc.text(`Expected Delivery: ${formatDisplayDate(sale.expectedDeliveryDate)}`, rightX + 5, cardTop + 20.5);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(...(sale.deliveryStatus === 'DELIVERED' ? teal : ([180, 83, 9] as [number, number, number])));
  doc.text(`Delivery: ${delStatusText}`, rightX + 5, cardTop + 26.5);

  doc.setTextColor(...(isCleared ? teal : ([190, 18, 60] as [number, number, number])));
  doc.text(`Payment: ${payStatusText}`, rightX + 5, cardTop + 31.5);

  // 3. Multi-Product Line Items Table (Requirement D)
  const items = Array.isArray(sale.items) && sale.items.length > 0
    ? sale.items
    : [
        {
          brandName: sale.companyName || 'Optical Product',
          productType: (sale.productType === 'LENS' ? 'LENS' : 'FRAME') as 'FRAME' | 'LENS',
          brandUniqueNumber: sale.stickerNumber || 'N/A',
          productIdentification: `${sale.companyName || 'Optical'} (${sale.productType || 'FRAME'})`,
          quantity: 1,
          unitPrice: sale.originalSellingPrice || sale.sellingPrice || 0,
          totalPrice: sale.originalSellingPrice || sale.sellingPrice || 0,
        },
      ];

  const tableRows = items.map((it, idx) => {
    const isLens = it.productType === 'LENS';
    const categoryBadge = isLens ? '[LENS]' : '[FRAME]';
    const qtyText = (it.quantity || 1) > 1 ? `${it.quantity} (x${it.quantity})` : '1';

    return [
      idx + 1,
      it.brandName || 'Optical',
      categoryBadge,
      it.brandUniqueNumber || '—',
      qtyText,
      formatRs(it.unitPrice || 0),
      formatRs(it.totalPrice || 0),
    ];
  });

  autoTable(doc, {
    startY: cardTop + cardHeight + 7,
    margin: { left: 15, right: 15 },
    head: [['S.No', 'Brand Name', 'Product Type', 'Unique No', 'Quantity', 'Unit Price', 'Total']],
    body: tableRows,
    theme: 'grid',
    headStyles: {
      fillColor: navy,
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 8.5,
      halign: 'center',
      cellPadding: 3,
    },
    bodyStyles: {
      fontSize: 9,
      textColor: slateText,
      cellPadding: 3.5,
    },
    columnStyles: {
      0: { halign: 'center', cellWidth: 12 },
      1: { fontStyle: 'bold', textColor: navy },
      2: { halign: 'center', fontStyle: 'bold', textColor: royalBlue },
      3: { halign: 'center', fontStyle: 'bold', textColor: slateText },
      4: { halign: 'center', fontStyle: 'bold' },
      5: { halign: 'right' },
      6: { halign: 'right', fontStyle: 'bold', textColor: navy },
    },
  });

  // 4. Financial Calculation Summary (Requirement D)
  let currentY = (doc as any).lastAutoTable.finalY + 6;
  const totalsWidth = 92;
  const totalsX = pageWidth - 15 - totalsWidth;

  const subtotal = sale.originalSellingPrice || sale.sellingPrice || 0;
  const discountAmt = sale.discountAmount || 0;
  const finalBillAmount = sale.sellingPrice || 0;
  const advancePaid = sale.advanceAmount || 0;
  const balanceDue = sale.remainingBalance || 0;

  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(...borderCol);
  doc.setLineWidth(0.5);
  doc.roundedRect(totalsX, currentY, totalsWidth, 48, 3, 3, 'FD');

  const writeTotalRow = (
    label: string,
    val: string,
    y: number,
    bold = false,
    color: [number, number, number] = slateText
  ) => {
    doc.setFont('helvetica', bold ? 'bold' : 'normal');
    doc.setFontSize(bold ? 9.5 : 8.5);
    doc.setTextColor(...mutedText);
    doc.text(label, totalsX + 5, y);
    doc.setTextColor(...color);
    doc.text(val, totalsX + totalsWidth - 5, y, { align: 'right' });
  };

  writeTotalRow('Subtotal (Products):', formatRs(subtotal), currentY + 7);
  writeTotalRow(
    'Discount Applied:',
    discountAmt > 0 ? `- ${formatRs(discountAmt)}` : 'Rs. 0',
    currentY + 14,
    false,
    discountAmt > 0 ? [225, 29, 72] : mutedText
  );
  writeTotalRow('Final Bill Amount:', formatRs(finalBillAmount), currentY + 21, true, navy);
  writeTotalRow('Advance Paid:', formatRs(advancePaid), currentY + 28, true, teal);

  // Divider line before Balance Due
  doc.setDrawColor(...borderCol);
  doc.line(totalsX + 4, currentY + 34, totalsX + totalsWidth - 4, currentY + 34);

  writeTotalRow(
    'Remaining Balance:',
    isCleared ? 'Rs. 0 (PAID)' : formatRs(balanceDue),
    currentY + 42,
    true,
    isCleared ? teal : [225, 29, 72]
  );

  // Payment Mode Badge Box on the Left
  doc.setFillColor(...softBg);
  doc.setDrawColor(...borderCol);
  doc.roundedRect(15, currentY, pageWidth - 30 - totalsWidth - 8, 48, 3, 3, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(...navy);
  doc.text('PAYMENT & ORDER STATUS', 20, currentY + 7);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(...slateText);
  doc.text(`Payment Mode: ${sale.paymentMethod || 'Cash'}`, 20, currentY + 15);
  doc.text(`Payment Status: ${payStatusText}`, 20, currentY + 22);
  doc.text(`Total Products in Bill: ${items.length} item(s)`, 20, currentY + 29);

  doc.setFontSize(7.5);
  doc.setTextColor(...mutedText);
  doc.text('Please present this bill / receipt or Order Sticker', 20, currentY + 38);
  doc.text(`(${sale.stickerNumber}) during eyewear collection.`, 20, currentY + 43);

  // 5. Payment Transactions Ledger Table (Previous Payments)
  currentY += 56;
  const transactions =
    sale.paymentTransactions && sale.paymentTransactions.length > 0
      ? sale.paymentTransactions
      : sale.advanceAmount > 0
      ? [
          {
            amount: sale.advanceAmount,
            paymentMethod: sale.paymentMethod || 'Cash',
            date: sale.saleDate,
            time: '',
            notes: 'Initial Advance Payment',
          },
        ]
      : [];

  if (transactions.length > 0) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(...navy);
    doc.text('PAYMENT TRANSACTION HISTORY', 15, currentY);

    autoTable(doc, {
      startY: currentY + 3,
      margin: { left: 15, right: 15 },
      head: [['#', 'Date & Time', 'Payment Mode', 'Notes / Reference', 'Amount Paid']],
      body: transactions.map((tx, idx) => [
        idx + 1,
        `${formatDisplayDate(tx.date)}${tx.time ? ` • ${tx.time}` : ''}`,
        tx.paymentMethod || 'Cash',
        tx.notes || 'Payment recorded',
        formatRs(tx.amount),
      ]),
      theme: 'striped',
      headStyles: {
        fillColor: [30, 58, 138],
        textColor: [255, 255, 255],
        fontSize: 8,
        fontStyle: 'bold',
      },
      bodyStyles: {
        fontSize: 8,
        textColor: slateText,
      },
      columnStyles: {
        0: { halign: 'center', cellWidth: 10 },
        1: { cellWidth: 44 },
        2: { halign: 'center', cellWidth: 32, fontStyle: 'bold' },
        4: { halign: 'right', cellWidth: 32, fontStyle: 'bold', textColor: teal },
      },
    });
  }

  // 6. Footer & Signature
  const footerY = 276;
  doc.setDrawColor(...borderCol);
  doc.line(15, footerY - 6, pageWidth - 15, footerY - 6);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(...navy);
  doc.text('Thank you for choosing SRI SAI SMART OPTICALS!', 15, footerY);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(...mutedText);
  doc.text(
    `Official Tax Invoice • Generated on ${new Date().toLocaleString('en-IN')} • Sri Sai Smart Opticals`,
    15,
    footerY + 4.5
  );

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(...navy);
  doc.text('Authorized Signature', pageWidth - 15, footerY + 2, { align: 'right' });

  const safeName = (sale.customerName || 'Customer').replace(/[^a-zA-Z0-9]/g, '_');
  const safeSticker = (sale.stickerNumber || 'ORDER').replace(/[^a-zA-Z0-9-]/g, '');
  doc.save(`Sri_Sai_Smart_Opticals_Bill_${safeSticker}_${safeName}.pdf`);
};

/**
 * Requirement C.7: Professional Supplier Payment Receipt Generation
 */
export const downloadSupplierReceiptPdf = (receipt: any): void => {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const navy: [number, number, number] = [23, 37, 84];        // #172554
  const emerald: [number, number, number] = [5, 150, 105];    // #059669
  const teal: [number, number, number] = [13, 148, 136];      // #0D9488
  const slateText: [number, number, number] = [51, 65, 85];
  const mutedText: [number, number, number] = [100, 116, 139];
  const borderCol: [number, number, number] = [213, 223, 237];
  const softBg: [number, number, number] = [238, 242, 248];

  // Header Banner
  doc.setFillColor(...navy);
  doc.rect(0, 0, pageWidth, 34, 'F');
  doc.setFillColor(...emerald);
  doc.rect(0, 34, pageWidth, 2.2, 'F');

  // Shop Branding (Left)
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text('SRI SAI SMART OPTICALS', 15, 16);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(204, 251, 241);
  doc.text('Supplier Payment Receipt', 15, 23);
  doc.setFontSize(8);
  doc.text('A Clear Vision for Better Business • Official Disbursement Voucher', 15, 28.5);

  // Receipt Number & Pill (Right)
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text('SUPPLIER PAYMENT RECEIPT', pageWidth - 15, 14, { align: 'right' });

  doc.setFillColor(...teal);
  doc.roundedRect(pageWidth - 62, 17.5, 47, 8, 2, 2, 'F');
  doc.setFont('courier', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(255, 255, 255);
  doc.text(receipt.receiptNumber || 'SRI-SUP-REC', pageWidth - 38.5, 22.8, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(204, 251, 241);
  doc.text(`Payment Date: ${formatDisplayDate(receipt.paymentDate)}`, pageWidth - 15, 30, { align: 'right' });

  // Two-Column Cards: Supplier Info & Payment Settlement
  const cardTop = 42;
  const cardHeight = 38;
  const colGap = 6;
  const cardWidth = (pageWidth - 30 - colGap) / 2;

  // Left Card: Supplier Information
  doc.setFillColor(...softBg);
  doc.setDrawColor(...borderCol);
  doc.roundedRect(15, cardTop, cardWidth, cardHeight, 3, 3, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(...teal);
  doc.text('SUPPLIER / VENDOR INFORMATION', 20, cardTop + 7);

  doc.setFontSize(11);
  doc.setTextColor(...navy);
  doc.text(receipt.supplierName || 'Vendor', 20, cardTop + 14.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(...slateText);
  const contactPerson = receipt.contactPerson || receipt.supplierContact?.contactPerson || 'Authorized Representative';
  const contactNumber = receipt.contactNumber || receipt.supplierContact?.mobileNumber || '';
  doc.text(`Contact Person: ${contactPerson}`, 20, cardTop + 21);
  doc.text(`Contact Number: ${contactNumber ? `+91 ${contactNumber}` : '—'}`, 20, cardTop + 26.5);
  doc.text(`Address: ${receipt.supplierContact?.address || 'India'}`, 20, cardTop + 32);

  // Right Card: Invoice Details
  const rightX = 15 + cardWidth + colGap;
  doc.setFillColor(...softBg);
  doc.setDrawColor(...borderCol);
  doc.roundedRect(rightX, cardTop, cardWidth, cardHeight, 3, 3, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(...navy);
  doc.text('INVOICE & DISBURSEMENT DETAILS', rightX + 5, cardTop + 7);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(...slateText);
  doc.text(`Receipt Number: ${receipt.receiptNumber || '—'}`, rightX + 5, cardTop + 14);
  doc.text(`Supplier Invoice Number: ${receipt.invoiceNumber}`, rightX + 5, cardTop + 20);
  doc.text(`Invoice Date: ${formatDisplayDate(receipt.invoiceDate)}`, rightX + 5, cardTop + 26);
  doc.text(`Payment: ${formatDisplayDate(receipt.paymentDate)} at ${receipt.paymentTime || '12:00 PM'}`, rightX + 5, cardTop + 32);

  // Products Received Table
  const products = receipt.products || [];
  const prodRows = products.map((p: any, idx: number) => [
    idx + 1,
    p.brandName || 'Optical',
    p.productIdentification || p.brandName || '—',
    p.brandUniqueNumber || '—',
    p.productType === 'FRAME' ? 'Frame' : 'Lens',
    p.quantity || 1,
    p.unitCost ? formatRs(p.unitCost) : '—',
    p.totalCost ? formatRs(p.totalCost) : (p.unitCost ? formatRs(p.unitCost * (p.quantity || 1)) : '—'),
  ]);

  autoTable(doc, {
    startY: cardTop + cardHeight + 7,
    margin: { left: 15, right: 15 },
    head: [['S.No', 'Brand', 'Product Name', 'Unique Number', 'Category', 'Quantity', 'Unit Price', 'Total']],
    body: prodRows,
    theme: 'grid',
    headStyles: {
      fillColor: navy,
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 8,
      halign: 'center',
    },
    bodyStyles: {
      fontSize: 8.5,
      textColor: slateText,
      cellPadding: 3,
    },
    columnStyles: {
      0: { halign: 'center', cellWidth: 12 },
      1: { fontStyle: 'bold', textColor: navy },
      2: { textColor: slateText },
      3: { halign: 'center', fontStyle: 'bold', textColor: teal },
      4: { halign: 'center' },
      5: { halign: 'center', fontStyle: 'bold' },
      6: { halign: 'right' },
      7: { halign: 'right', fontStyle: 'bold', textColor: navy },
    },
  });

  // Financial Summary Box
  let currentY = (doc as any).lastAutoTable.finalY + 6;
  const totalsWidth = 95;
  const totalsX = pageWidth - 15 - totalsWidth;

  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(...borderCol);
  doc.roundedRect(totalsX, currentY, totalsWidth, 52, 3, 3, 'FD');

  const writeRow = (label: string, val: string, y: number, bold = false, col: [number, number, number] = slateText) => {
    doc.setFont('helvetica', bold ? 'bold' : 'normal');
    doc.setFontSize(bold ? 9 : 8);
    doc.setTextColor(...mutedText);
    doc.text(label, totalsX + 5, y);
    doc.setTextColor(...col);
    doc.text(val, totalsX + totalsWidth - 5, y, { align: 'right' });
  };

  writeRow('Net Invoice Amount:', formatRs(receipt.netInvoiceAmount), currentY + 7);
  writeRow('Previous Payments:', formatRs(receipt.previousPayments || 0), currentY + 14);
  writeRow(
    `Amount Paid Now (${receipt.paymentMethod || 'Cash'}):`,
    formatRs(receipt.amountPaidNow),
    currentY + 22,
    true,
    teal
  );

  doc.setDrawColor(...borderCol);
  doc.line(totalsX + 4, currentY + 27, totalsX + totalsWidth - 4, currentY + 27);

  const isFullyCleared = (receipt.remainingBalance || 0) <= 0;
  writeRow(
    'Remaining Balance:',
    isFullyCleared ? 'Rs. 0 (CLEARED)' : formatRs(receipt.remainingBalance),
    currentY + 34,
    true,
    isFullyCleared ? teal : [225, 29, 72]
  );
  writeRow('Payment Method:', receipt.paymentMethod || 'Cash', currentY + 41, false, slateText);
  writeRow('Payment Status:', receipt.paymentStatus || (isFullyCleared ? 'CLEARED' : 'PARTIAL'), currentY + 48, true, navy);

  // Left Note Box
  doc.setFillColor(...softBg);
  doc.setDrawColor(...borderCol);
  doc.roundedRect(15, currentY, pageWidth - 30 - totalsWidth - 8, 52, 3, 3, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(...navy);
  doc.text('DISBURSEMENT ACKNOWLEDGEMENT', 20, currentY + 7);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(...slateText);
  doc.text(`Total Frames: ${receipt.frameQuantity || 0} units | Total Lenses: ${receipt.lensQuantity || 0} units`, 20, currentY + 15);
  doc.text(`Total Inventory Units Ingested: ${receipt.totalQuantity || 0} units`, 20, currentY + 22);
  doc.text('All optical goods have been inspected and accepted in full.', 20, currentY + 29);
  doc.text('Payment disbursement has been approved by management.', 20, currentY + 35);
  doc.text('Sri Sai Smart Opticals — A Clear Vision for Better Business', 20, currentY + 41);

  // Footer & Authorized Signature
  const footerY = 276;
  doc.setDrawColor(...borderCol);
  doc.line(15, footerY - 6, pageWidth - 15, footerY - 6);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(...navy);
  doc.text('SRI SAI SMART OPTICALS — ACCOUNTS & INVENTORY DIVISION', 15, footerY);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(...mutedText);
  doc.text(`Voucher ID: ${receipt.receiptNumber} • Generated on ${new Date().toLocaleString('en-IN')}`, 15, footerY + 4.5);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(...navy);
  doc.text('Accounts Officer Signature', pageWidth - 15, footerY + 2, { align: 'right' });

  const safeNum = (receipt.receiptNumber || 'REC').replace(/[^a-zA-Z0-9-]/g, '');
  doc.save(`Supplier_Receipt_${safeNum}.pdf`);
};
