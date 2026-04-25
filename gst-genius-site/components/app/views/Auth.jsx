// src/views/Auth.jsx
import React, { useState } from 'react';
import { 
  createUserWithEmailAndPassword, 
  signInWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail
} from "firebase/auth";
import { auth, db } from '../firebaseConfig';
import { doc, setDoc } from 'firebase/firestore';
import { Input } from '../components/ui/Input';
import { Button } from '../components/ui/Button';
import AnimatedPage from '../components/AnimatedPage';

const Auth = ({ onLogin }) => {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [isCA, setIsCA] = useState(false);
  const [showForgotPassword, setShowForgotPassword] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    try {
      let userCredential;
      if (isLogin) {
        userCredential = await signInWithEmailAndPassword(auth, email, password);
        
        // Check if email is verified
        if (!userCredential.user.emailVerified) {
          setError('Please verify your email before logging in. Check your inbox.');
          await auth.signOut();
          return;
        }
      } else {
        // Sign up and create user document
        userCredential = await createUserWithEmailAndPassword(auth, email, password);
        const user = userCredential.user;

        // Send verification email
        await sendEmailVerification(user);

        // Create a user document in Firestore
        const userRef = doc(db, 'users', user.uid);

        let userData = {};
        if (isCA) {
          // Create a CA account
          userData = {
            email: user.email,
            role: 'ca',
            inviteCode: Math.random().toString(36).substring(2, 8).toUpperCase(),
            createdAt: new Date().toISOString(),
            emailVerified: false,
            plan: 'free' // Default plan for new users
          };
        } else {
          // Create a Client account
          userData = {
            email: user.email,
            role: 'client',
            billerName: 'Your Company Name',
            billerGstin: 'Your GSTIN',
            billerAddress: 'Your Address',
            createdAt: new Date().toISOString(),
            emailVerified: false,
            plan: 'free' // Default plan for new users
          };
        }

        await setDoc(userRef, userData);
        
        // Sign out user until they verify email
        await auth.signOut();
        setSuccess('Account created! Please check your email to verify your account.');
        setIsLogin(true);
        return;
      }
      onLogin(userCredential.user);
    } catch (err) {
      setError(err.message.replace('Firebase: ', ''));
    }
  };

  const handleForgotPassword = async () => {
    if (!email.trim()) {
      setError('Please enter your email address');
      return;
    }

    try {
      await sendPasswordResetEmail(auth, email);
      setSuccess('Password reset email sent! Check your inbox.');
      setShowForgotPassword(false);
    } catch (err) {
      setError(err.message.replace('Firebase: ', ''));
    }
  };

  return (
    <AnimatedPage>
      <div className="p-6 overflow-x-hidden max-w-full">
      <div className="flex flex-col items-center mb-6">
        <img 
          src="/gst-genius-logo.png" 
          alt="GST Genius" 
          className="h-12 w-auto mb-4"
        />
        <h1 className="text-3xl font-bold text-gray-900 text-center">
          {isLogin ? 'Welcome Back' : 'Create Account'}
        </h1>
      </div>
      
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          type="email"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <Input
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
        
        {!isLogin && (
          <div className="flex items-center">
            <input
              id="isCA"
              type="checkbox"
              checked={isCA}
              onChange={(e) => setIsCA(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-slate-900 focus:ring-slate-400"
            />
            <label htmlFor="isCA" className="ml-2 block text-sm text-slate-700">
              Sign up as an Accountant (CA)
            </label>
          </div>
        )}
        
        {error && <p className="text-sm text-red-500">{error}</p>}
        {success && <p className="text-sm text-green-600">{success}</p>}
        
        <Button type="submit" className="w-full">
          {isLogin ? 'Login' : 'Sign Up'}
        </Button>
      </form>
      
      {isLogin && !showForgotPassword && (
        <Button 
          variant="ghost" 
          onClick={() => setShowForgotPassword(true)}
          className="w-full mt-2 text-sm"
        >
          Forgot Password?
        </Button>
      )}
      
      {showForgotPassword && (
        <div className="mt-4 p-4 bg-slate-50 rounded-lg">
          <h3 className="font-semibold text-slate-900 mb-2">Reset Password</h3>
          <p className="text-sm text-slate-600 mb-3">Enter your email to receive a password reset link</p>
          <Button 
            onClick={handleForgotPassword}
            className="w-full mb-2"
          >
            Send Reset Email
          </Button>
          <Button 
            variant="ghost" 
            onClick={() => {
              setShowForgotPassword(false);
              setError('');
              setSuccess('');
            }}
            className="w-full text-sm"
          >
            Cancel
          </Button>
        </div>
      )}
      
      {!showForgotPassword && (
        <Button 
          variant="outline" 
          onClick={() => {
            setIsLogin(!isLogin);
            setError('');
            setSuccess('');
          }}
          className="w-full mt-4"
        >
          {isLogin ? 'Need an account? Sign Up' : 'Have an account? Login'}
        </Button>
      )}
      </div>
    </AnimatedPage>
  );
};

export default Auth;
