/* eslint-disable no-undef */
const functions = require('firebase-functions');
const admin = require('firebase-admin');
const nodemailer = require('nodemailer');

admin.initializeApp();
const db = admin.firestore();

// Configure the email transport using environment variables
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: parseInt(process.env.SMTP_PORT || '587', 10),
  secure: process.env.SMTP_SECURE === 'true',
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASSWORD,
  },
});

exports.sendInvoiceShareEmail = functions.firestore
  .document('sharedInvoices/{shareId}')
  .onCreate(async (snap, context) => {
    const data = snap.data();

    const {
      recipientEmail,
      ownerEmail,
      message = '',
      invoiceData,
      settingsData,
      expiresAt,
    } = data;

    if (!recipientEmail || !invoiceData) {
      functions.logger.warn('Missing recipientEmail or invoice data, skipping email');
      return null;
    }

    const shareId = context.params.shareId;
    const shareLink = `${process.env.SHARE_BASE_URL || 'https://gstgenius.app/share'}/${shareId}`;

    const total = invoiceData.items.reduce((acc, item) => acc + (item.qty * item.rate), 0);

    const mailOptions = {
      from: process.env.EMAIL_FROM || 'GSTGenius <no-reply@gstgenius.app>',
      to: recipientEmail,
      subject: `Invoice from ${settingsData?.billerName || 'GSTGenius User'}`,
      html: `
        <h2>You have received an invoice</h2>
        <p><strong>From:</strong> ${settingsData?.billerName || ownerEmail}</p>
        <p><strong>Invoice Number:</strong> ${invoiceData.invoiceNumber}</p>
        <p><strong>Customer:</strong> ${invoiceData.customerName}</p>
        <p><strong>Total Amount:</strong> ₹${total.toFixed(2)}</p>
        <p><strong>Expires:</strong> ${expiresAt ? new Date(expiresAt).toLocaleString() : 'No expiry'} </p>
        ${message ? `<p><strong>Message:</strong> ${message}</p>` : ''}
        <p>You can view the full invoice securely using the link below:</p>
        <p><a href="${shareLink}">View Invoice</a></p>
        <p>If you weren’t expecting this email, you can ignore it.</p>
      `,
    };

    try {
      await transporter.sendMail(mailOptions);
      functions.logger.info(`Invoice share email sent to ${recipientEmail}`);
      await snap.ref.update({
        emailSent: true,
        emailSentAt: admin.firestore.FieldValue.serverTimestamp(),
      });
    } catch (error) {
      functions.logger.error('Error sending invoice email', error);
      await snap.ref.update({
        emailSent: false,
        emailError: error.message,
      });
    }

    return null;
  });

exports.sendInvoiceShareEmailManual = functions.https.onCall(async (data, context) => {
  if (!context.auth) {
    throw new functions.https.HttpsError('unauthenticated', 'Authentication required.');
  }

  const shareId = data.shareId;
  if (!shareId) {
    throw new functions.https.HttpsError('invalid-argument', 'shareId is required');
  }

  const snap = await db.collection('sharedInvoices').doc(shareId).get();
  if (!snap.exists) {
    throw new functions.https.HttpsError('not-found', 'Share entry not found');
  }

  const shareData = snap.data();
  if (shareData.ownerId !== context.auth.uid) {
    throw new functions.https.HttpsError('permission-denied', 'You do not own this shared invoice.');
  }

  await exports.sendInvoiceShareEmail.run(snap, { params: { shareId } });
  return { success: true };
});
