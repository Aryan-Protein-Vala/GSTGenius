'use client';

import React, { useState, useEffect } from 'react';
import { collection, getDocs, doc, updateDoc, query, where, addDoc } from 'firebase/firestore';
import { db } from '@/lib/firebaseConfig';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';

interface CAComplianceProps {
  setView: (view: string) => void;
  user: any;
  userData: any;
}

const CACompliance = ({ setView, user, userData }: CAComplianceProps) => {
  const [clients, setClients] = useState<any[]>([]);
  const [selectedClient, setSelectedClient] = useState<any>(null);
  const [complianceItems, setComplianceItems] = useState<any[]>([]);
  const [documentRequests, setDocumentRequests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [docType, setDocType] = useState('Purchase Invoices');
  const [docNotes, setDocNotes] = useState('');

  useEffect(() => {
    loadClients();
  }, [user]);

  const loadClients = async () => {
    if (!user) return;
    try {
      const clientsQuery = query(
        collection(db, 'users'),
        where('connectedCA', '==', user.uid)
      );
      const clientsSnap = await getDocs(clientsQuery);
      const clientsList = clientsSnap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setClients(clientsList);
      setLoading(false);
    } catch (error) {
      console.error('Error loading clients:', error);
      setLoading(false);
    }
  };

  const loadClientCompliance = async (clientId: string) => {
    try {
      const invoicesSnap = await getDocs(collection(db, 'users', clientId, 'invoices'));
      const invoices = invoicesSnap.docs.map(doc => ({ id: doc.id, ...doc.data() }));

      // Calculate compliance requirements
      const thisMonth = new Date().toISOString().slice(0, 7);
      const monthlyInvoices = invoices.filter((inv: any) => inv.invoiceDate?.startsWith(thisMonth));
      
      const items = [
        {
          name: 'GSTR-1 Filing',
          dueDate: getGSTR1DueDate(),
          status: monthlyInvoices.length > 0 ? 'pending' : 'not_applicable',
          description: `${monthlyInvoices.length} invoices this month`,
        },
        {
          name: 'GSTR-3B Filing',
          dueDate: getGSTR3BDueDate(),
          status: 'pending',
          description: 'Monthly return due',
        },
        {
          name: 'Payment Status Review',
          dueDate: getEndOfMonth(),
          status: 'in_progress',
          description: `${invoices.filter((inv: any) => inv.paymentStatus === 'unpaid').length} unpaid invoices`,
        },
      ];

      setComplianceItems(items);
    } catch (error) {
      console.error('Error loading compliance:', error);
    }
  };

  const getGSTR1DueDate = () => {
    const now = new Date();
    const nextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 11);
    return nextMonth.toISOString().split('T')[0];
  };

  const getGSTR3BDueDate = () => {
    const now = new Date();
    const nextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 20);
    return nextMonth.toISOString().split('T')[0];
  };

  const getEndOfMonth = () => {
    const now = new Date();
    const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    return lastDay.toISOString().split('T')[0];
  };

  const requestDocument = async () => {
    if (!selectedClient || !docType.trim()) {
      alert('Please select a client and document type');
      return;
    }

    try {
      // Create notification for client
      await addDoc(collection(db, 'notifications'), {
        type: 'document_request',
        title: 'Document Request from Your CA',
        message: docNotes || `Your CA has requested: ${docType}`,
        documentType: docType,
        recipientId: selectedClient.id,
        senderId: user.uid,
        senderRole: 'ca',
        read: false,
        createdAt: new Date().toISOString(),
      });

      alert('Document request sent to ' + selectedClient.billerName);
      setDocType('Purchase Invoices');
      setDocNotes('');
    } catch (error) {
      console.error('Error requesting document:', error);
      alert('Failed to send request');
    }
  };

  const getComplianceScore = (client: any) => {
    // Calculate compliance score based on filing status, payment history, etc.
    let score = 100;
    
    if (client.lastGSTR1Filed) {
      const daysSinceFiling = Math.floor((Date.now() - new Date(client.lastGSTR1Filed).getTime()) / (1000 * 60 * 60 * 24));
      if (daysSinceFiling > 30) score -= 20;
    } else {
      score -= 30;
    }

    return Math.max(0, score);
  };

  if (loading) {
    return <div className="p-6">Loading compliance data...</div>;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="p-6">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <Button variant="outline" onClick={() => setView('dashboard')}>
              ← Back
            </Button>
            <h2 className="text-2xl font-bold text-gray-900">CA Compliance Dashboard</h2>
          </div>
        </div>

        {/* Compliance Calendar */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Upcoming Deadlines</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded">
                <p className="text-sm font-medium text-red-900">GSTR-3B Due</p>
                <p className="text-2xl font-bold text-red-700">{getGSTR3BDueDate()}</p>
                <p className="text-xs text-red-600 mt-1">{clients.length} clients pending</p>
              </div>
              <div className="bg-amber-50 border-l-4 border-amber-500 p-4 rounded">
                <p className="text-sm font-medium text-amber-900">GSTR-1 Due</p>
                <p className="text-2xl font-bold text-amber-700">{getGSTR1DueDate()}</p>
                <p className="text-xs text-amber-600 mt-1">Monthly filing</p>
              </div>
              <div className="bg-blue-50 border-l-4 border-blue-500 p-4 rounded">
                <p className="text-sm font-medium text-blue-900">End of Month</p>
                <p className="text-2xl font-bold text-blue-700">{getEndOfMonth()}</p>
                <p className="text-xs text-blue-600 mt-1">Payment review</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Client Compliance Status */}
        <Card>
          <CardHeader>
            <CardTitle>Client Compliance Status</CardTitle>
          </CardHeader>
          <CardContent>
            {clients.length === 0 ? (
              <p className="text-center py-8 text-gray-500">No clients connected</p>
            ) : (
              <div className="space-y-3">
                {clients.map(client => {
                  const score = getComplianceScore(client);
                  return (
                    <div
                      key={client.id}
                      className="border rounded-lg p-4 hover:border-purple-300 transition-colors cursor-pointer"
                      onClick={() => {
                        setSelectedClient(client);
                        loadClientCompliance(client.id);
                      }}
                    >
                      <div className="flex justify-between items-start">
                        <div>
                          <h4 className="font-semibold text-gray-900">{client.billerName || client.email}</h4>
                          <p className="text-sm text-gray-500">GSTIN: {client.billerGstin || 'Not provided'}</p>
                        </div>
                        <div className="text-right">
                          <div className="flex items-center gap-2">
                            <div className={`w-3 h-3 rounded-full ${score >= 80 ? 'bg-green-500' : score >= 50 ? 'bg-amber-500' : 'bg-red-500'}`}></div>
                            <span className="text-sm font-medium">{score}% Compliant</span>
                          </div>
                          <p className="text-xs text-gray-500 mt-1">Last updated: {new Date().toLocaleDateString()}</p>
                        </div>
                      </div>

                      {selectedClient?.id === client.id && complianceItems.length > 0 && (
                        <div className="mt-4 pt-4 border-t space-y-2">
                          {complianceItems.map((item, idx) => (
                            <div key={idx} className="flex justify-between items-center p-2 bg-gray-50 rounded">
                              <div>
                                <p className="text-sm font-medium text-gray-900">{item.name}</p>
                                <p className="text-xs text-gray-500">{item.description}</p>
                              </div>
                              <div className="text-right">
                                <p className="text-xs text-gray-600">Due: {item.dueDate}</p>
                                <span className={`text-xs px-2 py-1 rounded-full ${
                                  item.status === 'completed' ? 'bg-green-100 text-green-700' :
                                  item.status === 'in_progress' ? 'bg-blue-100 text-blue-700' :
                                  'bg-amber-100 text-amber-700'
                                }`}>
                                  {item.status.replace('_', ' ')}
                                </span>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Document Request Tool */}
        {selectedClient && (
          <Card className="mt-6">
            <CardHeader>
              <CardTitle>Request Documents from {selectedClient.billerName}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div>
                  <label className="text-sm font-medium block mb-2">Document Type</label>
                  <select 
                    value={docType}
                    onChange={(e) => setDocType(e.target.value)}
                    className="flex h-9 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm"
                  >
                    <option>Purchase Invoices</option>
                    <option>Bank Statements</option>
                    <option>GST Returns</option>
                    <option>TDS Certificates</option>
                    <option>Other Documents</option>
                  </select>
                </div>
                <div>
                  <label className="text-sm font-medium block mb-2">Notes</label>
                  <Input 
                    value={docNotes}
                    onChange={(e) => setDocNotes(e.target.value)}
                    placeholder="Please provide documents for Q1 2024" 
                  />
                </div>
                <Button className="w-full" onClick={requestDocument}>Send Request</Button>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
};

export default CACompliance;
