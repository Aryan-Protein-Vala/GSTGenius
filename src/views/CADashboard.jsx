// src/views/CADashboard.jsx
import React, { useState, useEffect } from 'react';
import { collection, query, where, getDocs, doc, getDoc } from 'firebase/firestore';
import { db } from '../firebaseConfig';
import { Button } from '../components/ui/Button';
import { Card, CardHeader, CardTitle, CardContent } from '../components/ui/Card';
import AnimatedPage from '../components/AnimatedPage';
import { generateInvoicePDF } from '../utils/pdfGenerator';

const CADashboard = ({ user, onLogout, setView }) => {
  const [caData, setCAData] = useState(null);
  const [connectedClients, setConnectedClients] = useState([]);
  const [selectedClient, setSelectedClient] = useState(null);
  const [clientInvoices, setClientInvoices] = useState([]);
  const [loading, setLoading] = useState(true);

  // Load CA data and connected clients
  useEffect(() => {
    if (!user) return;

    const loadCAData = async () => {
      try {
        // Get CA's user document
        const caRef = doc(db, 'users', user.uid);
        const caSnap = await getDoc(caRef);
        
        if (caSnap.exists()) {
          const data = caSnap.data();
          setCAData(data);
          
          // Find all clients connected to this CA
          const clientsQuery = query(
            collection(db, 'users'),
            where('connectedCA', '==', user.uid)
          );
          
          const clientsSnap = await getDocs(clientsQuery);
          const clients = [];
          clientsSnap.forEach((doc) => {
            clients.push({ id: doc.id, ...doc.data() });
          });
          
          setConnectedClients(clients);
        }
        setLoading(false);
      } catch (error) {
        console.error('❌ Error loading CA data:', error);
        setLoading(false);
      }
    };

    loadCAData();
  }, [user]);

  // Load invoices for selected client
  useEffect(() => {
    if (!selectedClient) {
      setClientInvoices([]);
      return;
    }

    const loadClientInvoices = async () => {
      try {
        const invoicesRef = collection(db, 'users', selectedClient.id, 'invoices');
        const invoicesSnap = await getDocs(invoicesRef);
        
        const invoices = [];
        invoicesSnap.forEach((doc) => {
          invoices.push({ id: doc.id, ...doc.data() });
        });
        
        setClientInvoices(invoices);
      } catch (error) {
        console.error('❌ Error loading client invoices:', error);
      }
    };

    loadClientInvoices();
  }, [selectedClient]);

  const handleDownloadInvoice = (invoice, clientSettings) => {
    generateInvoicePDF(invoice, clientSettings);
  };

  const copyInviteCode = () => {
    if (caData?.inviteCode) {
      navigator.clipboard.writeText(caData.inviteCode);
      alert('Invite code copied to clipboard!');
    }
  };

  if (loading) {
    return (
      <AnimatedPage>
        <div className="p-6 flex items-center justify-center">
          <p className="text-slate-500">Loading...</p>
        </div>
      </AnimatedPage>
    );
  }

  return (
    <AnimatedPage>
      {/* Header */}
      <div className="p-6 border-b border-gray-200 overflow-x-hidden">
        <div className="flex justify-between items-center mb-1">
          <div className="flex items-center gap-3">
            <img 
              src="/gst-genius-logo.png" 
              alt="GST Genius" 
              className="h-8 w-auto"
            />
            <h1 className="text-xl font-bold text-gray-900">
              CA Dashboard
            </h1>
          </div>
          
          <div className="flex items-center space-x-2">
            <Button 
              variant="outline" 
              onClick={() => setView('profile')}
              size="sm"
              title="Profile"
            >
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" />
              </svg>
            </Button>
            <Button 
              variant="outline" 
              onClick={() => setView('settings')}
              size="sm"
            >
              Settings
            </Button>
            <Button 
              variant="destructive" 
              onClick={onLogout}
              size="sm"
              title="Logout"
            >
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15M12 9l-3 3m0 0l3 3m-3-3h12.75" />
              </svg>
            </Button>
          </div>
        </div>
        <p className="text-sm text-gray-500">{user?.email}</p>
      </div>

      {/* Content */}
      <div className="p-6 space-y-6 overflow-x-hidden">
        {/* Invite Code Card */}
        <Card>
          <CardHeader>
            <CardTitle>Your Invite Code</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-3xl font-bold text-slate-900 tracking-wider">
                  {caData?.inviteCode || 'N/A'}
                </p>
                <p className="text-sm text-slate-500 mt-1">
                  Share this code with clients to connect
                </p>
              </div>
              <Button onClick={copyInviteCode} variant="outline">
                Copy Code
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Connected Clients */}
        <Card>
          <CardHeader>
            <CardTitle>Connected Clients ({connectedClients.length})</CardTitle>
          </CardHeader>
          <CardContent>
            {connectedClients.length === 0 ? (
              <p className="text-slate-500 text-center py-4">
                No clients connected yet. Share your invite code!
              </p>
            ) : (
              <div className="space-y-2">
                {connectedClients.map((client) => (
                  <div
                    key={client.id}
                    className={`p-4 rounded-lg border cursor-pointer transition-all ${
                      selectedClient?.id === client.id
                        ? 'border-slate-900 bg-slate-50'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                    onClick={() => setSelectedClient(client)}
                  >
                    <div className="flex justify-between items-center">
                      <div>
                        <h3 className="font-semibold text-slate-900">
                          {client.billerName || 'Unnamed Client'}
                        </h3>
                        <p className="text-sm text-slate-500">{client.email}</p>
                        <p className="text-xs text-slate-400 mt-1">
                          GSTIN: {client.billerGstin || 'N/A'}
                        </p>
                      </div>
                      {selectedClient?.id === client.id && (
                        <span className="text-xs font-medium text-slate-900">
                          VIEWING →
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Client Invoices */}
        {selectedClient && (
          <Card>
            <CardHeader>
              <CardTitle>
                {selectedClient.billerName}'s Invoices ({clientInvoices.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              {clientInvoices.length === 0 ? (
                <p className="text-slate-500 text-center py-4">
                  No invoices found for this client.
                </p>
              ) : (
                <div className="space-y-3">
                  {clientInvoices.map((invoice) => {
                    const total = invoice.items.reduce(
                      (acc, item) => acc + (item.qty * item.rate),
                      0
                    );
                    
                    return (
                      <div
                        key={invoice.id}
                        className="p-4 rounded-lg border border-slate-200 hover:border-slate-300 transition-all"
                      >
                        <div className="flex justify-between items-center">
                          <div>
                            <h4 className="font-semibold text-slate-900">
                              {invoice.customerName}
                            </h4>
                            <p className="text-sm text-slate-500">
                              Invoice #{invoice.invoiceNumber}
                            </p>
                            <p className="text-xs text-slate-400 mt-1">
                              {new Date(invoice.invoiceDate).toLocaleDateString('en-IN')}
                            </p>
                          </div>
                          <div className="flex items-center space-x-3">
                            <div className="text-right">
                              <span className="text-lg font-bold text-slate-900">
                                ₹{total.toFixed(2)}
                              </span>
                            </div>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleDownloadInvoice(invoice, selectedClient)}
                            >
                              Download
                            </Button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        )}
      </div>
    </AnimatedPage>
  );
};

export default CADashboard;
