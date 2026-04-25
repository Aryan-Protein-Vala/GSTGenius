// src/utils/csvGenerator.js
import { unparse } from 'papaparse';

export const generateGstr1B2cCsv = (invoices) => {
  const csvData = [];

  // GSTR-1 B2C(Small) format has specific columns
  // We are simplifying here by grouping by (State, Rate)
  
  const summary = {}; // Key: "StateCode_Rate" -> Value: { taxableValue, rate }

  invoices.forEach(invoice => {
    // Assuming Biller GSTIN is from a single state, e.g., '27' for Maharashtra
    // const billerGstin = invoice.billerGstin || '27ABCDE1234F1Z5';
    // const billerStateCode = billerGstin.substring(0, 2); // Reserved for future inter/intra state logic

    // Get customer state code from their GSTIN.
    // If no GSTIN, it's an 'unregistered' sale, we might need a placeholder.
    // For simplicity, let's assume 'unregistered' or use biller's state.
    let customerStateCode = 'URP'; // Unregistered Person

    if (invoice.customerGstin && invoice.customerGstin.length === 15) {
       customerStateCode = invoice.customerGstin.substring(0, 2);
    }
    
    // For B2C, we aggregate by State, Rate, and Type (Inter/Intra)
    // We are simplifying to just State and Rate for this export.
    
    invoice.items.forEach(item => {
      const rate = 18; // Hardcoding 18% (9+9) for this example.
      const taxableValue = item.qty * item.rate;
      
      const key = `${customerStateCode}_${rate}`;
      
      if (!summary[key]) {
        summary[key] = {
          stateCode: customerStateCode,
          rate: rate,
          taxableValue: 0,
        };
      }
      summary[key].taxableValue += taxableValue;
    });
  });

  // Convert summary object to array for CSV
  Object.values(summary).forEach(entry => {
    // Tax calculations reserved for future enhancement
    // const cgst = (entry.rate / 2).toFixed(2);
    // const sgst = (entry.rate / 2).toFixed(2);
    // const igst = entry.rate.toFixed(2);
    
    // This is a simplified B2C format.
    // We need to differentiate Inter-state (IGST) vs Intra-state (CGST/SGST)
    // let isInterState = true; // Assume all sales are Inter-state for now
    
    csvData.push({
      'Type': 'B2CS',
      'Place Of Supply': entry.stateCode,
      'Rate': entry.rate,
      'Taxable Value': entry.taxableValue.toFixed(2),
      'Cess Amount': '0',
      'E-Commerce GSTIN': '',
    });
  });

  if (csvData.length === 0) {
    alert("No invoice data to export.");
    return;
  }

  // Generate the CSV string
  const csv = unparse(csvData);

  // Trigger download
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);
  link.setAttribute('href', url);
  link.setAttribute('download', `GSTR1_B2CS_${new Date().toISOString().split('T')[0]}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};
