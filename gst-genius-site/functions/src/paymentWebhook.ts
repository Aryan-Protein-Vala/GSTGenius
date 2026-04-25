// Payment Webhook Handler - Razorpay Payment Link Webhooks

import { onRequest } from 'firebase-functions/v2/https';
import * as admin from 'firebase-admin';
import * as crypto from 'crypto';

const RAZORPAY_WEBHOOK_SECRET = process.env.RAZORPAY_WEBHOOK_SECRET || '';

// Webhook handler for payment link events
export const handlePaymentWebhook = onRequest({
  region: 'asia-south1',
}, async (req, res) => {
  console.log('🔔 Payment webhook received');

  try {
    // Verify webhook signature
    const signature = req.headers['x-razorpay-signature'] as string;
    const body = JSON.stringify(req.body);

    const expectedSignature = crypto
      .createHmac('sha256', RAZORPAY_WEBHOOK_SECRET)
      .update(body)
      .digest('hex');

    if (signature !== expectedSignature) {
      console.error('❌ Invalid webhook signature');
      res.status(400).json({ error: 'Invalid signature' });
      return;
    }

    const event = req.body.event;
    const payload = req.body.payload;

    console.log(`📦 Event: ${event}`);

    // Handle different payment link events
    switch (event) {
      case 'payment_link.paid':
        await handlePaymentLinkPaid(payload.payment_link.entity);
        break;

      case 'payment_link.partially_paid':
        await handlePaymentLinkPartiallyPaid(payload.payment_link.entity);
        break;

      case 'payment_link.expired':
        await handlePaymentLinkExpired(payload.payment_link.entity);
        break;

      case 'payment_link.cancelled':
        await handlePaymentLinkCancelled(payload.payment_link.entity);
        break;

      default:
        console.log(`ℹ️ Unhandled event: ${event}`);
    }

    res.status(200).json({ success: true });

  } catch (error) {
    console.error('❌ Error processing webhook:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Handle fully paid payment link
async function handlePaymentLinkPaid(paymentLink: any) {
  console.log('💰 Payment link fully paid:', paymentLink.id);

  const { invoiceId, userId } = paymentLink.notes;

  if (!invoiceId || !userId) {
    console.error('Missing invoice or user ID in notes');
    return;
  }

  const db = admin.firestore();

  // Update invoice status
  await db
    .collection('users')
    .doc(userId)
    .collection('invoices')
    .doc(invoiceId)
    .update({
      paymentStatus: 'paid',
      paymentLinkId: paymentLink.id,
      paymentLinkStatus: 'paid',
      paidAt: admin.firestore.FieldValue.serverTimestamp(),
      paymentDetails: {
        paymentId: paymentLink.id,
        amount: paymentLink.amount / 100, // Convert from paise
        paidAt: new Date(paymentLink.paid_at * 1000),
        method: 'payment_link',
      },
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    });

  console.log(`✅ Invoice ${invoiceId} marked as paid`);

  // TODO: Send payment confirmation email/WhatsApp
  // TODO: Trigger any post-payment workflows
}

// Handle partially paid payment link
async function handlePaymentLinkPartiallyPaid(paymentLink: any) {
  console.log('💵 Payment link partially paid:', paymentLink.id);

  const { invoiceId, userId } = paymentLink.notes;

  if (!invoiceId || !userId) {
    console.error('Missing invoice or user ID in notes');
    return;
  }

  const db = admin.firestore();

  // Update invoice status
  await db
    .collection('users')
    .doc(userId)
    .collection('invoices')
    .doc(invoiceId)
    .update({
      paymentStatus: 'partial',
      paymentLinkId: paymentLink.id,
      paymentLinkStatus: 'partially_paid',
      partialPaymentAmount: paymentLink.amount_paid / 100,
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    });

  console.log(`✅ Invoice ${invoiceId} marked as partially paid`);
}

// Handle expired payment link
async function handlePaymentLinkExpired(paymentLink: any) {
  console.log('⏰ Payment link expired:', paymentLink.id);

  const { invoiceId, userId } = paymentLink.notes;

  if (!invoiceId || !userId) {
    console.error('Missing invoice or user ID in notes');
    return;
  }

  const db = admin.firestore();

  // Update invoice
  await db
    .collection('users')
    .doc(userId)
    .collection('invoices')
    .doc(invoiceId)
    .update({
      paymentLinkStatus: 'expired',
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    });

  console.log(`✅ Invoice ${invoiceId} payment link marked as expired`);
}

// Handle cancelled payment link
async function handlePaymentLinkCancelled(paymentLink: any) {
  console.log('❌ Payment link cancelled:', paymentLink.id);

  const { invoiceId, userId } = paymentLink.notes;

  if (!invoiceId || !userId) {
    console.error('Missing invoice or user ID in notes');
    return;
  }

  const db = admin.firestore();

  // Update invoice
  await db
    .collection('users')
    .doc(userId)
    .collection('invoices')
    .doc(invoiceId)
    .update({
      paymentLinkStatus: 'cancelled',
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    });

  console.log(`✅ Invoice ${invoiceId} payment link marked as cancelled`);
}
