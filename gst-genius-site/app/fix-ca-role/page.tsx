'use client';

import { useState } from 'react';
import { doc, updateDoc, getDoc, deleteField } from 'firebase/firestore';
import { db, fixCAAccount } from '@/lib/firebaseConfig';
import { useAuth } from '@/components/auth-provider';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';

export default function FixCARole() {
  const { user, loading } = useAuth();
  const [status, setStatus] = useState('');
  const [currentRole, setCurrentRole] = useState('');
  const [isChecking, setIsChecking] = useState(false);

  const checkCurrentRole = async () => {
    if (!user) {
      setStatus('Please log in first');
      return;
    }

    setIsChecking(true);
    try {
      const userRef = doc(db, 'users', user.uid);
      const userDoc = await getDoc(userRef);
      
      if (userDoc.exists()) {
        const userData = userDoc.data();
        setCurrentRole(userData.role || 'not set');
        const wantsCA = userData.wantsToBeCA ? ' (has wantsToBeCA flag)' : '';
        setStatus(`Current role: ${userData.role || 'not set'}, Plan: ${userData.plan || 'not set'}${wantsCA}`);
      } else {
        setStatus('User document not found');
      }
    } catch (error: any) {
      setStatus(`Error checking role: ${error.message}`);
    } finally {
      setIsChecking(false);
    }
  };

  const fixRole = async () => {
    if (!user) {
      setStatus('Please log in first');
      return;
    }

    try {
      // Call Cloud Function to fix account
      const result: any = await fixCAAccount({});
      
      if (result.data.success) {
        setStatus(`✅ ${result.data.message} Refresh the dashboard to see CA Dashboard.`);
        setCurrentRole('ca');
        
        // Also remove wantsToBeCA flag locally
        const userRef = doc(db, 'users', user.uid);
        await updateDoc(userRef, {
          wantsToBeCA: deleteField()
        });
      } else {
        setStatus('❌ Failed to fix account. Please try again.');
      }
    } catch (error: any) {
      setStatus(`❌ Error: ${error.message}`);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p>Loading...</p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Card className="max-w-md">
          <CardHeader>
            <CardTitle>Fix CA Role</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground">Please log in first</p>
            <Button 
              onClick={() => window.location.href = '/'}
              className="mt-4"
            >
              Go to Login
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/5 via-background to-primary/10 flex items-center justify-center p-4">
      <Card className="max-w-2xl w-full">
        <CardHeader>
          <CardTitle className="text-2xl">🔧 Fix CA Account Role</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-4">
            <p className="text-foreground">
              This utility will update your account role to <code className="bg-muted px-2 py-1 rounded">ca</code> and remove the 
              <code className="bg-muted px-2 py-1 rounded">wantsToBeCA</code> flag if you've already paid.
            </p>

            <div className="bg-muted/50 p-4 rounded-lg">
              <p className="text-sm text-muted-foreground mb-2">Logged in as:</p>
              <p className="font-mono text-sm">{user.email}</p>
            </div>

            {currentRole && (
              <div className="bg-muted/50 p-4 rounded-lg">
                <p className="text-sm text-muted-foreground mb-2">Current Role:</p>
                <p className="font-mono text-sm font-bold">{currentRole}</p>
              </div>
            )}

            {status && (
              <div className={`p-4 rounded-lg ${
                status.includes('✅') ? 'bg-green-50 text-green-700' : 
                status.includes('❌') ? 'bg-red-50 text-red-700' : 
                'bg-blue-50 text-blue-700'
              }`}>
                {status}
              </div>
            )}
          </div>

          <div className="space-y-3">
            <Button
              onClick={checkCurrentRole}
              disabled={isChecking}
              variant="outline"
              className="w-full"
            >
              {isChecking ? 'Checking...' : '1. Check Current Role'}
            </Button>

            <Button
              onClick={fixRole}
              disabled={!currentRole || currentRole === 'ca'}
              className="w-full bg-primary hover:bg-primary/90"
            >
              2. Update Role to 'ca'
            </Button>

            <Button
              onClick={() => window.location.href = '/dashboard'}
              variant="outline"
              className="w-full"
            >
              3. Go to Dashboard
            </Button>
          </div>

          <div className="border-t pt-4 mt-6">
            <p className="text-sm text-muted-foreground">
              <strong>Note:</strong> After updating, you need to refresh the dashboard page to see the CA Dashboard.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
