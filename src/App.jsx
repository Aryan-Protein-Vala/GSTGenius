import { useState, useEffect } from 'react'
import { AnimatePresence } from 'framer-motion'
import { onAuthStateChanged, signOut } from "firebase/auth"
import { auth, db } from './firebaseConfig'
import { doc, getDoc, setDoc, collection, query, onSnapshot, addDoc, updateDoc } from 'firebase/firestore'
import Auth from './views/Auth'
import Dashboard from './views/Dashboard'
import CADashboard from './views/CADashboard'
import InvoiceForm from './views/InvoiceForm'
import EwayBillForm from './views/EwayBillForm'
import Reports from './views/Reports'
import Settings from './views/Settings'
import Profile from './views/Profile'
import Analytics from './views/Analytics'
import ShareInvoice from './views/ShareInvoice'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from './components/ui/Dialog'
import { Button } from './components/ui/Button'

function App() {
  const [currentView, setCurrentView] = useState('dashboard')
  const [invoices, setInvoices] = useState([])
  const [selectedInvoiceId, setSelectedInvoiceId] = useState(null)
  const [settings, setSettings] = useState({
    billerName: 'Your Company Name',
    billerGstin: 'Your GSTIN',
    billerAddress: 'Your Address',
  })
  const [user, setUser] = useState(null)
  const [userRole, setUserRole] = useState(null)
  const [userPlan, setUserPlan] = useState('free')
  const [isUpgradeModalOpen, setIsUpgradeModalOpen] = useState(false)
  const [loading, setLoading] = useState(true)

  // Listen for auth state changes
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      console.log('🔐 Auth state changed:', currentUser?.email || 'No user');
      setUser(currentUser);
      setLoading(false);
    });
    return () => unsubscribe(); // Cleanup on unmount
  }, []);

  // Load user data (settings + role + plan) from Firestore when user logs in
  useEffect(() => {
    if (!user) {
      // User logged out, clear data
      setSettings({
        billerName: 'Your Company Name',
        billerGstin: 'Your GSTIN',
        billerAddress: 'Your Address',
      });
      setUserRole(null);
      setUserPlan('free');
      return;
    }

    const userRef = doc(db, 'users', user.uid);
    
    const loadUserData = async () => {
      try {
        const userSnap = await getDoc(userRef);
        if (userSnap.exists()) {
          const userData = userSnap.data();
          console.log('⚙️ Loaded user data from Firestore:', userData.role, 'Plan:', userData.plan);
          
          // Set settings to only the biller info, not the whole doc
          setSettings({
            billerName: userData.billerName || 'Your Company Name',
            billerGstin: userData.billerGstin || 'Your GSTIN',
            billerAddress: userData.billerAddress || 'Your Address',
          });
          
          // Set the user role and plan
          setUserRole(userData.role);
          setUserPlan(userData.plan || 'free');
        }
      } catch (error) {
        console.error('❌ Error loading user data:', error);
      }
    };

    loadUserData();
  }, [user]);

  // Load invoices from Firestore in real-time
  useEffect(() => {
    if (!user) {
      setInvoices([]);
      return;
    }

    const invoicesRef = collection(db, 'users', user.uid, 'invoices');
    const q = query(invoicesRef);

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const invoicesData = [];
      snapshot.forEach((doc) => {
        invoicesData.push({ id: doc.id, ...doc.data() });
      });
      console.log('📦 Loaded from Firestore:', invoicesData.length, 'invoices');
      setInvoices(invoicesData);
    });

    return () => unsubscribe();
  }, [user]);

  const handleSaveSettings = async (newSettings) => {
    console.log('⚙️ handleSaveSettings called with:', newSettings);
    
    if (!user) return;
    
    const userRef = doc(db, 'users', user.uid);
    try {
      // Only update the biller fields, don't overwrite 'role', 'email', or 'inviteCode'
      await setDoc(userRef, newSettings, { merge: true });
      setSettings(newSettings);
      console.log('✅ Settings saved to Firestore');
      setCurrentView('dashboard');
    } catch (error) {
      console.error('❌ Error saving settings:', error);
    }
  };

  const handleSaveInvoice = async (invoiceData) => {
    console.log('💼 handleSaveInvoice called with:', invoiceData);
    
    if (!user) return;

    try {
      const invoicesRef = collection(db, 'users', user.uid, 'invoices');
      
      if (invoiceData.id) {
        // Update existing invoice
        console.log('✏️ Updating existing invoice:', invoiceData.id);
        const invoiceRef = doc(db, 'users', user.uid, 'invoices', invoiceData.id);
        await updateDoc(invoiceRef, invoiceData);
        console.log('✅ Invoice updated in Firestore');
      } else {
        // Create new invoice
        const newInvoice = {
          ...invoiceData,
          createdAt: new Date().toISOString(),
        };
        const docRef = await addDoc(invoicesRef, newInvoice);
        console.log('✅ New invoice created with ID:', docRef.id);
      }
    } catch (error) {
      console.error('❌ Error saving invoice:', error);
    }
    
    setCurrentView('dashboard');
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
      console.log('👋 User logged out');
      setInvoices([]);
      setSettings({
        billerName: 'Your Company Name',
        billerGstin: 'Your GSTIN',
        billerAddress: 'Your Address',
      });
    } catch (error) {
      console.error('❌ Error logging out:', error);
    }
  };

  // Redirect to pricing page on website
  const redirectToPricing = () => {
    // Opens website pricing page in new tab
    window.open('https://gstgenius-6f0d0.web.app/#pricing', '_blank');
  };

  if (loading) {
    return <div className="w-[400px] h-[500px] bg-gray-50 flex items-center justify-center text-gray-900">Loading...</div>
  }

  return (
    <div className="w-[400px] min-h-[500px] bg-gray-50 text-gray-900 overflow-y-auto">
      {/* --- UPGRADE MODAL --- */}
      <Dialog open={isUpgradeModalOpen} onOpenChange={setIsUpgradeModalOpen}>
        <DialogContent style={{ backgroundColor: '#ffffff', opacity: 1 }} className="!bg-white !opacity-100">
          <DialogHeader>
            <DialogTitle className="text-gray-900">🚀 Upgrade to Pro</DialogTitle>
            <DialogDescription className="text-gray-600">
              This is a Pro feature. To unlock it, please upgrade your plan.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4 text-gray-900">
            <p className="text-sm mb-3 font-medium">Free plans are limited to 10 invoices. The Pro plan unlocks:</p>
            <ul className="list-disc list-inside text-sm space-y-1">
              <li>✅ Unlimited Invoices</li>
              <li>📊 Reports & Analytics</li>
              <li>💬 WhatsApp Reminders</li>
              <li>📋 E-Way Bill Management</li>
            </ul>
          </div>
          <DialogFooter>
            <Button variant="default" className="w-full" onClick={redirectToPricing}>
              Upgrade Now → ₹299/month
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AnimatePresence mode="wait">
        {!user ? (
          <Auth key="auth" onLogin={(loggedInUser) => setUser(loggedInUser)} />
        ) : (
          <>
            {currentView === 'dashboard' && (
              userRole === 'ca' ? (
                <CADashboard 
                  user={user}
                  onLogout={handleLogout}
                  setView={setCurrentView}
                  userPlan={userPlan}
                  setIsUpgradeModalOpen={setIsUpgradeModalOpen}
                />
              ) : (
                <Dashboard 
                  setView={setCurrentView} 
                  invoices={invoices} 
                  onSelectInvoice={id => {
                    setSelectedInvoiceId(id);
                    setCurrentView('eway_bill');
                  }}
                  settings={settings}
                  onLogout={handleLogout}
                  userEmail={user?.email}
                  user={user}
                  onSave={handleSaveInvoice}
                  userPlan={userPlan}
                  setIsUpgradeModalOpen={setIsUpgradeModalOpen}
                />
              )
            )}

      {/* Client-only routes */}
      {userRole === 'client' && (
        <>
          {currentView === 'create_invoice' && (
            <InvoiceForm setView={setCurrentView} onSaveInvoice={handleSaveInvoice} settings={settings} userPlan={userPlan} />
          )}

          {/* --- NEW E-WAY BILL ROUTE --- */}
          {currentView === 'eway_bill' && (
            <EwayBillForm 
              setView={setCurrentView} 
              invoice={invoices.find(inv => inv.id === selectedInvoiceId)}
              onSave={handleSaveInvoice}
            />
          )}

          {/* --- NEW REPORTS ROUTE --- */}
          {currentView === 'reports' && (
            <Reports 
              setView={setCurrentView} 
              invoices={invoices}
              userPlan={userPlan}
            />
          )}
        </>
      )}

      {/* --- NEW SETTINGS ROUTE --- */}
      {currentView === 'settings' && (
        <Settings 
          setView={setCurrentView} 
          currentSettings={settings}
          onSave={handleSaveSettings}
        />
      )}

      {/* --- PROFILE ROUTE --- */}
      {currentView === 'profile' && (
        <Profile 
          setView={setCurrentView}
          user={user}
          onLogout={handleLogout}
        />
      )}

      {/* --- ANALYTICS ROUTE --- */}
      {currentView === 'analytics' && (
        <Analytics 
          setView={setCurrentView}
          user={user}
          invoices={invoices}
        />
      )}

      {/* --- SHARE INVOICE ROUTE --- */}
      {currentView === 'share_invoice' && (
        <ShareInvoice 
          setView={setCurrentView}
          invoice={invoices.find(inv => inv.id === selectedInvoiceId)}
          user={user}
          settings={settings}
        />
      )}
          </>
        )}
      </AnimatePresence>
    </div>
  )
}

export default App
