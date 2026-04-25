// src/utils/pdfGenerator.js
import { jsPDF } from 'jspdf';
import 'jspdf-autotable';

export const generateInvoicePDF = (invoice, settings) => {
  const doc = new jsPDF();

  const billerStateCode = (settings.billerGstin || '').substring(0, 2);
  const customerStateCode = (invoice.customerGstin || '').substring(0, 2);
  const isInterState = billerStateCode && customerStateCode && billerStateCode !== customerStateCode;

  // --- Invoice Header ---
  doc.setFontSize(22);
  doc.setFont('helvetica', 'bold');
  doc.text('TAX INVOICE', 105, 20, { align: 'center' });

  // --- Biller & Customer Details ---
  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.text(settings.billerName || 'Biller Name', 14, 40);
  doc.setFont('helvetica', 'normal');
  doc.text(settings.billerAddress || 'Biller Address', 14, 46);
  doc.text(`GSTIN: ${settings.billerGstin || 'Biller GSTIN'}`, 14, 52);

  doc.setFont('helvetica', 'bold');
  doc.text('Bill To:', 105, 40);
  doc.setFont('helvetica', 'normal');
  doc.text(invoice.customerName || 'Customer Name', 105, 46);
  doc.text(invoice.customerAddress || 'Customer Address', 105, 52);
  doc.text(`GSTIN: ${invoice.customerGstin || 'N/A'}`, 105, 58);

  // --- Invoice Details ---
  doc.setFont('helvetica', 'bold');
  doc.text('Invoice No.:', 14, 70);
  doc.setFont('helvetica', 'normal');
  doc.text(invoice.invoiceNumber || '001', 40, 70);

  doc.setFont('helvetica', 'bold');
  doc.text('Invoice Date:', 14, 76);
  doc.setFont('helvetica', 'normal');
  doc.text(new Date(invoice.invoiceDate).toLocaleDateString('en-IN'), 40, 76);

  // --- Items Table ---
  const tableHead = isInterState
    ? [['#', 'Item', 'Qty', 'Rate', 'Taxable', 'IGST %', 'IGST Amt', 'Total']]
    : [['#', 'Item', 'Qty', 'Rate', 'Taxable', 'CGST %', 'CGST Amt', 'SGST %', 'SGST Amt', 'Total']];

  const tableBody = [];
  let subtotal = 0;
  let totalCgst = 0;
  let totalSgst = 0;
  let totalIgst = 0;

  (invoice.items || []).forEach((item, index) => {
    const taxableAmount = (item.qty || 0) * (item.rate || 0);
    const taxRate = parseFloat(item.taxRate || 0) / 100;

    let cgstAmt = 0;
    let sgstAmt = 0;
    let igstAmt = 0;

    if (isInterState) {
      igstAmt = taxableAmount * taxRate;
    } else {
      cgstAmt = taxableAmount * (taxRate / 2);
      sgstAmt = taxableAmount * (taxRate / 2);
    }

    const itemTotal = taxableAmount + cgstAmt + sgstAmt + igstAmt;

    subtotal += taxableAmount;
    totalCgst += cgstAmt;
    totalSgst += sgstAmt;
    totalIgst += igstAmt;

    if (isInterState) {
      tableBody.push([
        index + 1,
        item.desc || 'Item',
        item.qty || 0,
        (item.rate || 0).toFixed(2),
        taxableAmount.toFixed(2),
        `${item.taxRate || 0}%`,
        igstAmt.toFixed(2),
        itemTotal.toFixed(2)
      ]);
    } else {
      tableBody.push([
        index + 1,
        item.desc || 'Item',
        item.qty || 0,
        (item.rate || 0).toFixed(2),
        taxableAmount.toFixed(2),
        `${(item.taxRate || 0) / 2}%`,
        cgstAmt.toFixed(2),
        `${(item.taxRate || 0) / 2}%`,
        sgstAmt.toFixed(2),
        itemTotal.toFixed(2)
      ]);
    }
  });

  doc.autoTable({
    head: tableHead,
    body: tableBody,
    startY: 85,
    theme: 'grid',
    headStyles: { fillColor: [40, 40, 40] },
  });

  // --- Totals Section ---
  const finalY = doc.lastAutoTable.finalY + 10;
  const grandTotal = subtotal + totalCgst + totalSgst + totalIgst;

  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text('Subtotal:', 150, finalY, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.text(`₹${subtotal.toFixed(2)}`, 196, finalY, { align: 'right' });

  if (isInterState) {
    doc.setFont('helvetica', 'bold');
    doc.text('IGST:', 150, finalY + 7, { align: 'right' });
    doc.setFont('helvetica', 'normal');
    doc.text(`₹${totalIgst.toFixed(2)}`, 196, finalY + 7, { align: 'right' });
  } else {
    doc.setFont('helvetica', 'bold');
    doc.text('CGST:', 150, finalY + 7, { align: 'right' });
    doc.setFont('helvetica', 'normal');
    doc.text(`₹${totalCgst.toFixed(2)}`, 196, finalY + 7, { align: 'right' });

    doc.setFont('helvetica', 'bold');
    doc.text('SGST:', 150, finalY + 14, { align: 'right' });
    doc.setFont('helvetica', 'normal');
    doc.text(`₹${totalSgst.toFixed(2)}`, 196, finalY + 14, { align: 'right' });
  }

  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.text('Total Amount:', 150, finalY + 25, { align: 'right' });
  doc.text(`₹${grandTotal.toFixed(2)}`, 196, finalY + 25, { align: 'right' });

  doc.save(`Invoice-${invoice.invoiceNumber}-${invoice.customerName}.pdf`);
};
