'use client';

// src/views/Analytics.jsx
import React, { useState, useEffect } from 'react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Tooltip,
  Legend
} from 'chart.js';
import { Line } from 'react-chartjs-2';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Tooltip,
  Legend
);

interface AnalyticsProps {
  setView: (view: string) => void;
  invoices: any[];
}

const Analytics = ({ setView, invoices }: AnalyticsProps) => {
  const [timeRange, setTimeRange] = useState('all'); // all, 30days, 90days, year
  const [analytics, setAnalytics] = useState<any>({
    totalRevenue: 0,
    totalInvoices: 0,
    averageInvoiceValue: 0,
    topCustomers: [],
    revenueByMonth: {},
    taxCollected: 0,
    outstandingInvoices: 0,
  });

  useEffect(() => {
    const filteredInvoices = (() => {
      if (timeRange === 'all') return invoices;

      const now = new Date();
      const cutoffDate = new Date();

      if (timeRange === '30days') {
        cutoffDate.setDate(now.getDate() - 30);
      } else if (timeRange === '90days') {
        cutoffDate.setDate(now.getDate() - 90);
      } else if (timeRange === 'year') {
        cutoffDate.setFullYear(now.getFullYear() - 1);
      }

      return invoices.filter((inv: any) => new Date(inv.invoiceDate) >= cutoffDate);
    })();

    const totalRevenue = filteredInvoices.reduce((sum: number, inv: any) => {
      const invoiceTotal = inv.items.reduce((acc: number, item: any) => acc + (item.qty * item.rate), 0);
      return sum + invoiceTotal;
    }, 0);

    const avgValue = filteredInvoices.length > 0
      ? totalRevenue / filteredInvoices.length
      : 0;

    const customerMap: any = {};
    filteredInvoices.forEach((inv: any) => {
      const total = inv.items.reduce((acc: number, item: any) => acc + (item.qty * item.rate), 0);
      if (customerMap[inv.customerName]) {
        customerMap[inv.customerName] += total;
      } else {
        customerMap[inv.customerName] = total;
      }
    });

    const topCustomers = Object.entries(customerMap)
      .sort(([, a], [, b]) => (b as number) - (a as number))
      .slice(0, 5)
      .map(([name, value]) => ({ name, value }));

    const monthlyRevenue: any = {};
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

    invoices.forEach((inv: any) => {
      const date = new Date(inv.invoiceDate);
      const monthKey = `${months[date.getMonth()]} ${date.getFullYear()}`;
      const total = inv.items.reduce((acc: number, item: any) => acc + (item.qty * item.rate), 0);

      if (monthlyRevenue[monthKey]) {
        monthlyRevenue[monthKey] += total;
      } else {
        monthlyRevenue[monthKey] = total;
      }
    });

    const taxCollected = totalRevenue * 0.18;

    setAnalytics({
      totalRevenue,
      totalInvoices: filteredInvoices.length,
      averageInvoiceValue: avgValue,
      topCustomers,
      revenueByMonth: monthlyRevenue,
      taxCollected,
      outstandingInvoices: 0,
    });
  }, [invoices, timeRange]);

  // Chart configurations
  const revenueChartData = {
    labels: Object.keys(analytics.revenueByMonth),
    datasets: [{
      label: 'Revenue (₹)',
      data: Object.values(analytics.revenueByMonth),
      backgroundColor: 'rgba(59, 130, 246, 0.5)',
      borderColor: 'rgb(59, 130, 246)',
      borderWidth: 2,
      fill: true,
      tension: 0.35,
    }]
  };

  

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        labels: { color: '#374151' }
      }
    },
    scales: {
      y: { 
        ticks: { color: '#6B7280' }, 
        grid: { color: '#E5E7EB' }
      },
      x: { 
        ticks: { color: '#6B7280' }, 
        grid: { color: '#E5E7EB' }
      }
    }
  };

  return (
    <div className="min-h-screen">
      <div className="p-6 overflow-x-hidden max-w-full">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center">
            <Button variant="outline" onClick={() => setView('dashboard')}>
              ← Back
            </Button>
            <h2 className="text-2xl font-bold ml-4 text-gray-900">Advanced Analytics</h2>
          </div>
          
          {/* Time Range Selector */}
          <div className="flex space-x-2">
            <Button 
              variant={timeRange === 'all' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setTimeRange('all')}
            >
              All Time
            </Button>
            <Button 
              variant={timeRange === 'year' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setTimeRange('year')}
            >
              1 Year
            </Button>
            <Button 
              variant={timeRange === '90days' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setTimeRange('90days')}
            >
              90 Days
            </Button>
            <Button 
              variant={timeRange === '30days' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setTimeRange('30days')}
            >
              30 Days
            </Button>
          </div>
        </div>

        {/* Key Metrics */}
        <div className="grid grid-cols-2 gap-4 mb-6">
          <Card>
            <CardContent className="pt-6">
              <p className="text-sm text-slate-500">Total Revenue</p>
              <p className="text-3xl font-bold text-blue-600">
                ₹{analytics.totalRevenue.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
              </p>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="pt-6">
              <p className="text-sm text-slate-500">Total Invoices</p>
              <p className="text-3xl font-bold text-slate-900">
                {analytics.totalInvoices}
              </p>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="pt-6">
              <p className="text-sm text-slate-500">Average Invoice</p>
              <p className="text-3xl font-bold text-green-600">
                ₹{analytics.averageInvoiceValue.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
              </p>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="pt-6">
              <p className="text-sm text-slate-500">GST Collected (Est.)</p>
              <p className="text-3xl font-bold text-orange-600">
                ₹{analytics.taxCollected.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Revenue Trend */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Revenue Trend</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <Line 
                data={revenueChartData} 
                options={{
                  ...chartOptions,
                  plugins: {
                    ...chartOptions.plugins,
                    legend: { display: false }
                  }
                }} 
              />
            </div>
          </CardContent>
        </Card>

        {/* Top Customers */}
        <Card>
          <CardHeader>
            <CardTitle>Top 5 Customers by Revenue</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {analytics.topCustomers.map((customer: any, idx: number) => (
                <div key={idx} className="flex justify-between items-center p-3 bg-slate-50 rounded-lg">
                  <div>
                    <p className="font-semibold text-slate-900">{customer.name}</p>
                    <p className="text-sm text-slate-500">Rank #{idx + 1}</p>
                  </div>
                  <p className="text-lg font-bold text-blue-600">
                    ₹{customer.value.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                  </p>
                </div>
              ))}
              
              {analytics.topCustomers.length === 0 && (
                <p className="text-center text-slate-500 py-8">
                  No data available for selected time range
                </p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Analytics;
