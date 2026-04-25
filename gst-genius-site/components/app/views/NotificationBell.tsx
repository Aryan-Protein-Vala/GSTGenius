'use client';

import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { collection, getDocs, addDoc, updateDoc, doc, query, where, orderBy, deleteDoc } from 'firebase/firestore';
import { db } from '@/lib/firebaseConfig';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';

interface NotificationBellProps {
  user: any;
  userRole: string;
}

const NotificationBell = ({ user, userRole }: NotificationBellProps) => {
  const [notifications, setNotifications] = useState<any[]>([]);
  const [showPanel, setShowPanel] = useState(false);
  const [showReply, setShowReply] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    if (user) {
      loadNotifications();
    }
  }, [user]);

  const loadNotifications = async () => {
    if (!user) return;
    try {
      // Load notifications where user is the recipient
      const notifQuery = query(
        collection(db, 'notifications'),
        where('recipientId', '==', user.uid),
        orderBy('createdAt', 'desc')
      );
      const notifSnap = await getDocs(notifQuery);
      const notifList = notifSnap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setNotifications(notifList);
      
      // Count unread
      const unread = notifList.filter((n: any) => !n.read).length;
      setUnreadCount(unread);
    } catch (error) {
      console.error('Error loading notifications:', error);
    }
  };

  const markAsRead = async (notificationId: string) => {
    try {
      await updateDoc(doc(db, 'notifications', notificationId), {
        read: true,
        readAt: new Date().toISOString(),
      });
      loadNotifications();
    } catch (error) {
      console.error('Error marking as read:', error);
    }
  };

  const markAllAsRead = async () => {
    try {
      const unreadNotifs = notifications.filter(n => !n.read);
      await Promise.all(
        unreadNotifs.map(n => 
          updateDoc(doc(db, 'notifications', n.id), {
            read: true,
            readAt: new Date().toISOString(),
          })
        )
      );
      loadNotifications();
    } catch (error) {
      console.error('Error marking all as read:', error);
    }
  };

  const deleteNotification = async (notificationId: string) => {
    try {
      await deleteDoc(doc(db, 'notifications', notificationId));
      loadNotifications();
    } catch (error) {
      console.error('Error deleting notification:', error);
    }
  };

  const sendReply = async (notificationId: string, originalSenderId: string) => {
    if (!replyText.trim()) return;
    try {
      // Create a new notification as reply
      await addDoc(collection(db, 'notifications'), {
        type: 'message',
        title: 'Reply from ' + (userRole === 'ca' ? 'Your CA' : 'Client'),
        message: replyText,
        recipientId: originalSenderId,
        senderId: user.uid,
        senderRole: userRole,
        read: false,
        createdAt: new Date().toISOString(),
      });

      // Mark original as replied
      await updateDoc(doc(db, 'notifications', notificationId), {
        replied: true,
      });

      setReplyText('');
      setShowReply(null);
      loadNotifications();
      alert('Reply sent successfully!');
    } catch (error) {
      console.error('Error sending reply:', error);
      alert('Failed to send reply');
    }
  };

  const clearAll = async () => {
    if (!window.confirm('Delete all notifications?')) return;
    try {
      await Promise.all(
        notifications.map(n => deleteDoc(doc(db, 'notifications', n.id)))
      );
      loadNotifications();
    } catch (error) {
      console.error('Error clearing notifications:', error);
    }
  };

  const [buttonRect, setButtonRect] = useState<DOMRect | null>(null);
  const buttonRef = React.useRef<HTMLButtonElement>(null);

  const handleToggle = () => {
    if (buttonRef.current) {
      setButtonRect(buttonRef.current.getBoundingClientRect());
    }
    setShowPanel(!showPanel);
  };

  return (
    <>
      {/* Bell Icon */}
      <button
        ref={buttonRef}
        onClick={handleToggle}
        className="relative p-2 rounded-full hover:bg-gray-100 transition-colors"
        title="Notifications"
      >
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6">
          <path strokeLinecap="round" strokeLinejoin="round" d="M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75v-.7V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0" />
        </svg>
        
        {/* Badge */}
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs font-bold rounded-full h-5 w-5 flex items-center justify-center">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {/* Notification Panel - Rendered via Portal */}
      {showPanel && buttonRect && typeof window !== 'undefined' && createPortal(
        <div 
          className="fixed w-96 max-h-[500px] bg-white border border-gray-200 rounded-lg shadow-xl z-[9999] overflow-hidden"
          style={{
            top: `${buttonRect.bottom + 8}px`,
            right: `${window.innerWidth - buttonRect.right}px`,
          }}
        >
          {/* Header */}
          <div className="bg-purple-50 border-b border-purple-100 p-4">
            <div className="flex justify-between items-center">
              <h3 className="font-semibold text-gray-900">Notifications</h3>
              <div className="flex gap-2">
                {unreadCount > 0 && (
                  <button
                    onClick={markAllAsRead}
                    className="text-xs text-purple-600 hover:text-purple-700 font-medium"
                  >
                    Mark all read
                  </button>
                )}
                {notifications.length > 0 && (
                  <button
                    onClick={clearAll}
                    className="text-xs text-red-600 hover:text-red-700 font-medium"
                  >
                    Clear all
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Notifications List */}
          <div className="overflow-y-auto max-h-[400px]">
            {notifications.length === 0 ? (
              <div className="p-8 text-center text-gray-500">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-12 h-12 mx-auto mb-2 text-gray-300">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9.143 17.082a24.248 24.248 0 003.844.148m-3.844-.148a23.856 23.856 0 01-5.455-1.31 8.964 8.964 0 002.3-5.542m3.155 6.852a3 3 0 005.667 1.97m1.965-2.277L21 21m-4.225-4.225a23.81 23.81 0 003.536-1.003A8.967 8.967 0 0118 9.75V9A6 6 0 006.53 6.53m10.245 10.245L6.53 6.53M3 3l3.53 3.53" />
                </svg>
                <p className="text-sm">No notifications</p>
              </div>
            ) : (
              <div className="divide-y divide-gray-100">
                {notifications.map(notif => (
                  <div
                    key={notif.id}
                    className={`p-4 hover:bg-gray-50 transition-colors ${!notif.read ? 'bg-blue-50' : ''}`}
                  >
                    <div className="flex justify-between items-start mb-2">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <span className={`px-2 py-0.5 rounded text-xs font-medium ${
                            notif.type === 'document_request' ? 'bg-amber-100 text-amber-700' :
                            notif.type === 'message' ? 'bg-blue-100 text-blue-700' :
                            'bg-gray-100 text-gray-700'
                          }`}>
                            {notif.type === 'document_request' ? '📄 Document Request' :
                             notif.type === 'message' ? '💬 Message' : '🔔 Notification'}
                          </span>
                          {!notif.read && (
                            <span className="w-2 h-2 bg-blue-500 rounded-full"></span>
                          )}
                        </div>
                        <h4 className="font-semibold text-sm text-gray-900">{notif.title}</h4>
                        <p className="text-sm text-gray-600 mt-1">{notif.message}</p>
                        
                        {notif.documentType && (
                          <p className="text-xs text-gray-500 mt-1">
                            <strong>Document:</strong> {notif.documentType}
                          </p>
                        )}
                        
                        <p className="text-xs text-gray-400 mt-2">
                          {new Date(notif.createdAt).toLocaleString('en-IN', {
                            dateStyle: 'medium',
                            timeStyle: 'short',
                            timeZone: 'Asia/Kolkata'
                          })}
                        </p>
                      </div>
                      
                      <button
                        onClick={() => deleteNotification(notif.id)}
                        className="text-gray-400 hover:text-red-500 ml-2"
                        title="Delete"
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4 h-4">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </button>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex gap-2 mt-3">
                      {!notif.read && (
                        <button
                          onClick={() => markAsRead(notif.id)}
                          className="text-xs text-purple-600 hover:text-purple-700 font-medium"
                        >
                          Mark as read
                        </button>
                      )}
                      
                      {!notif.replied && notif.senderId && (
                        <button
                          onClick={() => setShowReply(showReply === notif.id ? null : notif.id)}
                          className="text-xs text-blue-600 hover:text-blue-700 font-medium"
                        >
                          {showReply === notif.id ? 'Cancel' : 'Reply'}
                        </button>
                      )}
                    </div>

                    {/* Reply Box */}
                    {showReply === notif.id && (
                      <div className="mt-3 pt-3 border-t border-gray-200">
                        <textarea
                          value={replyText}
                          onChange={(e) => setReplyText(e.target.value)}
                          placeholder="Type your reply..."
                          className="w-full p-2 border border-gray-300 rounded text-sm resize-none"
                          rows={3}
                        />
                        <div className="flex justify-end gap-2 mt-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setShowReply(null);
                              setReplyText('');
                            }}
                          >
                            Cancel
                          </Button>
                          <Button
                            size="sm"
                            onClick={() => sendReply(notif.id, notif.senderId)}
                            disabled={!replyText.trim()}
                          >
                            Send Reply
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>,
        document.body
      )}

      {/* Backdrop */}
      {showPanel && createPortal(
        <div
          className="fixed inset-0 z-[9998]"
          onClick={() => setShowPanel(false)}
        ></div>,
        document.body
      )}
    </>
  );
};

export default NotificationBell;
