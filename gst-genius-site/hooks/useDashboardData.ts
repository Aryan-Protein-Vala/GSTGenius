import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/components/auth-provider';
import { db } from '@/lib/firebaseConfig';
import { doc, onSnapshot, collection, query, orderBy, where, getDocs, limit as firestoreLimit } from 'firebase/firestore';

export function useDashboardData() {
    const { user, loading } = useAuth();
    const router = useRouter();

    const [currentView, setCurrentView] = useState('dashboard');
    const [invoices, setInvoices] = useState<any[]>([]);
    const [settings, setSettings] = useState({
        billerName: 'Your Company',
        billerGstin: 'Your GSTIN',
        billerAddress: 'Your Address',
        billerPhone: '',
        billerState: '',
        bankAccountName: '',
        bankAccountNumber: '',
        bankIFSC: '',
        companyLogo: '',
        digitalSignature: '',
    });
    const [userRole, setUserRole] = useState('client');
    const [userPlan, setUserPlan] = useState('free');
    const [userData, setUserData] = useState<any>(null);
    const [isCAMode, setIsCAMode] = useState(true);
    const [notifications, setNotifications] = useState<any[]>([]);
    const [clearedNotificationIds, setClearedNotificationIds] = useState<Set<string>>(new Set());
    const [selectedWorkspaceId, setSelectedWorkspaceId] = useState<string | null>(null);
    const [selectedClientId, setSelectedClientId] = useState<string | null>(null);

    // Redirect if not logged in
    useEffect(() => {
        if (!loading && !user) {
            router.push('/');
        }
    }, [user, loading, router]);

    // Load User Data
    useEffect(() => {
        if (!user) return;

        const userRef = doc(db, 'users', user.uid);
        const unsubUser = onSnapshot(userRef, (docSnap) => {
            if (docSnap.exists()) {
                const data = docSnap.data();
                setSettings({
                    billerName: data.billerName || 'Your Company',
                    billerGstin: data.billerGstin || 'Your GSTIN',
                    billerAddress: data.billerAddress || 'Your Address',
                    billerPhone: data.billerPhone || '',
                    billerState: data.billerState || '',
                    bankAccountName: data.bankAccountName || '',
                    bankAccountNumber: data.bankAccountNumber || '',
                    bankIFSC: data.bankIFSC || '',
                    companyLogo: data.companyLogo || '',
                    digitalSignature: data.digitalSignature || '',
                });
                setUserRole(data.role || 'user');
                setUserPlan(data.plan || 'free');
                setUserData(data);
            }
        });

        return () => unsubUser();
    }, [user]);

    // Load Invoices (Personal or Selected Client)
    useEffect(() => {
        if (!user) return;

        // Determine which user's invoices to fetch
        // If CA has selected a client, fetch that client's invoices
        // Otherwise, fetch the logged-in user's invoices
        const targetUserId = (userRole === 'ca' && selectedClientId) ? selectedClientId : user.uid;

        const invoicesCol = collection(db, 'users', targetUserId, 'invoices');
        const q = query(invoicesCol, orderBy('invoiceDate', 'desc'));

        const unsubInvoices = onSnapshot(q, (querySnapshot) => {
            const invoicesList = querySnapshot.docs.map(d => ({
                id: d.id,
                ...d.data(),
            }));
            setInvoices(invoicesList);
        });

        return () => unsubInvoices();
    }, [user, userRole, selectedClientId]);

    // Load Notifications (for CAs)
    useEffect(() => {
        if (!user || userRole !== 'ca' || !userData?.inviteCode) return;

        const fetchClientNotifications = async () => {
            try {
                const usersQuery = query(collection(db, 'users'), where('connectedCA', '==', user.uid));
                const usersSnapshot = await getDocs(usersQuery);
                const clientIds = usersSnapshot.docs.map(doc => doc.id);

                if (clientIds.length === 0) return;

                const unsubscribers: (() => void)[] = [];

                clientIds.forEach(clientId => {
                    const clientInvoicesQuery = query(
                        collection(db, 'users', clientId, 'invoices'),
                        orderBy('invoiceDate', 'desc'),
                        firestoreLimit(5)
                    );

                    const unsubscribe = onSnapshot(clientInvoicesQuery, (snapshot) => {
                        snapshot.docChanges().forEach((change) => {
                            if (change.type === 'added') {
                                const invoiceData = change.doc.data();
                                const clientData = usersSnapshot.docs.find(d => d.id === clientId)?.data();

                                const notification = {
                                    id: change.doc.id,
                                    clientName: clientData?.billerName || clientData?.email || 'Unknown Client',
                                    clientId: clientId,
                                    invoiceNumber: invoiceData.invoiceNumber,
                                    timestamp: invoiceData.createdAt || new Date().toISOString(),
                                    message: `${clientData?.billerName || 'A client'} created invoice #${invoiceData.invoiceNumber}`
                                };

                                setNotifications(prev => {
                                    const exists = prev.some(n => n.id === notification.id);
                                    if (!exists && !clearedNotificationIds.has(notification.id)) {
                                        return [notification, ...prev].slice(0, 10);
                                    }
                                    return prev;
                                });
                            }
                        });
                    });

                    unsubscribers.push(unsubscribe);
                });

                return () => unsubscribers.forEach(unsub => unsub());
            } catch (error) {
                console.error('Error fetching client notifications:', error);
            }
        };

        fetchClientNotifications();
    }, [user, userRole, userData, clearedNotificationIds]);

    return {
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
    };
}
