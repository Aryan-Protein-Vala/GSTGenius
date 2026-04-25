// lib/firebaseConfig.js
import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth";
import { getFunctions, httpsCallable } from "firebase/functions";

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyD6Mc44UmSMc4sENn7NsFyr_0Ntx4b5xGg",
  authDomain: "gstgenius-6f0d0.firebaseapp.com",
  projectId: "gstgenius-6f0d0",
  storageBucket: "gstgenius-6f0d0.firebasestorage.app",
  messagingSenderId: "768885249323",
  appId: "1:768885249323:web:c4fdd7b7fb4a91b1b7e16e",
  measurementId: "G-ER7P2Q5ETY"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Export the services we need
export const db = getFirestore(app);
export const auth = getAuth(app);

// Use the same region you deployed to
const functions = getFunctions(app, 'asia-south1');

// Helper to hit HTTPS endpoint with ID token
export const createOrder = async (payload) => {
  const currentUser = auth.currentUser;

  if (!currentUser) {
    throw new Error('User must be logged in to create an order.');
  }

  const idToken = await currentUser.getIdToken();

  const response = await fetch('https://asia-south1-gstgenius-6f0d0.cloudfunctions.net/createOrderHttp', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${idToken}`,
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    let errorMessage = 'Failed to create payment order.';
    try {
      const errorBody = await response.json();
      errorMessage = errorBody.message || errorMessage;
    } catch (parseError) {
      console.warn('Failed to parse error response from createOrder:', parseError);
    }
    throw new Error(errorMessage);
  }

  return response.json();
};

// Export callable references to remaining Cloud Functions
export const verifyPayment = httpsCallable(functions, 'verifyPayment');
export const fixCAAccount = httpsCallable(functions, 'fixCAAccount');

export default app;
