'use client';

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowLeft, Mail, Phone, MapPin, Clock } from "lucide-react";
import Link from "next/link";

export default function ContactPage() {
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

      {/* Hero Section */}
      <section className="bg-gradient-to-br from-primary/10 via-background to-primary/5 py-16">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h1 className="text-4xl md:text-5xl font-bold mb-4">Get in Touch</h1>
          <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto">
            Have questions? We're here to help. Reach out to us through any of the channels below.
          </p>
        </div>
      </section>

      {/* Contact Cards */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
          {/* Email Card */}
          <Card className="hover:shadow-lg transition-shadow">
            <CardHeader>
              <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center mb-4">
                <Mail className="text-primary" size={24} />
              </div>
              <CardTitle className="text-xl">Email Us</CardTitle>
              <CardDescription>Send us an email anytime</CardDescription>
            </CardHeader>
            <CardContent>
              <a 
                href="mailto:aryansharma24112003@gmail.com" 
                className="text-primary hover:underline break-all"
              >
                aryansharma24112003@gmail.com
              </a>
            </CardContent>
          </Card>

          {/* Phone Card */}
          <Card className="hover:shadow-lg transition-shadow">
            <CardHeader>
              <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center mb-4">
                <Phone className="text-primary" size={24} />
              </div>
              <CardTitle className="text-xl">Call Us</CardTitle>
              <CardDescription>Mon-Sat, 9 AM - 6 PM IST</CardDescription>
            </CardHeader>
            <CardContent>
              <a 
                href="tel:+919315465182" 
                className="text-primary hover:underline text-lg font-semibold"
              >
                +91 9315465182
              </a>
            </CardContent>
          </Card>

          {/* Location Card */}
          <Card className="hover:shadow-lg transition-shadow">
            <CardHeader>
              <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center mb-4">
                <MapPin className="text-primary" size={24} />
              </div>
              <CardTitle className="text-xl">Location</CardTitle>
              <CardDescription>Based in India</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground">
                New Delhi, India
              </p>
            </CardContent>
          </Card>

          {/* Response Time Card */}
          <Card className="hover:shadow-lg transition-shadow">
            <CardHeader>
              <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center mb-4">
                <Clock className="text-primary" size={24} />
              </div>
              <CardTitle className="text-xl">Response Time</CardTitle>
              <CardDescription>We're quick to respond</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground">
                Usually within 24 hours
              </p>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="bg-muted/50 py-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold mb-8 text-center">Frequently Asked Questions</h2>
          
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">How do I get started with GSTGenius?</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground">
                  Simply sign up for a free account on our website, complete your business profile with GSTIN details, 
                  and start creating GST-compliant invoices immediately. Our Free plan includes 5 invoices per month.
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">What payment methods do you accept?</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground">
                  We accept all major payment methods through Razorpay, including credit/debit cards, UPI, net banking, 
                  and popular wallets like Paytm, PhonePe, and Google Pay.
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Can I upgrade or downgrade my plan?</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground">
                  Yes! You can upgrade your plan at any time through your dashboard. Downgrades take effect at the end 
                  of your current billing cycle. Contact us for assistance with plan changes.
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">How does the CA-Client connection work?</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground">
                  Chartered Accountants receive a unique invite code. Clients can enter this code in their dashboard 
                  to connect with their CA, giving them real-time access to invoice data. Either party can disconnect anytime.
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Is my data secure?</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground">
                  Absolutely! All data is encrypted in transit (SSL/TLS) and at rest. We use Firebase's secure infrastructure 
                  with servers in Mumbai, India. We comply with Indian data protection laws and never share your data without consent.
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Do you offer customer support?</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground">
                  Yes! All paid plans include email support. Pro and Business plans get priority support, while CA plans include 
                  dedicated support. Enterprise customers receive 24/7 phone support. Free plan users can access our help documentation.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl font-bold mb-4">Still have questions?</h2>
          <p className="text-lg text-muted-foreground mb-8">
            Don't hesitate to reach out. We're here to help you simplify your GST management.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <a href="mailto:aryansharma24112003@gmail.com">
              <Button size="lg" className="w-full sm:w-auto">
                <Mail size={18} className="mr-2" />
                Send an Email
              </Button>
            </a>
            <a href="tel:+919315465182">
              <Button size="lg" variant="outline" className="w-full sm:w-auto">
                <Phone size={18} className="mr-2" />
                Call Us Now
              </Button>
            </a>
          </div>
        </div>
      </section>

      {/* Business Hours */}
      <section className="bg-muted/50 py-12">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <Card>
            <CardHeader>
              <CardTitle className="text-2xl text-center">Business Hours</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid md:grid-cols-2 gap-6 text-center">
                <div>
                  <h3 className="font-semibold mb-2">Phone Support</h3>
                  <p className="text-muted-foreground">Monday - Saturday</p>
                  <p className="text-muted-foreground">9:00 AM - 6:00 PM IST</p>
                  <p className="text-sm text-muted-foreground mt-2">(Closed on Sundays and public holidays)</p>
                </div>
                <div>
                  <h3 className="font-semibold mb-2">Email Support</h3>
                  <p className="text-muted-foreground">24/7 Availability</p>
                  <p className="text-muted-foreground">Response within 24 hours</p>
                  <p className="text-sm text-muted-foreground mt-2">(Priority support for paid plans)</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </section>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="text-center">
          <Link href="/">
            <Button size="lg">Return to Homepage</Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
