// src/views/Profile.jsx
import React, { useState, useEffect } from 'react';
import { doc, getDoc, deleteDoc } from 'firebase/firestore';
import { updatePassword, reauthenticateWithCredential, EmailAuthProvider, deleteUser } from 'firebase/auth';
import { db, auth } from '../firebaseConfig';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '../components/ui/Card';
import AnimatedPage from '../components/AnimatedPage';

const Profile = ({ setView, user, onLogout }) => {
  const [userData, setUserData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showChangePassword, setShowChangePassword] = useState(false);
  const [showDeleteAccount, setShowDeleteAccount] = useState(false);
  
  // Password change states
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [passwordSuccess, setPasswordSuccess] = useState('');
  
  // Delete account states
  const [deleteConfirmPassword, setDeleteConfirmPassword] = useState('');
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [deleteError, setDeleteError] = useState('');

  useEffect(() => {
    const loadUserData = async () => {
      if (!user) return;
      
      try {
        const userRef = doc(db, 'users', user.uid);
        const userSnap = await getDoc(userRef);
        
        if (userSnap.exists()) {
          setUserData(userSnap.data());
        }
        setLoading(false);
      } catch (error) {
        console.error('❌ Error loading user data:', error);
        setLoading(false);
      }
    };

    loadUserData();
  }, [user]);

  const handleChangePassword = async () => {
    setPasswordError('');
    setPasswordSuccess('');

    if (newPassword.length < 6) {
      setPasswordError('Password must be at least 6 characters');
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError('Passwords do not match');
      return;
    }

    try {
      // Re-authenticate user before password change
      const credential = EmailAuthProvider.credential(
        user.email,
        currentPassword
      );
      await reauthenticateWithCredential(auth.currentUser, credential);
      
      // Change password
      await updatePassword(auth.currentUser, newPassword);
      
      setPasswordSuccess('Password changed successfully!');
      setShowChangePassword(false);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (error) {
      console.error('❌ Error changing password:', error);
      if (error.code === 'auth/wrong-password') {
        setPasswordError('Current password is incorrect');
      } else {
        setPasswordError(error.message.replace('Firebase: ', ''));
      }
    }
  };

  const handleDeleteAccount = async () => {
    setDeleteError('');

    if (deleteConfirmText !== 'DELETE') {
      setDeleteError('Please type DELETE to confirm');
      return;
    }

    try {
      // Re-authenticate user
      const credential = EmailAuthProvider.credential(
        user.email,
        deleteConfirmPassword
      );
      await reauthenticateWithCredential(auth.currentUser, credential);
      
      // Delete user data from Firestore
      const userRef = doc(db, 'users', user.uid);
      await deleteDoc(userRef);
      
      // Delete user account
      await deleteUser(auth.currentUser);
      
      alert('Account deleted successfully');
      onLogout();
    } catch (error) {
      console.error('❌ Error deleting account:', error);
      if (error.code === 'auth/wrong-password') {
        setDeleteError('Password is incorrect');
      } else {
        setDeleteError(error.message.replace('Firebase: ', ''));
      }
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
      <div className="p-6 overflow-x-hidden max-w-full">
        {/* Header */}
        <div className="flex items-center mb-6">
          <Button variant="outline" onClick={() => setView('dashboard')}>
            ← Back
          </Button>
          <h2 className="text-2xl font-bold ml-4 text-gray-900">Profile</h2>
        </div>

        {/* Profile Information */}
        <Card className="mb-4">
          <CardHeader>
            <CardTitle>Account Information</CardTitle>
            <CardDescription>Your account details and status</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div>
                <label className="text-sm font-medium text-slate-700">Email</label>
                <p className="text-slate-900">{user?.email}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-slate-700">Account Type</label>
                <p className="text-slate-900 capitalize">
                  {userData?.role === 'ca' ? 'Chartered Accountant' : 'Client'}
                  {userData?.role === 'ca' && (
                    <span className="ml-2 px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded">
                      Invite Code: {userData?.inviteCode}
                    </span>
                  )}
                </p>
              </div>
              <div>
                <label className="text-sm font-medium text-slate-700">Email Verification</label>
                <p className="text-slate-900">
                  {user?.emailVerified ? (
                    <span className="text-green-600">✓ Verified</span>
                  ) : (
                    <span className="text-yellow-600">⚠ Not Verified</span>
                  )}
                </p>
              </div>
              <div>
                <label className="text-sm font-medium text-slate-700">Account Created</label>
                <p className="text-slate-900">
                  {userData?.createdAt 
                    ? new Date(userData.createdAt).toLocaleDateString('en-IN', {
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric'
                      })
                    : 'N/A'}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Change Password */}
        <Card className="mb-4">
          <CardHeader>
            <CardTitle>Change Password</CardTitle>
            <CardDescription>Update your account password</CardDescription>
          </CardHeader>
          <CardContent>
            {!showChangePassword ? (
              <Button 
                onClick={() => setShowChangePassword(true)}
                variant="outline"
              >
                Change Password
              </Button>
            ) : (
              <div className="space-y-3">
                <Input
                  type="password"
                  placeholder="Current Password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                />
                <Input
                  type="password"
                  placeholder="New Password (min 6 characters)"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                />
                <Input
                  type="password"
                  placeholder="Confirm New Password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                />
                
                {passwordError && <p className="text-sm text-red-500">{passwordError}</p>}
                {passwordSuccess && <p className="text-sm text-green-600">{passwordSuccess}</p>}
                
                <div className="flex space-x-2">
                  <Button onClick={handleChangePassword}>
                    Update Password
                  </Button>
                  <Button 
                    variant="ghost" 
                    onClick={() => {
                      setShowChangePassword(false);
                      setCurrentPassword('');
                      setNewPassword('');
                      setConfirmPassword('');
                      setPasswordError('');
                      setPasswordSuccess('');
                    }}
                  >
                    Cancel
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Danger Zone */}
        <Card className="border-red-200">
          <CardHeader>
            <CardTitle className="text-red-600">Danger Zone</CardTitle>
            <CardDescription>Irreversible actions</CardDescription>
          </CardHeader>
          <CardContent>
            {!showDeleteAccount ? (
              <Button 
                variant="destructive"
                onClick={() => setShowDeleteAccount(true)}
              >
                Delete Account
              </Button>
            ) : (
              <div className="space-y-3">
                <div className="p-4 bg-red-50 rounded-lg">
                  <p className="text-sm text-red-800 font-semibold mb-2">
                    ⚠️ Warning: This action cannot be undone!
                  </p>
                  <p className="text-sm text-red-700">
                    All your data including invoices, settings, and connections will be permanently deleted.
                  </p>
                </div>
                
                <Input
                  type="password"
                  placeholder="Enter your password"
                  value={deleteConfirmPassword}
                  onChange={(e) => setDeleteConfirmPassword(e.target.value)}
                />
                
                <Input
                  type="text"
                  placeholder="Type DELETE to confirm"
                  value={deleteConfirmText}
                  onChange={(e) => setDeleteConfirmText(e.target.value)}
                />
                
                {deleteError && <p className="text-sm text-red-500">{deleteError}</p>}
                
                <div className="flex space-x-2">
                  <Button 
                    variant="destructive"
                    onClick={handleDeleteAccount}
                    disabled={deleteConfirmText !== 'DELETE'}
                  >
                    Permanently Delete Account
                  </Button>
                  <Button 
                    variant="ghost" 
                    onClick={() => {
                      setShowDeleteAccount(false);
                      setDeleteConfirmPassword('');
                      setDeleteConfirmText('');
                      setDeleteError('');
                    }}
                  >
                    Cancel
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AnimatedPage>
  );
};

export default Profile;
