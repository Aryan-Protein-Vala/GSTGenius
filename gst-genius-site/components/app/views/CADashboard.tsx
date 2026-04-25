'use client';

import React, { useState, useEffect } from 'react';
import {
  Users,
  FileText,
  TrendingUp,
  AlertCircle,
  Plus,
  Search,
  Filter,
  Download,
  ChevronDown,
  Settings,
  LogOut,
  Briefcase,
  Copy,
  Check
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useToast } from '@/hooks/use-toast';
import { db } from '@/lib/firebaseConfig';
import { collection, query, where, getDocs, doc, getDoc, orderBy, limit } from 'firebase/firestore';
import { ClientTable } from '@/components/app/dashboard/ClientTable';

interface CADashboardProps {
  user: any;
  onLogout: () => void;
  setView: (view: string) => void;
  userPlan: string;
  setIsUpgradeModalOpen: (open: boolean) => void;
  setSelectedClientId: (id: string | null) => void;
}

const CADashboard = ({ user, onLogout, setView, userPlan, setIsUpgradeModalOpen, setSelectedClientId }: CADashboardProps) => {
  const { toast } = useToast();
  const [clients, setClients] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalClients: 0,
    totalInvoices: 0,
    pendingReturns: 0,
    revenue: 0
  });
  const [caData, setCaData] = useState<any>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (user) {
      fetchDashboardData();
    }
  }, [user]);

  const fetchDashboardData = async () => {
    setLoading(true);
    try {
      // 1. Fetch CA Data (Invite Code) - Fetch doc directly by user.uid
      console.log('🔍 Fetching CA data for user.uid:', user.uid);
      const caDocRef = doc(db, 'users', user.uid);
      const caDocSnap = await getDoc(caDocRef);

      if (caDocSnap.exists()) {
        const caUserData = caDocSnap.data();
        console.log('✅ CA User Data:', caUserData);
        console.log('🎫 Invite Code:', caUserData.inviteCode);
        setCaData(caUserData);
      } else {
        console.warn('⚠️ No CA document found for uid:', user.uid);
      }

      // 2. Fetch Clients
      const clientsQuery = query(collection(db, 'users'), where('connectedCA', '==', user.uid));
      const clientsSnap = await getDocs(clientsQuery);

      const clientsList = await Promise.all(clientsSnap.docs.map(async (doc) => {
        const clientData = doc.data();
        // Fetch invoices for this client (fetch ALL to ensure accurate count)
        const invoicesQuery = query(
          collection(db, 'users', doc.id, 'invoices')
        );
        const invoicesSnap = await getDocs(invoicesQuery);
        const invoiceCount = invoicesSnap.size;
        const invoices = invoicesSnap.docs.map(d => d.data());

        // Calculate last activity from latest invoice or fallback to lastLogin
        let lastActive = clientData.lastLogin;
        let latestInvoiceDate = null;

        if (invoices.length > 0) {
          // Sort in memory to find latest
          invoices.sort((a, b) => {
            const dateA = new Date(a.invoiceDate || a.createdAt || 0).getTime();
            const dateB = new Date(b.invoiceDate || b.createdAt || 0).getTime();
            return dateB - dateA;
          });

          latestInvoiceDate = invoices[0].invoiceDate || invoices[0].createdAt;
          // If invoice is more recent than lastLogin (or if lastLogin is missing), use invoice date
          if (!lastActive || new Date(latestInvoiceDate) > new Date(lastActive)) {
            lastActive = latestInvoiceDate;
          }
        }

        // Format lastActive for display
        const formattedLastActive = lastActive
          ? new Date(lastActive).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
          : 'Never';

        // Determine Status
        let status = 'pending'; // Default
        if (invoices.length > 0) {
          // If latest invoice is within last 30 days -> Active
          const daysSinceLastInvoice = (new Date().getTime() - new Date(latestInvoiceDate || 0).getTime()) / (1000 * 3600 * 24);
          if (daysSinceLastInvoice < 30) {
            status = 'filed'; // Using 'filed' to represent Active/Good standing for now
          } else {
            status = 'pending'; // Inactive/Pending
          }
        } else {
          status = 'error'; // No invoices yet
        }

        return {
          id: doc.id,
          name: clientData.billerName || clientData.email || 'Unknown',
          gstin: clientData.billerGstin || 'N/A',
          status: status,
          invoiceCount: invoiceCount,
          lastActive: formattedLastActive,
          ...clientData
        };
      }));

      setClients(clientsList);

      // 3. Calculate Stats
      const totalInvoices = clientsList.reduce((acc, client) => acc + (client.invoiceCount || 0), 0);
      setStats({
        totalClients: clientsList.length,
        totalInvoices: totalInvoices,
        pendingReturns: Math.floor(clientsList.length * 0.3), // Mock data
        revenue: totalInvoices * 500 // Mock revenue calculation
      });

    } catch (error) {
      console.error('Error fetching dashboard data:', error);
      toast('Error', 'Failed to load dashboard data. Please try again.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const copyInviteCode = () => {
    if (caData?.inviteCode) {
      navigator.clipboard.writeText(caData.inviteCode);
      setCopied(true);
      toast('Copied!', 'Invite code copied to clipboard.', 'success');
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleDownloadAllInvoices = async (client: any) => {
    toast('Download Initiated', `Preparing invoices for ${client.billerName}.`, 'info');
    try {
      const invoicesSnap = await getDocs(collection(db, 'users', client.id, 'invoices'));
      const invoices = invoicesSnap.docs.map(doc => doc.data());

      if (invoices.length === 0) {
        toast('No Invoices', 'This client has no invoices to download.', 'info');
        return;
      }

      // Generate CSV
      const headers = ['Invoice Number', 'Date', 'Customer Name', 'GSTIN', 'Total Amount', 'Status'];
      const csvContent = [
        headers.join(','),
        ...invoices.map(inv => [
          inv.invoiceNumber,
          inv.invoiceDate,
          `"${inv.customerName}"`,
          inv.customerGstin,
          inv.totalAmount,
          'Generated'
        ].join(','))
      ].join('\n');

      // Create Blob and Download
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.setAttribute('href', url);
      link.setAttribute('download', `invoices_${client.billerName}_${new Date().toISOString().split('T')[0]}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      toast('Success', 'Invoices downloaded successfully.', 'success');
    } catch (error) {
      console.error('Error downloading invoices:', error);
      toast('Error', 'Failed to download invoices.', 'error');
    }
  };

  const handleExportClientList = () => {
    if (clients.length === 0) {
      toast('No Clients', 'No clients to export.', 'info');
      return;
    }

    const headers = ['Client Name', 'Email', 'GSTIN', 'Status', 'Invoices', 'Last Active'];
    const csvContent = [
      headers.join(','),
      ...clients.map(client => [
        `"${client.billerName || 'Unknown'}"`,
        client.email,
        client.billerGstin || 'N/A',
        client.status,
        client.invoiceCount || 0,
        client.lastActive
      ].join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `clients_export_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    toast('Success', 'Client list exported successfully.', 'success');
  };

  return (
    <div className="p-6 space-y-8 max-w-7xl mx-auto">
      {/* Header Section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">Control Tower</h1>
          <p className="text-muted-foreground mt-1">
            Manage your practice, clients, and compliance in one place.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {/* Invite Code Card (Mini) */}
          {caData?.inviteCode && (
            <div className="flex items-center gap-2 px-4 py-2 bg-primary/10 border border-primary/20 rounded-lg">
              <span className="text-xs font-medium text-primary uppercase tracking-wider">Invite Code:</span>
              <code className="text-sm font-bold text-foreground">{caData.inviteCode}</code>
              <Button variant="ghost" size="icon" className="h-6 w-6 ml-1" onClick={copyInviteCode}>
                {copied ? <Check className="h-3 w-3 text-green-600" /> : <Copy className="h-3 w-3" />}
              </Button>
            </div>
          )}

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" className="gap-2">
                ✨ CA Tools <ChevronDown className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuItem onClick={() => setView('workspaces')}>
                <span className="mr-2">🏢</span> Workspaces
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => setView('financial-reports')}>
                <span className="mr-2">📊</span> Financial Reports
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setView('tds')}>
                <span className="mr-2">🧮</span> TDS Management
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setView('compliance')}>
                <span className="mr-2">⚖️</span> Compliance Calendar
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => setView('team')}>
                <span className="mr-2">👥</span> Team Management
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          <Button onClick={() => setView('create_invoice')}>
            <Plus className="mr-2 h-4 w-4" /> New Invoice
          </Button>
        </div>
      </div>

      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="bg-card border-border/50 shadow-sm hover:shadow-md transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Clients</CardTitle>
            <Users className="h-4 w-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalClients}</div>
            <p className="text-xs text-muted-foreground mt-1">
              <span className="text-green-500 font-medium">Active</span> across all workspaces
            </p>
          </CardContent>
        </Card>

        {/* Invite Client Card (Replaces Pending Returns) */}
        <Card className="bg-primary/5 border-primary/20 shadow-sm hover:shadow-md transition-shadow relative overflow-hidden">
          <div className="absolute top-0 right-0 p-2 opacity-10">
            <Users className="h-24 w-24 text-primary" />
          </div>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-primary">Invite Clients</CardTitle>
            <Copy className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2 mt-1">
              <code className="text-xl font-bold text-foreground bg-background/50 px-2 py-1 rounded border border-border/50">
                {caData?.inviteCode || '...'}
              </code>
              <Button variant="ghost" size="sm" className="h-8 w-8 p-0" onClick={copyInviteCode}>
                {copied ? <Check className="h-4 w-4 text-green-600" /> : <Copy className="h-4 w-4" />}
              </Button>
            </div>
            <p className="text-xs text-muted-foreground mt-2">
              Share this code with clients to connect.
            </p>
          </CardContent>
        </Card>

        <Card className="bg-card border-border/50 shadow-sm hover:shadow-md transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Invoices</CardTitle>
            <FileText className="h-4 w-4 text-purple-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalInvoices}</div>
            <p className="text-xs text-muted-foreground mt-1">
              Processed this month
            </p>
          </CardContent>
        </Card>

        <Card className="bg-card border-border/50 shadow-sm hover:shadow-md transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Est. Revenue</CardTitle>
            <TrendingUp className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">₹{stats.revenue.toLocaleString('en-IN')}</div>
            <p className="text-xs text-muted-foreground mt-1">
              <span className="text-green-500">↑ 12%</span> from last month
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Main Content Area */}
      <div className="space-y-4">
        <Tabs defaultValue="clients" className="w-full">
          <div className="flex items-center justify-between mb-4">
            <TabsList>
              <TabsTrigger value="clients">Clients</TabsTrigger>
              <TabsTrigger value="activity">Recent Activity</TabsTrigger>
              <TabsTrigger value="reminders">Reminders</TabsTrigger>
            </TabsList>
          </div>

          <TabsContent value="clients" className="space-y-4">
            {/* High Density Client Table */}
            <ClientTable
              clients={clients}
              loading={loading}
              onViewClient={(client) => {
                setSelectedClientId(client.id);
                setView('client_view');
                toast('View Client', `Viewing dashboard for ${client.billerName}`, 'info');
              }}
              onDownloadAll={handleDownloadAllInvoices}
              onRefresh={fetchDashboardData}
              onExportList={handleExportClientList}
            />
          </TabsContent>

          <TabsContent value="activity">
            <Card>
              <CardHeader>
                <CardTitle>Recent Activity</CardTitle>
                <CardDescription>Latest actions across your client base.</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-center py-8 text-muted-foreground">
                  No recent activity to show.
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="reminders">
            <Card>
              <CardHeader>
                <CardTitle>Reminders & Alerts</CardTitle>
                <CardDescription>Upcoming deadlines and compliance alerts.</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-center py-8 text-muted-foreground">
                  No pending reminders.
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default CADashboard;
