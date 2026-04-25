'use client';

import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";

export default function PrivacyPage() {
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
        <h1 className="text-4xl font-bold mb-2">Privacy Policy</h1>
        <p className="text-muted-foreground mb-8">Last updated: {new Date().toLocaleDateString('en-IN', { year: 'numeric', month: 'long', day: 'numeric' })}</p>

        <div className="prose prose-slate max-w-none space-y-8">
          <section>
            <h2 className="text-2xl font-semibold mb-4">1. Introduction</h2>
            <p className="text-muted-foreground leading-relaxed">
              GSTGenius ("we," "our," or "us") is committed to protecting your privacy. This Privacy Policy explains how we collect, 
              use, disclose, and safeguard your information when you use our GST invoicing and management platform.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-4">2. Information We Collect</h2>
            
            <h3 className="text-xl font-semibold mb-3 mt-4">2.1 Personal Information</h3>
            <p className="text-muted-foreground leading-relaxed mb-3">
              When you register for an account, we collect:
            </p>
            <ul className="list-disc list-inside text-muted-foreground space-y-2 ml-4">
              <li>Name and email address</li>
              <li>Business name and GSTIN (GST Identification Number)</li>
              <li>Phone number (optional)</li>
              <li>Billing address and payment information</li>
              <li>Role (Business owner or Chartered Accountant)</li>
            </ul>

            <h3 className="text-xl font-semibold mb-3 mt-6">2.2 Business Data</h3>
            <p className="text-muted-foreground leading-relaxed mb-3">
              When you use our Service, we store:
            </p>
            <ul className="list-disc list-inside text-muted-foreground space-y-2 ml-4">
              <li>Invoice data (customer details, items, amounts, tax calculations)</li>
              <li>Customer information (names, addresses, GSTIN)</li>
              <li>Product/service catalog</li>
              <li>Payment records and transaction history</li>
              <li>E-way bill information</li>
              <li>GST reports and filings</li>
            </ul>

            <h3 className="text-xl font-semibold mb-3 mt-6">2.3 Usage Information</h3>
            <p className="text-muted-foreground leading-relaxed mb-3">
              We automatically collect:
            </p>
            <ul className="list-disc list-inside text-muted-foreground space-y-2 ml-4">
              <li>Device information (browser type, operating system)</li>
              <li>IP address and location data</li>
              <li>Usage patterns and feature interactions</li>
              <li>Log data and error reports</li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-4">3. How We Use Your Information</h2>
            <p className="text-muted-foreground leading-relaxed mb-3">
              We use the collected information to:
            </p>
            <ul className="list-disc list-inside text-muted-foreground space-y-2 ml-4">
              <li>Provide, maintain, and improve our Service</li>
              <li>Process your transactions and send payment confirmations</li>
              <li>Generate GST-compliant invoices and reports</li>
              <li>Send important notices, updates, and security alerts</li>
              <li>Provide customer support and respond to inquiries</li>
              <li>Analyze usage patterns to enhance user experience</li>
              <li>Detect, prevent, and address technical issues or fraud</li>
              <li>Comply with legal obligations and tax regulations</li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-4">4. Data Storage and Security</h2>
            
            <h3 className="text-xl font-semibold mb-3 mt-4">4.1 Where We Store Data</h3>
            <p className="text-muted-foreground leading-relaxed">
              Your data is securely stored on Firebase Cloud Firestore servers located in asia-south1 (Mumbai, India). 
              All data is encrypted in transit using SSL/TLS and at rest using industry-standard encryption.
            </p>

            <h3 className="text-xl font-semibold mb-3 mt-6">4.2 Security Measures</h3>
            <p className="text-muted-foreground leading-relaxed mb-3">
              We implement appropriate security measures including:
            </p>
            <ul className="list-disc list-inside text-muted-foreground space-y-2 ml-4">
              <li>Firebase Authentication for secure user access</li>
              <li>Role-based access control (RBAC)</li>
              <li>Encrypted data transmission (HTTPS/SSL)</li>
              <li>Regular security audits and monitoring</li>
              <li>Secure payment processing through Razorpay (PCI-DSS compliant)</li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-4">5. Data Sharing and Disclosure</h2>
            
            <h3 className="text-xl font-semibold mb-3 mt-4">5.1 CA-Client Sharing</h3>
            <p className="text-muted-foreground leading-relaxed">
              If you connect with a Chartered Accountant using their invite code, they will have access to your invoice data 
              and business information. You can disconnect at any time, which will revoke their access.
            </p>

            <h3 className="text-xl font-semibold mb-3 mt-6">5.2 Third-Party Service Providers</h3>
            <p className="text-muted-foreground leading-relaxed mb-3">
              We share data with trusted third parties who assist in operating our Service:
            </p>
            <ul className="list-disc list-inside text-muted-foreground space-y-2 ml-4">
              <li><strong>Firebase/Google Cloud:</strong> Data hosting and authentication</li>
              <li><strong>Razorpay:</strong> Payment processing (they have their own privacy policy)</li>
              <li><strong>Email service providers:</strong> Transactional emails and notifications</li>
            </ul>

            <h3 className="text-xl font-semibold mb-3 mt-6">5.3 Legal Requirements</h3>
            <p className="text-muted-foreground leading-relaxed">
              We may disclose your information if required by law, court order, or government authority, or to protect our rights, 
              property, or safety, or that of our users.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-4">6. Your Data Rights</h2>
            <p className="text-muted-foreground leading-relaxed mb-3">
              You have the right to:
            </p>
            <ul className="list-disc list-inside text-muted-foreground space-y-2 ml-4">
              <li><strong>Access:</strong> Request a copy of your personal data</li>
              <li><strong>Correction:</strong> Update or correct inaccurate information</li>
              <li><strong>Deletion:</strong> Request deletion of your account and data</li>
              <li><strong>Export:</strong> Download your data in a portable format (PDF/CSV)</li>
              <li><strong>Opt-out:</strong> Unsubscribe from marketing communications</li>
              <li><strong>Withdraw consent:</strong> Disconnect from CA relationships</li>
            </ul>
            <p className="text-muted-foreground leading-relaxed mt-4">
              To exercise these rights, contact us at aryansharma24112003@gmail.com
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-4">7. Data Retention</h2>
            <p className="text-muted-foreground leading-relaxed">
              We retain your data for as long as your account is active or as needed to provide services. After account deletion, 
              we may retain certain information for legal, tax, or regulatory compliance purposes as required by Indian law 
              (typically 7 years for GST records).
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-4">8. Cookies and Tracking</h2>
            <p className="text-muted-foreground leading-relaxed mb-3">
              We use cookies and similar technologies to:
            </p>
            <ul className="list-disc list-inside text-muted-foreground space-y-2 ml-4">
              <li>Maintain your login session</li>
              <li>Remember your preferences</li>
              <li>Analyze website traffic and usage patterns</li>
              <li>Improve service performance</li>
            </ul>
            <p className="text-muted-foreground leading-relaxed mt-4">
              You can control cookies through your browser settings, but this may affect Service functionality.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-4">9. Children's Privacy</h2>
            <p className="text-muted-foreground leading-relaxed">
              GSTGenius is not intended for users under 18 years of age. We do not knowingly collect personal information 
              from children. If you believe we have collected information from a child, please contact us immediately.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-4">10. International Data Transfers</h2>
            <p className="text-muted-foreground leading-relaxed">
              Your data is primarily stored in India (Mumbai region). If you access our Service from outside India, 
              your information may be transferred to and processed in India. By using the Service, you consent to such transfers.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-4">11. Changes to Privacy Policy</h2>
            <p className="text-muted-foreground leading-relaxed">
              We may update this Privacy Policy from time to time. We will notify you of material changes via email or 
              through a prominent notice on our Service. Your continued use after such changes constitutes acceptance.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-4">12. Contact Us</h2>
            <p className="text-muted-foreground leading-relaxed mb-3">
              If you have questions, concerns, or requests regarding this Privacy Policy or your data, please contact us:
            </p>
            <div className="bg-muted p-4 rounded-lg space-y-2">
              <p className="text-foreground"><strong>Email:</strong> aryansharma24112003@gmail.com</p>
              <p className="text-foreground"><strong>Phone:</strong> +91 9315465182</p>
              <p className="text-foreground"><strong>Website:</strong> https://gstgenius-6f0d0.web.app</p>
            </div>
          </section>

          <section>
            <h2 className="text-2xl font-semibold mb-4">13. Compliance</h2>
            <p className="text-muted-foreground leading-relaxed">
              We comply with applicable Indian data protection laws, including the Information Technology Act, 2000, 
              and the Information Technology (Reasonable Security Practices and Procedures and Sensitive Personal Data or Information) Rules, 2011.
            </p>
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
