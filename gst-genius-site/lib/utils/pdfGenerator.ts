// Beautiful GST Invoice PDF Generator
import { jsPDF } from 'jspdf';
import 'jspdf-autotable';

// Purple brand color
const PURPLE = [88, 50, 205]; // RGB for purple (#5832CD)
const LIGHT_PURPLE = [232, 226, 250]; // Light purple background

export const generateInvoicePDF = (invoice: any, settings: any) => {
  const doc = new jsPDF();
  
  // Purple header
  doc.setFillColor(PURPLE[0], PURPLE[1], PURPLE[2]);
  doc.rect(0, 0, 210, 25, 'F');
  
  // "GST Bill" title in white
  doc.setFontSize(28);
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.text('GST Bill', 105, 17, { align: 'center' });
  
  // Add company logo if available (top right)
  if (settings.companyLogo) {
    try {
      doc.addImage(settings.companyLogo, 'PNG', 170, 5, 30, 15);
    } catch (e) {
      console.log('Could not add logo');
    }
  }
  
  // Reset text color to black
  doc.setTextColor(0, 0, 0);
  
  // Business info section (left side)
  let yPos = 35;
  doc.setFontSize(9);
  doc.setFont('helvetica', 'bold');
  doc.text('Business Name :', 15, yPos);
  doc.setFont('helvetica', 'normal');
  doc.text(settings.billerName || 'Your Company', 55, yPos);
  
  doc.setFont('helvetica', 'bold');
  doc.text('GSTIN No :', 120, yPos);
  doc.setFont('helvetica', 'normal');
  doc.text(settings.billerGstin || 'N/A', 150, yPos);
  
  yPos += 6;
  doc.setFont('helvetica', 'bold');
  doc.text('Address :', 15, yPos);
  doc.setFont('helvetica', 'normal');
  doc.text(settings.billerAddress || 'Your Address', 55, yPos);
  
  doc.setFont('helvetica', 'bold');
  doc.text('Invoice no :', 120, yPos);
  doc.setFont('helvetica', 'normal');
  doc.text(invoice.invoiceNumber || 'INV001', 150, yPos);
  
  yPos += 6;
  doc.setFont('helvetica', 'bold');
  doc.text('Phone Number :', 15, yPos);
  doc.setFont('helvetica', 'normal');
  doc.text(settings.billerPhone || 'N/A', 55, yPos);
  
  doc.setFont('helvetica', 'bold');
  doc.text('State :', 120, yPos);
  doc.setFont('helvetica', 'normal');
  doc.text(settings.billerState || 'N/A', 150, yPos);
  
  yPos += 10;
  
  // Bill To and Shipping To headers (purple background)
  doc.setFillColor(PURPLE[0], PURPLE[1], PURPLE[2]);
  doc.rect(0, yPos, 210, 8, 'F');
  
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.text('Bill To:', 15, yPos + 5);
  doc.text('Shipping To:', 120, yPos + 5);
  
  // Reset text color
  doc.setTextColor(0, 0, 0);
  yPos += 12;
  
  // Customer details
  doc.setFontSize(9);
  doc.setFont('helvetica', 'bold');
  doc.text('Name :', 15, yPos);
  doc.setFont('helvetica', 'normal');
  doc.text(invoice.customerName || 'Customer', 35, yPos);
  
  doc.setFont('helvetica', 'bold');
  doc.text('Name :', 120, yPos);
  doc.setFont('helvetica', 'normal');
  doc.text(invoice.customerName || 'Customer', 140, yPos);
  
  yPos += 6;
  doc.setFont('helvetica', 'bold');
  doc.text('Address :', 15, yPos);
  doc.setFont('helvetica', 'normal');
  doc.text(invoice.customerAddress || 'N/A', 35, yPos);
  
  doc.setFont('helvetica', 'bold');
  doc.text('Address :', 120, yPos);
  doc.setFont('helvetica', 'normal');
  doc.text(invoice.customerAddress || 'N/A', 140, yPos);
  
  yPos += 6;
  doc.setFont('helvetica', 'bold');
  doc.text('Phone No :', 15, yPos);
  doc.setFont('helvetica', 'normal');
  doc.text(invoice.customerPhone || 'N/A', 35, yPos);
  
  doc.setFont('helvetica', 'bold');
  doc.text('Phone No :', 120, yPos);
  doc.setFont('helvetica', 'normal');
  doc.text(invoice.customerPhone || 'N/A', 140, yPos);
  
  yPos += 6;
  doc.setFont('helvetica', 'bold');
  doc.text('GSTIN :', 15, yPos);
  doc.setFont('helvetica', 'normal');
  doc.text(invoice.customerGstin || 'N/A', 35, yPos);
  
  doc.setFont('helvetica', 'bold');
  doc.text('GSTIN :', 120, yPos);
  doc.setFont('helvetica', 'normal');
  doc.text(invoice.customerGstin || 'N/A', 140, yPos);
  
  yPos += 6;
  doc.setFont('helvetica', 'bold');
  doc.text('State :', 15, yPos);
  doc.setFont('helvetica', 'normal');
  doc.text(invoice.customerState || 'N/A', 35, yPos);
  
  doc.setFont('helvetica', 'bold');
  doc.text('State :', 120, yPos);
  doc.setFont('helvetica', 'normal');
  doc.text(invoice.customerState || 'N/A', 140, yPos);
  
  yPos += 10;
  
  // Items table - format numbers to prevent overflow
  const formatCurrency = (num: number) => {
    const formatted = num.toFixed(2);
    // Add comma separators for Indian numbering
    return `₹${formatted.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}`;
  };
  
  const tableData = (invoice.items || []).map((item: any, index: number) => [
    index + 1,
    item.desc || 'Item',
    item.hsn || 'N/A',
    item.qty || 0,
    formatCurrency(item.rate || 0),
    formatCurrency((item.qty || 0) * (item.rate || 0))
  ]);
  
  (doc as any).autoTable({
    startY: yPos,
    head: [['S.No', 'Goods Description', 'HSN', 'QTY', 'MRP', 'Amount']],
    body: tableData,
    theme: 'grid',
    headStyles: { 
      fillColor: PURPLE,
      textColor: [255, 255, 255],
      fontSize: 9,
      fontStyle: 'bold',
      halign: 'center',
      cellPadding: 2
    },
    bodyStyles: {
      fontSize: 8,
      cellPadding: 2,
      overflow: 'linebreak',
      cellWidth: 'wrap'
    },
    columnStyles: {
      0: { halign: 'center', cellWidth: 12 },
      1: { halign: 'left', cellWidth: 60 },
      2: { halign: 'center', cellWidth: 20 },
      3: { halign: 'center', cellWidth: 15 },
      4: { halign: 'center', cellWidth: 35, fontSize: 8 },
      5: { halign: 'center', cellWidth: 38, fontSize: 8 }
    },
    styles: {
      overflow: 'linebreak',
      cellWidth: 'wrap'
    }
  });
  
  // Calculate totals
  const subtotal = (invoice.items || []).reduce((acc: number, item: any) => 
    acc + ((item.qty || 0) * (item.rate || 0)), 0
  );
  
  const billerStateCode = (settings.billerGstin || '').substring(0, 2);
  const customerStateCode = (invoice.customerGstin || '').substring(0, 2);
  const isInterState = billerStateCode && customerStateCode && billerStateCode !== customerStateCode;
  
  let cgst = 0;
  let sgst = 0;
  let igst = 0;
  
  (invoice.items || []).forEach((item: any) => {
    const taxableAmount = (item.qty || 0) * (item.rate || 0);
    const taxRate = parseFloat(item.taxRate || 18) / 100;
    
    if (isInterState) {
      igst += taxableAmount * taxRate;
    } else {
      cgst += taxableAmount * (taxRate / 2);
      sgst += taxableAmount * (taxRate / 2);
    }
  });
  
  const grandTotal = subtotal + cgst + sgst + igst;
  
  const finalY = (doc as any).lastAutoTable.finalY + 5;
  
  // Helper to format currency with commas (reuse formatCurrency)
  const formatAmount = (amount: number) => {
    const formatted = amount.toFixed(2);
    return `₹${formatted.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}`;
  };
  
  // Footer section
  doc.setFontSize(9);
  doc.setFont('helvetica', 'bold');
  doc.text('Amount in words', 15, finalY);
  doc.text('Discount', 120, finalY);
  
  yPos = finalY + 5;
  doc.setFont('helvetica', 'normal');
  // Convert amount to words (simple implementation)
  doc.text(numberToWords(grandTotal), 15, yPos);
  doc.text(formatAmount(0), 175, yPos, { align: 'right' });
  
  yPos += 6;
  doc.setFont('helvetica', 'bold');
  doc.text('Bank Details', 15, yPos);
  if (isInterState) {
    doc.text('IGST', 120, yPos);
    doc.setFont('helvetica', 'normal');
    doc.text(formatAmount(igst), 175, yPos, { align: 'right' });
  } else {
    doc.text('SGST', 120, yPos);
    doc.setFont('helvetica', 'normal');
    doc.text(formatAmount(sgst), 175, yPos, { align: 'right' });
  }
  
  yPos += 6;
  doc.setFont('helvetica', 'normal');
  doc.text(`Account Name : ${settings.bankAccountName || 'N/A'}`, 15, yPos);
  if (!isInterState) {
    doc.setFont('helvetica', 'bold');
    doc.text('CGST', 120, yPos);
    doc.setFont('helvetica', 'normal');
    doc.text(formatAmount(cgst), 175, yPos, { align: 'right' });
  }
  
  yPos += 6;
  doc.text(`Account Number : ${settings.bankAccountNumber || 'N/A'}`, 15, yPos);
  doc.setFont('helvetica', 'bold');
  doc.text('Balance:', 120, yPos);
  doc.text('Total:', 150, yPos);
  
  yPos += 6;
  doc.setFont('helvetica', 'normal');
  doc.text(`IFSC Code : ${settings.bankIFSC || 'N/A'}`, 15, yPos);
  doc.text(formatAmount(0), 135, yPos, { align: 'right' });
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.text(formatAmount(grandTotal), 175, yPos, { align: 'right' });
  
  // Add signature if available
  if (settings.digitalSignature) {
    try {
      doc.addImage(settings.digitalSignature, 'PNG', 150, yPos + 10, 40, 15);
      doc.setFontSize(8);
      doc.setFont('helvetica', 'normal');
      doc.text('Authorized Signature', 170, yPos + 28, { align: 'center' });
    } catch (e) {
      console.log('Could not add signature');
    }
  }
  
  // Footer text
  doc.setFontSize(7);
  doc.setTextColor(100, 100, 100);
  doc.text('Create professional invoices using GSTGenius', 105, 285, { align: 'center' });
  
  doc.save(`GST-Invoice-${invoice.invoiceNumber}.pdf`);
};

// Helper function to convert number to words
function numberToWords(num: number): string {
  if (num === 0) return 'Zero Rupees Only';
  
  const ones = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine'];
  const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
  const teens = ['Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
  
  const convertLessThanThousand = (n: number): string => {
    if (n === 0) return '';
    if (n < 10) return ones[n];
    if (n < 20) return teens[n - 10];
    if (n < 100) return tens[Math.floor(n / 10)] + (n % 10 !== 0 ? ' ' + ones[n % 10] : '');
    return ones[Math.floor(n / 100)] + ' Hundred' + (n % 100 !== 0 ? ' ' + convertLessThanThousand(n % 100) : '');
  };
  
  let intPart = Math.floor(num);
  let result = '';
  
  if (intPart >= 10000000) {
    result += convertLessThanThousand(Math.floor(intPart / 10000000)) + ' Crore ';
    intPart %= 10000000;
  }
  if (intPart >= 100000) {
    result += convertLessThanThousand(Math.floor(intPart / 100000)) + ' Lakh ';
    intPart %= 100000;
  }
  if (intPart >= 1000) {
    result += convertLessThanThousand(Math.floor(intPart / 1000)) + ' Thousand ';
    intPart %= 1000;
  }
  if (intPart > 0) {
    result += convertLessThanThousand(intPart);
  }
  
  return (result.trim() + ' Rupees Only').trim();
}
