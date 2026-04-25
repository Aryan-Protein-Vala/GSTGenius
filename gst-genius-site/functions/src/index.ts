import {onCall, HttpsError, onRequest} from "firebase-functions/v2/https";
import {setGlobalOptions} from "firebase-functions/v2";
import * as admin from "firebase-admin";
import {defineSecret} from "firebase-functions/params";
import Razorpay from "razorpay";
import * as crypto from "crypto";

admin.initializeApp();

// Set global options
setGlobalOptions({
  maxInstances: 10,
  region: "asia-south1",
});

// Define secrets for Razorpay
const razorpayKeyId = defineSecret("RAZORPAY_KEY_ID");
const razorpayKeySecret = defineSecret("RAZORPAY_KEY_SECRET");

/**
 * Creates a Razorpay order via HTTPS with explicit CORS handling.
 * Expects an authenticated Firebase ID token in the Authorization header.
 */
export const createOrderHttp = onRequest(
  {
    secrets: [razorpayKeyId, razorpayKeySecret],
    cors: ["https://gstgenius-6f0d0.web.app", "https://gstgenius-6f0d0.firebaseapp.com", "https://gstgenius.in", "https://www.gstgenius.in", "http://localhost:3000"],
  },
  async (req, res) => {
    if (req.method === "OPTIONS") {
      res.set("Access-Control-Allow-Origin", req.headers.origin ?? "*");
      res.set("Access-Control-Allow-Methods", "POST, OPTIONS");
      res.set("Access-Control-Allow-Headers", "Content-Type, Authorization");
      res.status(204).send("");
      return;
    }

    if (req.method !== "POST") {
      res.status(405).json({error: "method-not-allowed", message: "Only POST is supported."});
      return;
    }

    res.set("Access-Control-Allow-Origin", req.headers.origin ?? "*");
    res.set("Access-Control-Allow-Credentials", "true");

    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      res.status(401).json({error: "unauthenticated", message: "Missing Authorization header."});
      return;
    }

    const idToken = authHeader.split("Bearer ")[1];
    let decodedToken: admin.auth.DecodedIdToken;
    try {
      decodedToken = await admin.auth().verifyIdToken(idToken);
    } catch (error) {
      console.error("ID token verification failed", error);
      res.status(401).json({error: "unauthenticated", message: "Invalid or expired ID token."});
      return;
    }

    const {amount, currency = "INR", planName} = req.body ?? {};

    if (typeof amount !== "number" || amount <= 0 || !planName || typeof planName !== "string") {
      res.status(400).json({
        error: "invalid-argument",
        message: "Invalid input: Amount must be a positive number and Plan Name must be a string.",
      });
      return;
    }

    const amountInPaise = Math.round(amount * 100);

    const razorpay = new Razorpay({
      key_id: razorpayKeyId.value(),
      key_secret: razorpayKeySecret.value(),
    });

    const options = {
      amount: amountInPaise,
      currency: currency,
      receipt: `${decodedToken.uid}_${Date.now().toString().slice(-6)}`,
      notes: {
        firebaseUID: decodedToken.uid,
        plan: planName,
      },
    };

    try {
      const order = await razorpay.orders.create(options);
      console.log("Razorpay order created successfully", {orderId: order.id});
      res.status(200).json({data: order});
    } catch (error: any) {
      console.error("RAZORPAY ORDER CREATION FAILED", {
        razorpayError: error,
        errorMessage: error.message,
        errorDescription: error.description,
        errorCode: error.code,
        statusCode: error.statusCode,
        sentOptions: options,
      });
      res.status(500).json({
        error: "internal",
        message: "Could not create payment order. Check function logs.",
      });
    }
  },
);

/**
 * Verifies a Razorpay payment signature and updates user plan.
 * Called by the frontend after payment is completed.
 */
export const verifyPayment = onCall(
  {secrets: [razorpayKeySecret]},
  async (request) => {
    // Check if user is authenticated
    if (!request.auth) {
      throw new HttpsError(
        "unauthenticated",
        "You must be logged in to verify payment.",
      );
    }

    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      planName,
    } = request.data;

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      throw new HttpsError(
        "invalid-argument",
        "Order ID, Payment ID, and Signature are required.",
      );
    }

    // Verify signature
    const body = razorpay_order_id + "|" + razorpay_payment_id;
    const expectedSignature = crypto
      .createHmac("sha256", razorpayKeySecret.value())
      .update(body)
      .digest("hex");

    if (expectedSignature !== razorpay_signature) {
      console.error("Payment signature verification failed", {
        expected: expectedSignature,
        received: razorpay_signature,
      });
      throw new HttpsError(
        "permission-denied",
        "Payment verification failed. Invalid signature.",
      );
    }

    // Signature is valid - Update user's plan in Firestore
    const userId = request.auth.uid;
    const userRef = admin.firestore().collection("users").doc(userId);

    try {
      // Determine the plan based on planName (case-insensitive matching)
      let plan = "free";
      let role = "client"; // Default role
      let clientLimit = 0; // For CA plans
      
      const normalizedPlanName = planName.toLowerCase();
      
      // Check for new CA plans first
      if (normalizedPlanName.includes("ca starter")) {
        plan = "ca-starter";
        role = "ca";
        clientLimit = 10;
      } else if (normalizedPlanName.includes("ca growth")) {
        plan = "ca-growth";
        role = "ca";
        clientLimit = 25;
      } else if (normalizedPlanName.includes("ca pro")) {
        plan = "ca-pro";
        role = "ca";
        clientLimit = 50;
      } else if (normalizedPlanName.includes("ca enterprise")) {
        plan = "ca-enterprise";
        role = "ca";
        clientLimit = 100;
      } else if (normalizedPlanName.includes("starter")) {
        plan = "starter";
      } else if (normalizedPlanName.includes("business")) {
        plan = "business";
      } else if (normalizedPlanName.includes("pro")) {
        plan = "pro";
      } else if (normalizedPlanName.includes("accountant") || normalizedPlanName.includes("ca")) {
        // Legacy CA plan
        plan = "accountant";
        role = "ca";
        clientLimit = 999; // Unlimited for legacy
      }

      // Prepare update data
      const updateData: any = {
        plan: plan,
        paymentDetails: {
          orderId: razorpay_order_id,
          paymentId: razorpay_payment_id,
          planName: planName,
          upgradedAt: admin.firestore.FieldValue.serverTimestamp(),
        },
      };

      // If upgrading to CA, update role, generate invite code, and set client limit
      if (role === "ca") {
        updateData.role = "ca";
        updateData.clientLimit = clientLimit;
        
        // Generate invite code if doesn't exist
        const userDoc = await userRef.get();
        if (!userDoc.data()?.inviteCode) {
          updateData.inviteCode = Math.random().toString(36).substring(2, 8).toUpperCase();
        }
      }
      
      // Remove wantsToBeCA flag for any paid CA plan
      if (role === "ca") {
        updateData.wantsToBeCA = admin.firestore.FieldValue.delete();
      }

      await userRef.update(updateData);

      console.log("User plan updated successfully", {
        userId,
        plan,
        paymentId: razorpay_payment_id,
      });

      return {
        success: true,
        message: "Payment verified and plan upgraded successfully!",
        plan: plan,
      };
    } catch (error: any) {
      console.error("Error updating user plan", {
        userId,
        error: error.message,
      });
      throw new HttpsError(
        "internal",
        "Payment verified but failed to update plan. Contact support.",
      );
    }
  },
);

/**
 * Webhook endpoint for Razorpay payment events.
 * This is an additional safety layer - Razorpay will notify us of payment events.
 */
/**
 * Temporary function to manually fix CA accounts
 * Call this with your email to add invite code
 */
export const fixCAAccount = onCall(
  async (request) => {
    if (!request.auth) {
      throw new HttpsError(
        "unauthenticated",
        "You must be logged in.",
      );
    }

    const userId = request.auth.uid;
    const userRef = admin.firestore().collection("users").doc(userId);

    try {
      // Generate invite code
      const inviteCode = Math.random().toString(36).substring(2, 8).toUpperCase();

      // Update user
      await userRef.update({
        role: "ca",
        inviteCode: inviteCode,
      });

      console.log("Fixed CA account", {userId, inviteCode});

      return {
        success: true,
        inviteCode: inviteCode,
        message: "Account fixed! Your invite code is: " + inviteCode,
      };
    } catch (error: any) {
      console.error("Error fixing CA account", {userId, error: error.message});
      throw new HttpsError(
        "internal",
        "Failed to fix account: " + error.message,
      );
    }
  },
);

export const razorpayWebhook = onRequest(
  {secrets: [razorpayKeySecret]},
  async (req, res) => {
    // Verify webhook signature
    const webhookSignature = req.headers["x-razorpay-signature"] as string;
    const webhookSecret = razorpayKeySecret.value();

    if (!webhookSignature) {
      console.error("Webhook signature missing");
      res.status(400).send("Signature missing");
      return;
    }

    // Verify the webhook signature
    const body = JSON.stringify(req.body);
    const expectedSignature = crypto
      .createHmac("sha256", webhookSecret)
      .update(body)
      .digest("hex");

    if (expectedSignature !== webhookSignature) {
      console.error("Webhook signature verification failed");
      res.status(400).send("Invalid signature");
      return;
    }

    // Process the webhook event
    const event = req.body.event;
    const payload = req.body.payload;

    console.log("Razorpay webhook received", {event});

    try {
      if (event === "payment.captured") {
        // Payment was successful
        const paymentEntity = payload.payment.entity;
        const orderId = paymentEntity.order_id;
        const paymentId = paymentEntity.id;
        const amount = paymentEntity.amount; // Amount in paise
        const email = paymentEntity.email; // Get email from payment

        console.log("Processing webhook payment", {orderId, paymentId, amount, email});

        // Find user by email
        let userId: string | null = null;
        try {
          const userRecord = await admin.auth().getUserByEmail(email);
          userId = userRecord.uid;
        } catch (error) {
          console.error("User not found by email", {email, error});
          res.status(200).send("OK"); // Still return 200 to Razorpay
          return;
        }

        if (!userId) {
          console.error("No user ID found", {email});
          res.status(200).send("OK");
          return;
        }

        // Determine plan based on amount paid
        let plan = "free";
        let role = "client";
        let planName = "Unknown";
        
        if (amount === 100) { // ₹1 = 100 paise = Pro Plan
          plan = "pro";
          planName = "Pro Plan";
        } else if (amount === 200) { // ₹2 = 200 paise = CA/Accountant Plan
          plan = "accountant";
          role = "ca";
          planName = "CA Plan";
        } else if (amount === 49900) { // ₹499 = Pro Plan (production)
          plan = "pro";
          planName = "Pro Plan";
        } else if (amount === 199900) { // ₹1999 = Accountant Plan (production)
          plan = "accountant";
          role = "ca";
          planName = "Accountant Plan";
        } else {
          console.error("Unknown payment amount", {amount, email});
          res.status(200).send("OK");
          return;
        }

        // Update user plan
        const userRef = admin.firestore().collection("users").doc(userId);

        const updateData: any = {
          plan: plan,
          paymentDetails: {
            orderId: orderId,
            paymentId: paymentId,
            planName: planName,
            upgradedAt: admin.firestore.FieldValue.serverTimestamp(),
          },
        };
        
        // If CA plan, update role and generate invite code
        if (role === "ca") {
          updateData.role = "ca";
          updateData.inviteCode = Math.random().toString(36).substring(2, 8).toUpperCase();
        }
        
        // Remove wantsToBeCA flag for any paid plan
        if (plan === "accountant" || role === "ca") {
          updateData.wantsToBeCA = admin.firestore.FieldValue.delete();
        }

        await userRef.update(updateData);

        console.log("Webhook: User plan updated", {userId, plan, paymentId});
      }

      res.status(200).send("OK");
    } catch (error: any) {
      console.error("Webhook processing error", {error: error.message});
      res.status(500).send("Error");
    }
  },
);

// Export new feature Cloud Functions
export {sendDailyEmailReminders, triggerEmailReminders} from "./emailReminders";
export {generateRecurringInvoices, triggerRecurringGeneration} from "./recurringInvoices";
export {handlePaymentWebhook} from "./paymentWebhook";
