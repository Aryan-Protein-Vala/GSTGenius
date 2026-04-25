// src/firebaseConfig.js
import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth";
import { getFunctions } from "firebase/functions";

// Your web app's Firebase configuration
// TODO: Replace this with your actual Firebase config from the Firebase Console
// Go to: https://console.firebase.google.com/
// 1. Create a new project called "GSTGenius"
// 2. Click the Web icon (</>) to add a web app
// 3. Copy the firebaseConfig object and paste it below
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
export const functions = getFunctions(app);
export default app;
