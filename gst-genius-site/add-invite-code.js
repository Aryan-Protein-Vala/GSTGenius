// Quick script to add invite code to your account
// Run with: node add-invite-code.js YOUR_EMAIL_HERE

const admin = require('firebase-admin');
const serviceAccount = require('./serviceAccountKey.json');

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount)
});

const db = admin.firestore();

async function addInviteCode(email) {
  try {
    // Get user by email
    const userRecord = await admin.auth().getUserByEmail(email);
    const uid = userRecord.uid;
    
    // Generate invite code
    const inviteCode = Math.random().toString(36).substring(2, 8).toUpperCase();
    
    // Update user document
    await db.collection('users').doc(uid).update({
      inviteCode: inviteCode,
      role: 'ca'
    });
    
    console.log('✅ Success!');
    console.log('User:', email);
    console.log('UID:', uid);
    console.log('Invite Code:', inviteCode);
    console.log('\nRefresh your dashboard to see the changes!');
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
}

const email = process.argv[2];
if (!email) {
  console.log('Usage: node add-invite-code.js YOUR_EMAIL');
  process.exit(1);
}

addInviteCode(email);
