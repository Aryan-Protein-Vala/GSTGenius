// components/auth-modal.tsx
'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { 
  createUserWithEmailAndPassword, 
  signInWithEmailAndPassword 
} from "firebase/auth";
import { doc, setDoc } from "firebase/firestore"; 
import { auth, db } from '@/lib/firebaseConfig';

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { 
  DialogHeader, 
  DialogTitle, 
  DialogDescription 
} from "@/components/ui/dialog";

export const AuthModal = ({ isSigningUp = false }) => {
  const router = useRouter();
  const [isLogin, setIsLogin] = useState(!isSigningUp);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [wantsToBeCA, setWantsToBeCA] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    try {
      if (isLogin) {
        await signInWithEmailAndPassword(auth, email, password);
      } else {
        // --- Sign Up Logic (from our extension) ---
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        const user = userCredential.user;
        const userRef = doc(db, 'users', user.uid);

        // *** 100% FREE CA PROMOTION - AUTO UPGRADE ***
        // If user wants to be CA, directly set them up with CA plan (NO PAYMENT REQUIRED)
        const userData: any = {
          email: user.email,
          role: wantsToBeCA ? 'ca' : 'client',  // Auto-set CA role
          plan: wantsToBeCA ? 'ca-starter' : 'free',  // Auto-set CA plan
          billerName: 'Your Company Name',
          billerGstin: 'Your GSTIN',
          billerAddress: 'Your Address',
        };
        
        // If CA, add client limit and invite code
        if (wantsToBeCA) {
          userData.clientLimit = 10;  // CA Starter default
          userData.inviteCode = Math.random().toString(36).substring(2, 8).toUpperCase();
        }
        
        await setDoc(userRef, userData);
      }
      
      // Redirect to dashboard after successful login/signup
      router.push('/dashboard');
    } catch (err: any) {
      setError(err.message.replace('Firebase: ', ''));
    }
  };

  return (
    <>
      <DialogHeader>
        <DialogTitle>{isLogin ? 'Log In' : 'Create an Account'}</DialogTitle>
        <DialogDescription>
          {isLogin ? 'Welcome back.' : 'Get started with GSTGenius for free.'}
        </DialogDescription>
      </DialogHeader>
      <form onSubmit={handleSubmit} className="space-y-4 py-4">
        <Input
          type="email"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <Input
          type="password"
          placeholder="Password (6+ characters)"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
        
        {!isLogin && (
          <div className="flex items-start space-x-3 p-4 bg-gradient-to-br from-green-50 to-emerald-100 rounded-lg border-2 border-green-400 shadow-sm hover:shadow-md transition-shadow">
            <Checkbox 
              id="wantsCA" 
              checked={wantsToBeCA} 
              onCheckedChange={(c: boolean) => setWantsToBeCA(c === true)} 
              className="mt-1 w-5 h-5 border-2 border-green-600 data-[state=checked]:bg-green-600 data-[state=checked]:border-green-600"
            />
            <Label htmlFor="wantsCA" className="cursor-pointer flex-1">
              <span className="font-bold text-green-800 text-base">🎉 I want to sign up as a Chartered Accountant (CA)</span>
              <p className="text-sm text-green-700 mt-1.5 font-medium">100% FREE - No payment required! Get instant access to CA Dashboard</p>
            </Label>
          </div>
        )}
        
        {error && <p className="text-sm text-red-500">{error}</p>}

        <Button variant="default" type="submit" className="w-full">
          {isLogin ? 'Log In' : 'Create Account'}
        </Button>
      </form>
      <Button 
        variant="outline" 
        onClick={() => setIsLogin(!isLogin)}
        className="w-full"
      >
        {isLogin ? 'Need an account? Sign Up' : 'Have an account? Log In'}
      </Button>
    </>
  );
};
