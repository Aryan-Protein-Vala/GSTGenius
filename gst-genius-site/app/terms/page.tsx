'use client';

import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <Link href="/">
            <Button variant="ghost" size="sm" className="gap-2">
              <ArrowLeft size={16} />
              Back to Home
            </Button>
          </Link>
        </div>
      </header>

      {/* Content */}
      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <h1 className="text-4xl font-bold mb-2">Terms and Conditions</h1>
        <p className="text-muted-foreground mb-8">Last updated: {new Date().toLocaleDateString('en-IN', { year: 'numeric', month: 'long', day: 'numeric' })}</p>

        <div className="prose prose-slate max-w-none space-y-8">
          <section>
            <h2 className="text-2xl font-semibold mb-4">1. Acceptance of Terms</h2>
            <p className="text-muted-foreground leading-relaxed">
              By accessing and using GSTGenius ("the Service"), you accept and agree to be bound by the terms and provisions of this agreement. 
              If you do not agree to these Terms and Conditions, please do not use the Service.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-4">2. Description of Service</h2>
            <p className="text-muted-foreground leading-relaxed mb-3">
              GSTGenius provides a comprehensive GST invoicing and management platform for Indian businesses and Chartered Accountants. 
              The Service includes, but is not limited to:
            </p>
            <ul className="list-disc list-inside text-muted-foreground space-y-2 ml-4">
              <li>GST-compliant invoice generation</li>
              <li>E-way bill creation</li>
              <li>GSTR-1 and GSTR-3B report generation</li>
              <li>Inventory and customer management</li>
              <li>Payment tracking and reminders</li>
              <li>Team collaboration tools for CA firms</li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-4">3. User Accounts</h2>
            <p className="text-muted-foreground leading-relaxed mb-3">
              To access certain features of the Service, you must register for an account. You agree to:
            </p>
            <ul className="list-disc list-inside text-muted-foreground space-y-2 ml-4">
              <li>Provide accurate, current, and complete information during registration</li>
              <li>Maintain the security of your password and account</li>
              <li>Notify us immediately of any unauthorized use of your account</li>
              <li>Be responsible for all activities that occur under your account</li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-4">4. Subscription Plans and Payment</h2>
            <p className="text-muted-foreground leading-relaxed mb-3">
              GSTGenius offers various subscription plans with different features and pricing:
            </p>
            <ul className="list-disc list-inside text-muted-foreground space-y-2 ml-4">
              <li>Payment for paid plans is processed securely through Razorpay</li>
              <li>Subscriptions are billed monthly and automatically renew unless cancelled</li>
              <li>You may cancel your subscription at any time through your account settings</li>
              <li>Refunds are handled on a case-by-case basis as per our refund policy</li>
              <li>Prices are subject to change with 30 days' notice to existing subscribers</li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-4">5. User Responsibilities</h2>
            <p className="text-muted-foreground leading-relaxed mb-3">
              You agree not to:
            </p>
            <ul className="list-disc list-inside text-muted-foreground space-y-2 ml-4">
              <li>Use the Service for any illegal purposes or in violation of any laws</li>
              <li>Upload or transmit viruses or malicious code</li>
              <li>Attempt to gain unauthorized access to the Service or related systems</li>
              <li>Interfere with or disrupt the Service or servers</li>
              <li>Use the Service to send spam or unsolicited messages</li>
              <li>Scrape, copy, or duplicate content without permission</li>
              <li>Share your account credentials with others</li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-4">6. Data and Privacy</h2>
            <p className="text-muted-foreground leading-relaxed">
              Your privacy is important to us. Our collection and use of personal information is described in our Privacy Policy. 
              By using GSTGenius, you consent to the collection and use of information as outlined in the Privacy Policy.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-4">7. Intellectual Property</h2>
            <p className="text-muted-foreground leading-relaxed mb-3">
              The Service and its original content, features, and functionality are owned by GSTGenius and are protected by international copyright, 
              trademark, patent, trade secret, and other intellectual property laws.
            </p>
            <p className="text-muted-foreground leading-relaxed">
              You retain ownership of all data and content you create using the Service. You grant us a license to use, store, and process 
              your content solely for the purpose of providing and improving the Service.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-4">8. CA-Client Relationship</h2>
            <p className="text-muted-foreground leading-relaxed mb-3">
              For CA (Chartered Accountant) accounts:
            </p>
            <ul className="list-disc list-inside text-muted-foreground space-y-2 ml-4">
              <li>CAs can invite clients to connect and access their invoice data</li>
              <li>Clients must explicitly accept the connection using the CA's invite code</li>
              <li>CAs are bound by their professional obligations and confidentiality requirements</li>
              <li>Client limits are enforced based on the CA's subscription plan</li>
              <li>Either party may disconnect at any time</li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-4">9. Service Availability</h2>
            <p className="text-muted-foreground leading-relaxed">
              While we strive to provide uninterrupted service, we do not guarantee that the Service will be available at all times. 
              We may suspend, withdraw, or restrict access to the Service for maintenance, updates, or other reasons without liability.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-4">10. Limitation of Liability</h2>
            <p className="text-muted-foreground leading-relaxed">
              GSTGenius and its affiliates shall not be liable for any indirect, incidental, special, consequential, or punitive damages 
              resulting from your use or inability to use the Service. Our total liability shall not exceed the amount you paid for the Service 
              in the 12 months preceding the claim.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-4">11. Disclaimer of Warranties</h2>
            <p className="text-muted-foreground leading-relaxed">
              The Service is provided "as is" and "as available" without warranties of any kind, either express or implied. 
              We do not warrant that the Service will be error-free, secure, or uninterrupted. You use the Service at your own risk.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-4">12. Termination</h2>
            <p className="text-muted-foreground leading-relaxed">
              We may terminate or suspend your account and access to the Service immediately, without prior notice or liability, 
              for any reason, including breach of these Terms. Upon termination, your right to use the Service will immediately cease.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-4">13. Governing Law</h2>
            <p className="text-muted-foreground leading-relaxed">
              These Terms shall be governed by and construed in accordance with the laws of India. 
              Any disputes arising from these Terms or the Service shall be subject to the exclusive jurisdiction of the courts in Delhi, India.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-4">14. Changes to Terms</h2>
            <p className="text-muted-foreground leading-relaxed">
              We reserve the right to modify these Terms at any time. We will notify users of material changes via email or through the Service. 
              Your continued use of the Service after such changes constitutes acceptance of the new Terms.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-4">15. Contact Information</h2>
            <p className="text-muted-foreground leading-relaxed mb-3">
              If you have any questions about these Terms and Conditions, please contact us:
            </p>
            <div className="bg-muted p-4 rounded-lg space-y-2">
              <p className="text-foreground"><strong>Email:</strong> aryansharma24112003@gmail.com</p>
              <p className="text-foreground"><strong>Phone:</strong> +91 9315465182</p>
              <p className="text-foreground"><strong>Website:</strong> https://gstgenius-6f0d0.web.app</p>
            </div>
          </section>
        </div>

        <div className="mt-12 pt-8 border-t">
          <Link href="/">
            <Button>Return to Homepage</Button>
          </Link>
        </div>
      </main>
    </div>
  );
}
