'use client';

// src/views/Reports.jsx
import React from 'react';
import { Chart as ChartJS, ArcElement, Tooltip, Legend, CategoryScale, LinearScale, BarElement, Title } from 'chart.js';
import { Bar, Pie } from 'react-chartjs-2';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';

// Register all the Chart.js components we need
ChartJS.register(ArcElement, Tooltip, Legend, CategoryScale, LinearScale, BarElement, Title);

// --- Helper Functions to Process Data ---

const getMonthlySales = (invoices: any[]) => {
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const monthlyData = new Array(12).fill(0);
  
  invoices.forEach((inv: any) => {
    const monthIndex = new Date(inv.invoiceDate).getMonth();
    const total = inv.items.reduce((acc: number, item: any) => acc + (item.qty * item.rate), 0);
    monthlyData[monthIndex] += total;
  });
  
  return {
    labels: months,
    datasets: [{
      label: 'Total Sales (₹)',
      data: monthlyData,
      backgroundColor: 'rgba(79, 70, 229, 0.8)', // Indigo
    }],
  };
};

const getTopCustomers = (invoices: any[]) => {
  const customerTotals: any = {};
  
  invoices.forEach((inv: any) => {
    const total = inv.items.reduce((acc: number, item: any) => acc + (item.qty * item.rate), 0);
    const name = inv.customerName || 'Unknown';
    customerTotals[name] = (customerTotals[name] || 0) + total;
  });
  
  // Sort and get top 5
  const sortedCustomers = Object.entries(customerTotals)
    .sort(([,a], [,b]) => (b as number) - (a as number))
    .slice(0, 5);
    
  return {
    labels: sortedCustomers.map(([name]) => name),
    datasets: [{
      label: 'Revenue by Customer',
      data: sortedCustomers.map(([, total]) => (total as number).toFixed(2)),
      backgroundColor: [
        'rgba(79, 70, 229, 0.8)',
        'rgba(99, 102, 241, 0.8)',
        'rgba(129, 140, 248, 0.8)',
        'rgba(165, 180, 252, 0.8)',
        'rgba(199, 210, 254, 0.8)',
      ],
      borderColor: '#18181b', // Dark background
      borderWidth: 2,
    }],
  };
};

// --- The Component ---

interface ReportsProps {
  setView: (view: string) => void;
  invoices: any[];
  userPlan?: string;
  setIsUpgradeModalOpen?: (open: boolean) => void;
}

const Reports = ({ setView, invoices, userPlan, setIsUpgradeModalOpen }: ReportsProps) => {
  const monthlySalesData = getMonthlySales(invoices);
  const topCustomersData = getTopCustomers(invoices);

  const chartOptions = {
    plugins: { legend: { labels: { color: '#374151' } } },
    scales: {
      y: { ticks: { color: '#6B7280' }, grid: { color: '#E5E7EB' } },
      x: { ticks: { color: '#6B7280' }, grid: { color: '#E5E7EB' } }
    }
  };
  
  const pieOptions = {
    plugins: { legend: { labels: { color: '#374151' } } }
  };

  return (
    <div className="min-h-screen">
      <div className="p-6 overflow-x-hidden max-w-full">
      {/* Header with Back Button */}
      <div className="flex items-center mb-6">
        <Button variant="outline" onClick={() => setView('dashboard')}>
          &larr; Back
        </Button>
        <h2 className="text-2xl font-bold ml-4 text-gray-900">Reports</h2>
      </div>

      <div className="space-y-6">
        <Card>
          <h3 className="text-lg font-semibold mb-4 text-gray-900">Monthly Sales</h3>
          <Bar options={chartOptions} data={monthlySalesData} />
        </Card>
        
        <Card>
          <h3 className="text-lg font-semibold mb-4 text-gray-900">Top Customers</h3>
          <div className="w-full max-w-xs mx-auto">
            <Pie options={pieOptions} data={topCustomersData} />
          </div>
        </Card>
      </div>
      </div>
    </div>
  );
};

export default Reports;
