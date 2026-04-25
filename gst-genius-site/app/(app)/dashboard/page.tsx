'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { signOut } from 'firebase/auth';
import { auth, db } from '@/lib/firebaseConfig';
import { doc, setDoc, collection, addDoc } from 'firebase/firestore';

// Custom Hooks & Components
import { useDashboardData } from '@/hooks/useDashboardData';
import { DashboardHeader } from '@/components/app/dashboard/DashboardHeader';
import { UpgradeModal } from '@/components/app/dashboard/UpgradeModal';
import { CAToggleBar } from '@/components/app/dashboard/CAToggleBar';
import { ToastContainer } from '@/components/ui/toast-container';

// View Components
import Dashboard from '@/components/app/views/Dashboard';
import InvoiceForm from '@/components/app/views/InvoiceForm';
import Settings from '@/components/app/views/Settings';
import Reports from '@/components/app/views/Reports';
import EwayBillForm from '@/components/app/views/EwayBillForm';
import CADashboard from '@/components/app/views/CADashboard';
import Analytics from '@/components/app/views/Analytics';
import Profile from '@/components/app/views/Profile';
import ShareInvoice from '@/components/app/views/ShareInvoice';
import Purchases from '@/components/app/views/Purchases';
import FinancialReports from '@/components/app/views/FinancialReports';
import CACompliance from '@/components/app/views/CACompliance';
import Customers from '@/components/app/views/Customers';
import TeamManagement from '@/components/app/views/TeamManagement';
import RecurringInvoices from '@/components/app/views/RecurringInvoices';
import Quotations from '@/components/app/views/Quotations';
import Inventory from '@/components/app/views/Inventory';
import TDSManagement from '@/components/app/views/TDSManagement';
import WorkspaceSelector from '@/components/app/views/WorkspaceSelector';
import WorkspaceView from '@/components/app/views/WorkspaceView';
import MultiCurrency from '@/components/app/views/MultiCurrency';
import PaymentLinks from '@/components/app/views/PaymentLinks';
import WhatsAppConfig from '@/components/app/views/WhatsAppConfig';

export default function AppDashboard() {
  const router = useRouter();

  // Use the custom hook for data management
  const {
    user,
    loading,
    currentView,
    setCurrentView,
    invoices,
    settings,
    userRole,
    userPlan,
    userData,
    isCAMode,
    setIsCAMode,
    notifications,
    setNotifications,
    selectedWorkspaceId,
    setSelectedWorkspaceId,
    clearedNotificationIds,
    setClearedNotificationIds,
    selectedClientId,
    setSelectedClientId
  } = useDashboardData();

  const [isUpgradeModalOpen, setIsUpgradeModalOpen] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [selectedInvoiceId, setSelectedInvoiceId] = useState<string | null>(null);

  // --- Handlers ---

  const handleLogout = async () => {
    try {
      await signOut(auth);
      router.push('/');
    } catch (error) {
      console.error('Error signing out:', error);
    }
  };

  const handleSaveSettings = async (newSettings: any) => {
    if (!user) return;
    const userRef = doc(db, 'users', user.uid);
    await setDoc(userRef, newSettings, { merge: true });
    setCurrentView('dashboard');
  };

  const handleSaveInvoice = async (invoiceData: any) => {
    if (!user) return;

    // Determine target user ID (CA's client or CA themselves)
    const targetUserId = (userRole === 'ca' && selectedClientId) ? selectedClientId : user.uid;

    try {
      if (invoiceData.id && !invoiceData.id.startsWith('inv_')) {
        // UPDATE existing invoice
        const invoiceRef = doc(db, 'users', targetUserId, 'invoices', invoiceData.id);
        await setDoc(invoiceRef, invoiceData, { merge: true });
      } else {
        // ADD new invoice
        if (invoiceData.id) delete invoiceData.id;
        const invoicesCol = collection(db, 'users', targetUserId, 'invoices');
        await addDoc(invoicesCol, invoiceData);
      }
      setCurrentView(selectedClientId ? 'client_view' : 'dashboard');
    } catch (e) {
      console.error('Error saving invoice: ', e);
      alert('Failed to save invoice: ' + (e as any).message);
    }
  };

  const handleClearNotifications = () => {
    const notifIds = notifications.map(n => n.id);
    const newClearedIds = new Set([...clearedNotificationIds, ...notifIds]);
    setClearedNotificationIds(newClearedIds);
    localStorage.setItem(
      `cleared_notifications_${user?.uid}`,
      JSON.stringify(Array.from(newClearedIds))
    );
    setNotifications([]);
    setShowNotifications(false);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-primary/5 via-background to-primary/10 flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="w-16 h-16 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="text-lg text-muted-foreground">Loading your dashboard...</p>
        </div>
      </div>
    );
  }

  if (!user) return null;

  return (
    <>
      <ToastContainer />
      <div className="min-h-screen bg-gradient-to-br from-primary/5 via-background to-primary/10">

        <DashboardHeader
          userPlan={userPlan}
          onLogout={handleLogout}
          userRole={userRole}
          isCAMode={isCAMode}
          setIsCAMode={setIsCAMode}
          notifications={notifications}
          showNotifications={showNotifications}
          setShowNotifications={setShowNotifications}
          onClearNotifications={handleClearNotifications}
        />

        <UpgradeModal
          isOpen={isUpgradeModalOpen}
          onClose={() => setIsUpgradeModalOpen(false)}
          userPlan={userPlan}
        />

        {/* CA Toggle Bar */}
        {userRole === 'ca' && (
          <CAToggleBar
            isCAMode={isCAMode}
            setIsCAMode={setIsCAMode}
            notifications={notifications}
            showNotifications={showNotifications}
            setShowNotifications={setShowNotifications}
            onClearNotifications={handleClearNotifications}
            user={user}
          />
        )}

        {/* Main Content - View Router */}
        <div className="w-full">
          {/* 🔥 WORKSPACE VIEW: Separate workspace interface */}
          {selectedWorkspaceId ? (
            <WorkspaceView
              user={user}
              organizationId={selectedWorkspaceId}
              onBack={() => {
                setSelectedWorkspaceId(null);
                setCurrentView('workspaces');
              }}
            />
          ) : currentView === 'workspaces' ? (
            <WorkspaceSelector
              user={user}
              userPlan={userPlan}
              onSelectWorkspace={(orgId) => setSelectedWorkspaceId(orgId)}
              onBack={() => setCurrentView('dashboard')}
            />
          ) : (
            <>
              {/* Render appropriate view based on role and currentView */}
              {userRole === 'ca' && isCAMode && (
                <>
                  {currentView === 'dashboard' && (
                    <CADashboard
                      setView={setCurrentView}
                      user={user}
                      onLogout={handleLogout}
                      userPlan={userPlan}
                      setIsUpgradeModalOpen={setIsUpgradeModalOpen}
                      setSelectedClientId={setSelectedClientId}
                    />
                  )}

                  {currentView === 'create_invoice' && (
                    <InvoiceForm
                      setView={setCurrentView}
                      onSaveInvoice={handleSaveInvoice}
                      settings={settings}
                      userPlan={userPlan}
                      invoiceCount={invoices.length}
                      setIsUpgradeModalOpen={setIsUpgradeModalOpen}
                    />
                  )}

                  {currentView === 'edit_invoice' && (
                    <InvoiceForm
                      setView={setCurrentView}
                      onSaveInvoice={handleSaveInvoice}
                      settings={settings}
                      initialData={invoices.find(i => i.id === selectedInvoiceId)}
                      userPlan={userPlan}
                      invoiceCount={invoices.length}
                      setIsUpgradeModalOpen={setIsUpgradeModalOpen}
                    />
                  )}

                  {currentView === 'client_view' && (
                    <div className="relative">
                      <div className="bg-blue-50 border-b border-blue-100 p-2 text-center text-sm text-blue-800 font-medium sticky top-0 z-10">
                        👁️ Viewing Client Dashboard
                        <button
                          onClick={() => {
                            setSelectedClientId(null);
                            setCurrentView('dashboard');
                          }}
                          className="ml-4 underline hover:text-blue-900"
                        >
                          Exit View
                        </button>
                      </div>
                      <Dashboard
                        setView={setCurrentView}
                        invoices={invoices}
                        onSelectInvoice={(id: string) => {
                          setSelectedInvoiceId(id);
                          setCurrentView('eway_bill');
                        }}
                        settings={settings} // Note: These are still CA's settings, might need client settings later
                        onSave={handleSaveInvoice}
                        user={user}
                        onLogout={handleLogout}
                        userEmail={user?.email || ''}
                        userPlan={userPlan}
                        setIsUpgradeModalOpen={setIsUpgradeModalOpen}
                      />
                    </div>
                  )}

                  {currentView === 'profile' && (
                    <Profile
                      setView={setCurrentView}
                      user={user}
                      onLogout={handleLogout}
                    />
                  )}

                  {currentView === 'settings' && (
                    <Settings
                      setView={setCurrentView}
                      currentSettings={settings}
                      onSave={handleSaveSettings}
                    />
                  )}

                  {currentView === 'compliance' && (
                    <CACompliance
                      setView={setCurrentView}
                      user={user}
                      userData={userData}
                    />
                  )}

                  {currentView === 'purchases' && (
                    <Purchases
                      setView={setCurrentView}
                      user={user}
                    />
                  )}

                  {currentView === 'financial-reports' && (
                    <FinancialReports
                      setView={setCurrentView}
                      user={user}
                      userRole={userRole}
                    />
                  )}

                  {currentView === 'customers' && (
                    <Customers
                      setView={setCurrentView}
                      user={user}
                    />
                  )}

                  {/* CA-SPECIFIC FEATURES */}
                  {currentView === 'team' && (
                    <TeamManagement user={user} setView={setCurrentView} userPlan={userPlan} />
                  )}

                  {currentView === 'tds' && (
                    <TDSManagement user={user} setView={setCurrentView} />
                  )}
                </>
              )}

              {/* CA in Client Mode - Shows all client features OR Regular Client */}
              {(userRole !== 'ca' || !isCAMode) && (
                <>
                  {currentView === 'dashboard' && (
                    <Dashboard
                      setView={setCurrentView}
                      invoices={invoices}
                      onSelectInvoice={(id: string) => {
                        setSelectedInvoiceId(id);
                        setCurrentView('eway_bill');
                      }}
                      settings={settings}
                      onSave={handleSaveInvoice}
                      user={user}
                      onLogout={handleLogout}
                      userEmail={user?.email || ''}
                      userPlan={userPlan}
                      setIsUpgradeModalOpen={setIsUpgradeModalOpen}
                    />
                  )}

                  {currentView === 'settings' && (
                    <Settings
                      setView={setCurrentView}
                      currentSettings={settings}
                      onSave={handleSaveSettings}
                    />
                  )}

                  {currentView === 'reports' && (
                    <Reports
                      setView={setCurrentView}
                      invoices={invoices}
                    />
                  )}

                  {currentView === 'eway_bill' && (
                    <EwayBillForm
                      setView={setCurrentView}
                      invoice={invoices.find(i => i.id === selectedInvoiceId)}
                      onSave={handleSaveInvoice}
                    />
                  )}

                  {currentView === 'analytics' && (
                    <Analytics
                      setView={setCurrentView}
                      invoices={invoices}
                    />
                  )}

                  {currentView === 'profile' && (
                    <Profile
                      setView={setCurrentView}
                      user={user}
                      onLogout={handleLogout}
                    />
                  )}

                  {currentView === 'share_invoice' && (
                    <ShareInvoice
                      setView={setCurrentView}
                      invoice={invoices.find(i => i.id === selectedInvoiceId)}
                    />
                  )}

                  {currentView === 'purchases' && (
                    <Purchases
                      setView={setCurrentView}
                      user={user}
                    />
                  )}

                  {currentView === 'financial-reports' && (
                    <FinancialReports
                      setView={setCurrentView}
                      user={user}
                      userRole={userRole}
                    />
                  )}

                  {currentView === 'customers' && (
                    <Customers
                      setView={setCurrentView}
                      user={user}
                    />
                  )}

                  {currentView === 'team' && (
                    <TeamManagement user={user} setView={setCurrentView} userPlan={userPlan} />
                  )}

                  {currentView === 'recurring' && (
                    <RecurringInvoices user={user} setView={setCurrentView} />
                  )}

                  {currentView === 'quotations' && (
                    <Quotations user={user} setView={setCurrentView} />
                  )}

                  {currentView === 'inventory' && (
                    <Inventory user={user} setView={setCurrentView} />
                  )}

                  {currentView === 'tds' && (
                    <TDSManagement user={user} setView={setCurrentView} />
                  )}

                  {currentView === 'multi-currency' && (
                    <MultiCurrency user={user} setView={setCurrentView} />
                  )}

                  {currentView === 'payment-links' && (
                    <PaymentLinks user={user} setView={setCurrentView} />
                  )}

                  {currentView === 'whatsapp-config' && (
                    <WhatsAppConfig user={user} setView={setCurrentView} />
                  )}
                </>
              )}
            </>
          )}
        </div>
      </div>
    </>
  );
}
