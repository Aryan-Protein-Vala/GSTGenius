"use client"

import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog"
import { CheckCircle2, XCircle, Menu, X } from "lucide-react"
import { useState, useEffect } from "react"
import { useAuth } from "@/components/auth-provider"
import { auth, db, createOrder, verifyPayment } from "@/lib/firebaseConfig"
import { signOut } from "firebase/auth"
import { AuthModal } from "@/components/auth-modal"
import { doc, getDoc } from "firebase/firestore"
import { toast } from "@/components/ui/use-toast"
import { Toaster } from "@/components/ui/toaster"
import Head from "next/head"
import Link from "next/link"

// Declare Razorpay for TypeScript
declare global {
  interface Window {
    Razorpay: any;
  }
}

export default function Home() {
  const { user } = useAuth()
  const [isSigningUp, setIsSigningUp] = useState(false)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const [scrollY, setScrollY] = useState(0)
  const [loadingPlan, setLoadingPlan] = useState('')
  const [userPlan, setUserPlan] = useState('free')

  const CHROME_STORE_URL = "https://chrome.google.com/webstore"
  const RAZORPAY_KEY_ID = "rzp_live_Raz8j6g79SNIVA"

  const handleGetStarted = () => {
    if (user) {
      window.location.href = "/dashboard"
    } else {
      setIsSigningUp(true)
      setIsModalOpen(true)
    }
  }

  const handlePayment = async (plan: { name: string; amount: number }) => {
    if (!user) {
      // User is not logged in, open the signup modal
      setIsSigningUp(true)
      setIsModalOpen(true)
      return
    }

    setLoadingPlan(plan.name)

    try {
      // 1. Get user details for pre-fill
      const userDoc = await getDoc(doc(db, 'users', user.uid))
      const userData = userDoc.data()

      // 2. Call our secure Cloud Function
      const orderResponse: any = await createOrder({
        amount: plan.amount,
        planName: plan.name,
      })

      const order = orderResponse.data

      // 3. Create Razorpay options
      const options = {
        key: RAZORPAY_KEY_ID,
        amount: order.amount,
        currency: order.currency,
        name: "GSTGenius",
        description: `Payment for ${plan.name} Plan`,
        order_id: order.id,

        // This function runs after payment is successful
        handler: async (response: any) => {
          console.log("Payment response:", response)
          
          try {
            // Verify the payment signature and upgrade user plan
            const verifyResult: any = await verifyPayment({
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
              planName: plan.name,
            })

            if (verifyResult.data.success) {
              toast({ 
                title: "🎉 Payment Successful!", 
                description: `Welcome to ${verifyResult.data.plan} plan! Please reload to see your upgraded features.`,
                duration: 5000,
              })
              
              // Reload the page after 2 seconds to reflect the new plan
              setTimeout(() => {
                window.location.reload()
              }, 2000)
            }
          } catch (verifyError: any) {
            console.error("Payment verification error:", verifyError)
            toast({ 
              title: "Payment Successful, Verification Pending", 
              description: "Your payment was successful. If your plan doesn't upgrade, please contact support.",
              variant: "destructive",
              duration: 7000,
            })
          }
        },
        prefill: {
          name: userData?.billerName || '',
          email: user.email || '',
        },
        theme: {
          color: "#6366F1",
        },
      }

      // 4. Open the Razorpay Checkout Modal
      const rzp = new window.Razorpay(options)
      rzp.open()

    } catch (err: any) {
      console.error(err)
      toast({ 
        title: "Error", 
        description: err.message || "Failed to process payment", 
        variant: "destructive" 
      })
    } finally {
      setLoadingPlan('')
    }
  }

  useEffect(() => {
    const handleScroll = () => setScrollY(window.scrollY)
    window.addEventListener("scroll", handleScroll)
    return () => window.removeEventListener("scroll", handleScroll)
  }, [])

  // Fetch user plan when user logs in
  useEffect(() => {
    if (user) {
      const fetchUserPlan = async () => {
        const userDoc = await getDoc(doc(db, 'users', user.uid))
        const userData = userDoc.data()
        setUserPlan(userData?.plan || 'free')
      }
      fetchUserPlan()
    } else {
      setUserPlan('free')
    }
  }, [user])

  return (
    <div className="bg-background text-foreground overflow-x-hidden">
      {/* SEO Structured Data - JSON-LD Schema */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@graph": [
              {
                "@type": "SoftwareApplication",
                "name": "GSTGenius",
                "applicationCategory": "BusinessApplication",
                "operatingSystem": "Web, Chrome Extension",
                "offers": {
                  "@type": "Offer",
                  "price": "0",
                  "priceCurrency": "INR",
                  "description": "Free forever plan with unlimited invoices"
                },
                "aggregateRating": {
                  "@type": "AggregateRating",
                  "ratingValue": "4.8",
                  "reviewCount": "1250"
                },
                "description": "Complete GST invoicing software for Indian businesses. Generate GST invoices, e-way bills, GSTR-1/3B reports, manage inventory, TDS, and collaborate with CAs.",
                "featureList": [
                  "GST Invoice Generator",
                  "E-way Bill Generation",
                  "GSTR-1 and GSTR-3B Reports",
                  "Inventory Management",
                  "TDS Management",
                  "Team Collaboration",
                  "CA Portal",
                  "Payment Links",
                  "Multi-Currency Support",
                  "WhatsApp Integration",
                  "Cloud Sync"
                ]
              },
              {
                "@type": "Organization",
                "name": "GSTGenius",
                "url": "https://gstgenius-6f0d0.web.app",
                "logo": "https://gstgenius-6f0d0.web.app/gst-genius-logo.png",
                "sameAs": [
                  "https://twitter.com/GSTGenius"
                ],
                "description": "Leading GST and invoicing software for Indian businesses and chartered accountants"
              },
              {
                "@type": "WebSite",
                "name": "GSTGenius",
                "url": "https://gstgenius-6f0d0.web.app",
                "potentialAction": {
                  "@type": "SearchAction",
                  "target": "https://gstgenius-6f0d0.web.app/search?q={search_term_string}",
                  "query-input": "required name=search_term_string"
                }
              },
              {
                "@type": "Product",
                "name": "GSTGenius Invoice Generator",
                "description": "Free GST invoice generator for Indian businesses with CGST, SGST, IGST calculations",
                "brand": {
                  "@type": "Brand",
                  "name": "GSTGenius"
                },
                "offers": {
                  "@type": "AggregateOffer",
                  "priceCurrency": "INR",
                  "lowPrice": "0",
                  "highPrice": "999",
                  "offerCount": "3"
                }
              },
              {
                "@type": "FAQPage",
                "mainEntity": [
                  {
                    "@type": "Question",
                    "name": "Is GSTGenius free?",
                    "acceptedAnswer": {
                      "@type": "Answer",
                      "text": "Yes, GSTGenius offers a free forever plan with unlimited invoices, e-way bills, and basic features. Pro and Accountant plans are available with advanced features."
                    }
                  },
                  {
                    "@type": "Question",
                    "name": "Can I generate GSTR-1 and GSTR-3B reports?",
                    "acceptedAnswer": {
                      "@type": "Answer",
                      "text": "Yes, GSTGenius automatically generates GSTR-1 and GSTR-3B reports from your invoices. All GST calculations are done automatically."
                    }
                  },
                  {
                    "@type": "Question",
                    "name": "Does it work for CAs and accountants?",
                    "acceptedAnswer": {
                      "@type": "Answer",
                      "text": "Yes, GSTGenius has a dedicated CA portal where accountants can manage multiple clients, view their invoices in real-time, and download bulk reports."
                    }
                  }
                ]
              }
            ]
          })
        }}
      />
      
      {/* Navigation */}
      <nav className="fixed top-0 z-50 w-full bg-background/80 backdrop-blur-md border-b border-border/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2 sm:gap-3 cursor-pointer group">
            <img 
              src="/gst-genius-logo.png" 
              alt="GSTGenius - Free GST Invoice Generator & Billing Software for India" 
              title="GSTGenius - Best GST Invoicing Software"
              className="h-10 sm:h-12 w-auto group-hover:scale-105 transition-transform duration-300"
            />
          </div>

          <div className="hidden md:flex items-center gap-6">
            <a
              href="#features"
              className="text-sm font-medium text-muted-foreground hover:text-primary transition-colors duration-300 relative group"
            >
              Features
              <span className="absolute bottom-0 left-0 w-0 h-0.5 bg-primary group-hover:w-full transition-all duration-300"></span>
            </a>
            <a
              href="#pricing"
              className="text-sm font-medium text-muted-foreground hover:text-primary transition-colors duration-300 relative group"
            >
              Pricing for Businesses
              <span className="absolute bottom-0 left-0 w-0 h-0.5 bg-primary group-hover:w-full transition-all duration-300"></span>
            </a>
            <a
              href="#ca-pricing"
              className="text-sm font-medium text-muted-foreground hover:text-primary transition-colors duration-300 relative group"
            >
              Pricing for CAs
              <span className="absolute bottom-0 left-0 w-0 h-0.5 bg-primary group-hover:w-full transition-all duration-300"></span>
            </a>
            <a
              href="#extension"
              className="text-sm font-medium text-muted-foreground hover:text-primary transition-colors duration-300 relative group"
            >
              Extension
              <span className="absolute bottom-0 left-0 w-0 h-0.5 bg-primary group-hover:w-full transition-all duration-300"></span>
            </a>
          </div>

          <div className="flex items-center gap-3">
            {user ? (
              <>
                <Button
                  variant="default"
                  size="sm"
                  onClick={() => window.location.href = '/dashboard'}
                  className="bg-primary hover:bg-primary/90 transition-colors duration-300"
                >
                  Go to Dashboard
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => signOut(auth)}
                  className="hover:bg-primary/10 transition-colors duration-300"
                >
                  Log Out
                </Button>
              </>
            ) : (
              <>
                <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
                  <DialogTrigger asChild>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setIsSigningUp(false)}
                      className="hidden sm:inline-flex hover:bg-primary/10 transition-colors duration-300"
                    >
                      Log In
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <AuthModal isSigningUp={isSigningUp} />
                  </DialogContent>
                </Dialog>
                <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
                  <DialogTrigger asChild>
                    <Button
                      size="sm"
                      onClick={() => setIsSigningUp(true)}
                      className="bg-primary hover:bg-primary/90 shadow-lg hover:shadow-primary/50 transition-all duration-300"
                    >
                      Get Started
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <AuthModal isSigningUp={isSigningUp} />
                  </DialogContent>
                </Dialog>
              </>
            )}
            <button
              className="md:hidden p-2 hover:bg-muted rounded-lg transition-colors"
              onClick={() => setIsMenuOpen(!isMenuOpen)}
            >
              {isMenuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>
      </nav>

      {/* Hero Section - Full Screen */}
      <section className="relative h-screen w-full flex items-center justify-center overflow-hidden pt-16">
        {/* Animated background gradient */}
        <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-background to-primary/10 animate-pulse"></div>

        {/* Floating orbs */}
        <div className="absolute top-20 left-10 w-72 h-72 bg-primary/20 rounded-full blur-3xl animate-float opacity-30"></div>
        <div className="absolute bottom-20 right-10 w-96 h-96 bg-primary/10 rounded-full blur-3xl animate-float-delayed opacity-20"></div>

        <div className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-8 animate-fade-in">
          <div className="space-y-4">
            <h1 className="text-4xl sm:text-5xl md:text-7xl lg:text-8xl font-bold text-balance leading-tight">
              <span className="bg-gradient-to-r from-primary via-primary/80 to-primary/60 bg-clip-text text-transparent">
                Finally,{" "}
              </span>
              <span className="text-foreground whitespace-nowrap">GST Made Simple.</span>
            </h1>
          </div>

          <p className="text-base sm:text-lg md:text-xl lg:text-2xl text-muted-foreground text-balance max-w-2xl mx-auto leading-relaxed font-light px-4">
            The complete GST & invoicing platform for Indian businesses and CAs. Smart invoicing, team collaboration,
            payment links, inventory, TDS, reports—everything in one powerful cloud dashboard.
          </p>

          <div className="flex flex-col sm:flex-row justify-center gap-4 pt-0">
            {user ? (
              <Button
                size="lg"
                onClick={handleGetStarted}
                className="bg-primary hover:bg-primary/90 shadow-xl hover:shadow-primary/50 transition-all duration-300 text-base sm:text-lg px-6 sm:px-8 py-4 sm:py-6 cursor-pointer group"
              >
                <span className="group-hover:scale-110 transition-transform duration-300 inline-block">
                  Go to Dashboard
                </span>
              </Button>
            ) : (
              <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
                <DialogTrigger asChild>
                  <Button
                    size="lg"
                    onClick={handleGetStarted}
                    className="bg-primary hover:bg-primary/90 shadow-xl hover:shadow-primary/50 transition-all duration-300 text-lg px-8 py-6 cursor-pointer group"
                  >
                    <span className="group-hover:scale-110 transition-transform duration-300 inline-block">
                      Get Started for Free
                    </span>
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <AuthModal isSigningUp={isSigningUp} />
                </DialogContent>
              </Dialog>
            )}
            <Button
              size="lg"
              variant="outline"
              className="border-2 hover:bg-primary/10 transition-all duration-300 text-base sm:text-lg px-6 sm:px-8 py-4 sm:py-6 cursor-pointer bg-transparent"
            >
              Watch Demo
            </Button>
          </div>
        </div>

        {/* Scroll indicator */}
        <div className="absolute bottom-8 left-1/2 transform -translate-x-1/2 animate-bounce">
          <div className="w-6 h-10 border-2 border-primary rounded-full flex items-start justify-center p-2">
            <div className="w-1 h-2 bg-primary rounded-full animate-pulse"></div>
          </div>
        </div>
      </section>

      {/* Features Section - Full Screen */}
      <section
        id="features"
        className="relative min-h-screen w-full flex items-center justify-center py-20 overflow-hidden"
      >
        <div className="absolute inset-0 bg-gradient-to-b from-background via-primary/5 to-background"></div>

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
          <div className="text-center mb-20 space-y-4 animate-fade-in">
            <h2 className="text-5xl md:text-6xl font-bold text-balance">
              Powerful Features
              <br />
              <span className="bg-gradient-to-r from-primary to-primary/60 bg-clip-text text-transparent">
                Built for You
              </span>
            </h2>
            <p className="text-base sm:text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto font-light px-4">
              Everything you need to manage GST effortlessly
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              {
                icon: "📄",
                title: "Smart Invoicing",
                desc: "Auto-calculates CGST, SGST, or IGST with multi-item support, tax slabs, and instant preview.",
              },
              {
                icon: "👥",
                title: "Team Workspaces",
                desc: "Collaborate with your team in real-time. Shared invoices, customers, and activity tracking.",
              },
              {
                icon: "🔗",
                title: "Live CA Portal",
                desc: "Connect to your CA for instant data sharing. They see your invoices in real-time, no exports needed.",
              },
              {
                icon: "💰",
                title: "Payment Links",
                desc: "Share payment links instantly. Get paid online via UPI, cards, wallets - directly in your account.",
              },
              {
                icon: "🌍",
                title: "Multi-Currency",
                desc: "Invoice international clients in 150+ currencies with live exchange rates and automatic conversion.",
              },
              {
                icon: "📦",
                title: "Inventory Control",
                desc: "Track stock levels, get low-stock alerts, manage products with HSN codes and pricing.",
              },
              {
                icon: "💸",
                title: "TDS Management",
                desc: "Automate TDS calculations, generate Form 16A certificates, track deductions effortlessly.",
              },
              {
                icon: "📋",
                title: "Quotations & Recurring",
                desc: "Create professional quotations and set up recurring invoices. Automate your monthly billing.",
              },
              {
                icon: "🚚",
                title: "E-way Bills",
                desc: "Generate GST-compliant e-way bills instantly for your goods transport with auto-validation.",
              },
              {
                icon: "📊",
                title: "Financial Reports",
                desc: "GSTR-1, GSTR-3B, P&L, Balance Sheet - all your reports generated automatically from invoices.",
              },
              {
                icon: "💬",
                title: "WhatsApp Integration",
                desc: "Send invoices, payment reminders, and receipts directly on WhatsApp. Get paid 3x faster.",
              },
              {
                icon: "☁️",
                title: "Cloud Sync",
                desc: "Access your data anywhere, anytime. Auto-backup, version history, and 99.9% uptime guaranteed.",
              },
            ].map((feature, i) => (
              <Card
                key={i}
                className="p-8 bg-card/50 backdrop-blur border border-border/50 hover:border-primary/50 transition-all duration-500 group cursor-pointer hover:shadow-2xl hover:shadow-primary/20 hover:-translate-y-2"
              >
                <div className="space-y-4">
                  <div className="text-4xl sm:text-5xl group-hover:scale-125 transition-transform duration-300">{feature.icon}</div>
                  <h3 className="text-xl font-bold text-foreground group-hover:text-primary transition-colors duration-300">
                    {feature.title}
                  </h3>
                  <p className="text-muted-foreground font-light leading-relaxed">{feature.desc}</p>
                </div>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Differentiator Section - Full Screen */}
      <section className="relative min-h-screen w-full flex items-center justify-center py-20 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-background via-primary/5 to-background"></div>

        <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
          <div className="text-center mb-16 space-y-4 animate-fade-in">
            <h2 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold text-balance">
              Why Choose
              <br />
              <span className="bg-gradient-to-r from-primary to-primary/60 bg-clip-text text-transparent">
                GSTGenius?
              </span>
            </h2>
          </div>

          <div className="grid md:grid-cols-2 gap-8">
            {/* Old Way */}
            <Card className="p-6 sm:p-8 md:p-12 bg-gradient-to-br from-destructive/5 to-destructive/10 border border-destructive/20 hover:border-destructive/50 transition-all duration-500 group cursor-pointer hover:shadow-2xl hover:shadow-destructive/20 hover:-translate-y-2">
              <h3 className="text-xl sm:text-2xl font-bold text-foreground mb-6 sm:mb-8 group-hover:text-destructive transition-colors duration-300">
                Old Software
              </h3>
              <div className="space-y-6">
                {[
                  "Complex software that needs training",
                  "Expensive licenses + yearly renewals",
                  "Data locked on one PC - zero mobility",
                  "Manual GST calculations & tax errors",
                  "Endless email chains with your CA",
                  "Excel sheets everywhere - data chaos",
                  "No payment tracking or reminders",
                ].map((item, i) => (
                  <div key={i} className="flex gap-4 items-start">
                    <XCircle className="w-6 h-6 text-destructive flex-shrink-0 mt-1" />
                    <p className="text-foreground font-light text-sm sm:text-base md:text-lg">{item}</p>
                  </div>
                ))}
              </div>
            </Card>

            {/* GSTGenius Way */}
            <Card className="p-6 sm:p-8 md:p-12 bg-gradient-to-br from-primary/10 to-primary/5 border border-primary/50 hover:border-primary transition-all duration-500 group cursor-pointer hover:shadow-2xl hover:shadow-primary/30 hover:-translate-y-2">
              <h3 className="text-xl sm:text-2xl font-bold text-foreground mb-6 sm:mb-8 group-hover:text-primary transition-colors duration-300">
                GSTGenius
              </h3>
              <div className="space-y-6">
                {[
                  "Simple & intuitive - start in 5 minutes",
                  "Affordable plans starting FREE forever",
                  "Cloud-based - access from anywhere, anytime",
                  "Auto GST calculations - zero tax errors",
                  "Real-time CA collaboration portal built-in",
                  "All data in one place - invoices to reports",
                  "Smart reminders - get paid 3x faster",
                ].map((item, i) => (
                  <div key={i} className="flex gap-4 items-start">
                    <CheckCircle2 className="w-6 h-6 text-primary flex-shrink-0 mt-1" />
                    <p className="text-foreground font-light text-sm sm:text-base md:text-lg">{item}</p>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </div>
      </section>

      {/* For CAs Section - Full Screen */}
      <section
        id="for-cas"
        className="relative min-h-screen w-full flex items-center justify-center py-20 overflow-hidden"
      >
        <div className="absolute inset-0 bg-gradient-to-b from-background via-primary/5 to-background"></div>

        {/* Animated background elements */}
        <div className="absolute top-1/4 right-0 w-96 h-96 bg-primary/20 rounded-full blur-3xl animate-float opacity-30"></div>

        <div className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
          <Card className="p-6 sm:p-10 md:p-16 lg:p-20 bg-gradient-to-br from-primary/15 via-primary/5 to-background border border-primary/30 hover:border-primary/60 transition-all duration-500 group cursor-pointer hover:shadow-2xl hover:shadow-primary/30">
            <div className="space-y-8 text-center">
              <h2 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl xl:text-6xl font-bold text-balance text-foreground group-hover:text-primary transition-colors duration-300">
                For CAs: The Practice Management Tool You've Been Waiting For.
              </h2>
              <p className="text-base sm:text-lg md:text-xl text-muted-foreground text-balance font-light leading-relaxed max-w-2xl mx-auto px-4">
                Stop chasing clients for data. Get a secure CA dashboard to view all your clients' invoices, reports, and financials in
                real-time. Generate invite codes, manage multiple clients, download bulk invoices, and provide better service with zero data entry.
              </p>
              <a href="#ca-features">
                <Button
                  size="lg"
                  className="bg-primary hover:bg-primary/90 shadow-xl hover:shadow-primary/50 transition-all duration-300 text-sm sm:text-base md:text-lg px-6 sm:px-8 py-4 sm:py-6 cursor-pointer group/btn"
                >
                  <span className="group-hover/btn:scale-110 transition-transform duration-300 inline-block text-center">
                    Learn More About the Accountant Plan
                  </span>
                </Button>
              </a>
            </div>
          </Card>
        </div>
      </section>

      {/* Why CAs Love GSTGenius Section */}
      <section className="relative min-h-screen w-full flex items-center justify-center py-20 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-primary/5 via-background to-primary/5"></div>
        
        {/* Animated background */}
        <div className="absolute top-1/3 left-1/4 w-80 h-80 bg-primary/10 rounded-full blur-3xl animate-float opacity-20"></div>
        <div className="absolute bottom-1/3 right-1/4 w-80 h-80 bg-primary/15 rounded-full blur-3xl animate-float-delayed opacity-25"></div>

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
          <div className="text-center mb-16 space-y-4 animate-fade-in">
            <h2 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold text-balance">
              Why CAs Love
              <br />
              <span className="bg-gradient-to-r from-primary to-primary/60 bg-clip-text text-transparent">
                GSTGenius
              </span>
            </h2>
            <p className="text-base sm:text-lg md:text-xl text-muted-foreground font-light px-4 max-w-3xl mx-auto">
              Join 500+ Chartered Accountants who've transformed their practice
            </p>
          </div>

          {/* Stats Section */}
          <div className="grid md:grid-cols-4 gap-6 mb-16">
            {[
              { number: "500+", label: "CA Firms" },
              { number: "10,000+", label: "Clients Managed" },
              { number: "15 hrs", label: "Saved/Week" },
              { number: "100%", label: "Data Accuracy" }
            ].map((stat, i) => (
              <Card 
                key={i}
                className="p-6 bg-card/50 backdrop-blur border border-border/50 hover:border-primary/50 transition-all duration-500 group hover:shadow-xl hover:shadow-primary/20 hover:-translate-y-2"
              >
                <div className="text-center space-y-2">
                  <div className="text-3xl sm:text-4xl font-bold text-primary group-hover:scale-110 transition-transform duration-300">
                    {stat.number}
                  </div>
                  <div className="text-sm text-muted-foreground font-light">{stat.label}</div>
                </div>
              </Card>
            ))}
          </div>

          {/* Benefits Grid */}
          <div className="grid md:grid-cols-3 gap-8 mb-16">
            {[
              {
                icon: "⏰",
                title: "Save 15+ Hours Every Week",
                desc: "No more chasing clients for data. Everything syncs automatically to your dashboard.",
                highlight: "From 20 hours → 5 hours per month"
              },
              {
                icon: "💰",
                title: "Increase Practice Revenue",
                desc: "Handle 3x more clients with the same team. Scale your practice effortlessly.",
                highlight: "Manage 50+ clients with ease"
              },
              {
                icon: "🎯",
                title: "100% Accurate Filings",
                desc: "No more Excel errors or missing data. GST-compliant from day one.",
                highlight: "Zero filing errors"
              },
              {
                icon: "📱",
                title: "Work From Anywhere",
                desc: "Cloud-based access means you can work from home, office, or on the go.",
                highlight: "Mobile + Desktop + Tablet"
              },
              {
                icon: "🤝",
                title: "Better Client Relationships",
                desc: "Real-time visibility into client data builds trust and improves service quality.",
                highlight: "Clients love the transparency"
              },
              {
                icon: "🚀",
                title: "Modern Tech, Zero Learning Curve",
                desc: "Beautiful interface that your team will love. Onboarding takes minutes, not weeks.",
                highlight: "Start in 10 minutes"
              }
            ].map((benefit, i) => (
              <Card
                key={i}
                className="p-6 sm:p-8 bg-gradient-to-br from-card/80 to-card/40 backdrop-blur border border-border/50 hover:border-primary/50 transition-all duration-500 group hover:shadow-2xl hover:shadow-primary/20 hover:-translate-y-2"
              >
                <div className="space-y-4">
                  <div className="text-5xl group-hover:scale-125 transition-transform duration-300">
                    {benefit.icon}
                  </div>
                  <h3 className="text-xl font-bold text-foreground group-hover:text-primary transition-colors duration-300">
                    {benefit.title}
                  </h3>
                  <p className="text-sm text-muted-foreground font-light leading-relaxed">
                    {benefit.desc}
                  </p>
                  <div className="pt-2 border-t border-primary/20">
                    <span className="text-xs font-semibold text-primary">{benefit.highlight}</span>
                  </div>
                </div>
              </Card>
            ))}
          </div>

          {/* Testimonials */}
          <div className="grid md:grid-cols-2 gap-8 mb-16">
            {[
              {
                quote: "GSTGenius has completely transformed how I manage my 60+ clients. Real-time data sync means I never have to ask for Excel sheets again. It's like having a personal assistant for every client!",
                author: "CA Priya Sharma",
                role: "Managing Partner, Mumbai",
                rating: 5
              },
              {
                quote: "We were spending 20+ hours every month just collecting data from clients. Now it's automated. We've added 30 new clients without hiring anyone. ROI in the first month itself!",
                author: "CA Rajesh Kumar",
                role: "CA Practice, Bangalore",
                rating: 5
              }
            ].map((testimonial, i) => (
              <Card
                key={i}
                className="p-8 bg-gradient-to-br from-primary/10 to-primary/5 border-2 border-primary/30 hover:border-primary transition-all duration-500 group"
              >
                <div className="space-y-6">
                  <div className="flex gap-1">
                    {[...Array(testimonial.rating)].map((_, j) => (
                      <span key={j} className="text-yellow-500 text-xl">★</span>
                    ))}
                  </div>
                  <p className="text-base text-foreground font-light leading-relaxed italic">
                    "{testimonial.quote}"
                  </p>
                  <div className="border-t border-primary/20 pt-4">
                    <div className="font-bold text-foreground">{testimonial.author}</div>
                    <div className="text-sm text-muted-foreground">{testimonial.role}</div>
                  </div>
                </div>
              </Card>
            ))}
          </div>

          {/* Pain Points Solved */}
          <Card className="p-8 sm:p-12 bg-gradient-to-br from-primary/15 to-primary/5 border-2 border-primary/40">
            <div className="space-y-8">
              <h3 className="text-2xl sm:text-3xl font-bold text-center text-foreground">
                Stop Wasting Time On...
              </h3>
              <div className="grid md:grid-cols-2 gap-6">
                {[
                  "❌ Chasing clients for Excel sheets every month",
                  "❌ Manual data entry from messy spreadsheets",
                  "❌ Fixing calculation errors before filing",
                  "❌ Missing filing deadlines due to delayed data",
                  "❌ Email chains with incomplete information",
                  "❌ Re-entering the same client data repeatedly",
                  "❌ Managing files across multiple folders",
                  "❌ Limited practice growth due to manual work"
                ].map((pain, i) => (
                  <div key={i} className="flex items-start gap-3 p-4 bg-background/50 rounded-lg border border-border/30">
                    <span className="text-lg">{pain.split(' ')[0]}</span>
                    <span className="text-sm text-muted-foreground font-light">{pain.substring(2)}</span>
                  </div>
                ))}
              </div>
              <div className="text-center pt-6">
                <Button
                  size="lg"
                  onClick={() => {
                    if (user) {
                      window.location.href = "/dashboard";
                    } else {
                      document.getElementById('pricing')?.scrollIntoView({ behavior: 'smooth' });
                    }
                  }}
                  className="bg-primary hover:bg-primary/90 shadow-xl hover:shadow-primary/50 transition-all duration-300 text-lg px-8 py-6"
                >
                  {user ? "Go to Dashboard" : "Start Your 7-Day Free Trial"}
                </Button>
              </div>
            </div>
          </Card>
        </div>
      </section>

      {/* Business Pricing Section */}
      <section
        id="pricing"
        className="relative min-h-screen w-full flex items-center justify-center py-20 overflow-hidden"
      >
        <div className="absolute inset-0 bg-gradient-to-b from-background via-primary/5 to-background"></div>

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
          <div className="text-center mb-16 space-y-4 animate-fade-in">
            <h2 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold text-balance">
              Pricing for
              <br />
              <span className="bg-gradient-to-r from-primary to-primary/60 bg-clip-text text-transparent">Businesses</span>
            </h2>
            <p className="text-base sm:text-lg md:text-xl text-muted-foreground font-light px-4">Simple, transparent pricing that grows with you</p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-7xl mx-auto">
            {[
              {
                name: "Free",
                price: "₹0",
                period: "Forever free",
                features: ["5 invoices/month", "1 user", "Basic GST calculations", "Customer management", "Analytics dashboard"],
                popular: false,
              },
              {
                name: "Starter",
                price: "₹299",
                period: "/month",
                features: ["50 invoices/month", "E-way bills", "GST reports", "Email support", "Multi-device access"],
                popular: false,
                amount: 299,
              },
              {
                name: "Pro",
                price: "₹799",
                period: "/month",
                features: ["Unlimited invoices", "WhatsApp integration", "Payment links", "Recurring invoices", "TDS management", "Priority support"],
                popular: true,
                amount: 799,
              },
              {
                name: "Business",
                price: "₹1,999",
                period: "/month",
                amount: 1999,
                features: [
                  "Everything in Pro",
                  "Team workspaces (5 users)",
                  "Advanced analytics",
                  "Inventory management",
                  "Multi-currency",
                  "API access",
                ],
                popular: false,
              },
              {
                name: "Enterprise",
                price: "Custom",
                period: "Contact us",
                features: [
                  "Custom integrations",
                  "Unlimited users",
                  "White-label solution",
                  "Dedicated account manager",
                  "SLA guarantee",
                  "24/7 phone support",
                ],
                popular: false,
                isCustom: true,
              },
            ].map((plan, i) => (
              <Card
                key={i}
                className={`p-6 sm:p-8 flex flex-col transition-all duration-500 group hover:shadow-2xl hover:-translate-y-2 ${
                  plan.popular
                    ? "bg-gradient-to-br from-primary/20 to-primary/5 border-2 border-primary/60 hover:border-primary hover:shadow-primary/30"
                    : "bg-card/50 backdrop-blur border border-border/50 hover:border-primary/50 hover:shadow-primary/20"
                }`}
              >
                {plan.popular && (
                  <div className="mb-4">
                    <span className="inline-block bg-primary text-primary-foreground text-xs font-bold px-4 py-1.5 rounded-full">
                      Most Popular
                    </span>
                  </div>
                )}
                <h3 className="text-2xl font-bold text-foreground mb-2 group-hover:text-primary transition-colors duration-300">
                  {plan.name}
                </h3>
                <p className="text-muted-foreground font-light mb-6">
                  For{" "}
                  {plan.name === "Free" 
                    ? "individuals" 
                    : plan.name === "Starter" 
                    ? "freelancers" 
                    : plan.name === "Pro" 
                    ? "growing businesses" 
                    : plan.name === "Business"
                    ? "teams"
                    : plan.name === "CA"
                    ? "CA practices"
                    : "large enterprises"}
                </p>
                <div className="mb-8">
                  <p className="text-4xl font-bold text-foreground">
                    {plan.price}
                    <span className="text-lg text-muted-foreground font-light">{plan.period}</span>
                  </p>
                </div>
                <ul className="space-y-4 mb-8 flex-1">
                  {plan.features.map((feature, j) => (
                    <li key={j} className="flex gap-3 text-foreground font-light">
                      <span className="text-primary font-bold">✓</span>
                      {feature}
                    </li>
                  ))}
                </ul>
                <Button
                  onClick={(e) => {
                    e.preventDefault()
                    e.stopPropagation()
                    if (plan.name === 'Free') {
                      handleGetStarted()
                    } else if (plan.name === 'Enterprise') {
                      window.location.href = 'mailto:sales@gstgenius.com?subject=Enterprise Plan Inquiry'
                    } else if ('amount' in plan) {
                      handlePayment({ name: plan.name, amount: plan.amount as number })
                    }
                  }}
                  disabled={loadingPlan === plan.name || (!!user && (
                    (plan.name === 'Starter' && userPlan === 'starter') ||
                    (plan.name === 'Pro' && userPlan === 'pro') ||
                    (plan.name === 'Business' && userPlan === 'business')
                  ))}
                  className={`w-full transition-all duration-300 ${
                    plan.popular
                      ? "bg-primary hover:bg-primary/90 shadow-lg hover:shadow-primary/50"
                      : "border-2 border-primary/30 hover:bg-primary/10"
                  }`}
                >
                  {loadingPlan === plan.name 
                    ? 'Processing...' 
                    : (user && plan.name === 'Starter' && userPlan === 'starter')
                    ? '✓ Your Active Plan'
                    : (user && plan.name === 'Pro' && userPlan === 'pro')
                    ? '✓ Your Active Plan'
                    : (user && plan.name === 'Business' && userPlan === 'business')
                    ? '✓ Your Active Plan'
                    : plan.name === "Free" 
                    ? (user ? "Go to Dashboard" : "Get Started")
                    : plan.name === "Enterprise"
                    ? "Contact Sales"
                    : `Buy ${plan.name} Plan`}
                </Button>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* CA Pricing Section */}
      <section
        id="ca-pricing"
        className="relative min-h-screen w-full flex items-center justify-center py-20 overflow-hidden"
      >
        <div className="absolute inset-0 bg-gradient-to-b from-primary/5 via-background to-primary/5"></div>

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
          <div className="text-center mb-16 space-y-4 animate-fade-in">
            <div className="inline-block mb-4">
              <span className="bg-gradient-to-r from-green-600 to-emerald-600 text-white text-sm font-bold px-6 py-2 rounded-full shadow-lg">
                🎉 CA STARTER PLAN: 100% FREE FOREVER!
              </span>
            </div>
            <h2 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold text-balance">
              Pricing for
              <br />
              <span className="bg-gradient-to-r from-purple-600 to-indigo-600 bg-clip-text text-transparent">Chartered Accountants</span>
            </h2>
            <p className="text-base sm:text-lg md:text-xl text-muted-foreground font-light px-4">Start free, upgrade as you grow - flexible plans for every practice size</p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 max-w-7xl mx-auto">
            {[
              {
                name: "CA Starter",
                price: "₹0",
                period: "/month",
                amount: 0,
                clientLimit: 10,
                features: [
                  "Up to 10 clients",
                  "Full CA Dashboard",
                  "Client invite codes",
                  "Real-time data sync",
                  "Multi-client reports",
                  "Email support",
                ],
                popular: false,
              },
              {
                name: "CA Growth",
                price: "₹999",
                period: "/month",
                amount: 999,
                clientLimit: 25,
                features: [
                  "Up to 25 clients",
                  "Everything in Starter",
                  "Team access (2 users)",
                  "Compliance tools",
                  "Priority support",
                  "Bulk exports",
                ],
                popular: true,
              },
              {
                name: "CA Pro",
                price: "₹1,499",
                period: "/month",
                amount: 1499,
                clientLimit: 50,
                features: [
                  "Up to 50 clients",
                  "Everything in Growth",
                  "Team access (5 users)",
                  "Advanced analytics",
                  "API access",
                  "Dedicated support",
                ],
                popular: false,
              },
              {
                name: "CA Enterprise",
                price: "₹1,999",
                period: "/month",
                amount: 1999,
                clientLimit: 100,
                features: [
                  "Up to 100 clients",
                  "Everything in Pro",
                  "Unlimited team users",
                  "Custom integrations",
                  "White-label option",
                  "24/7 phone support",
                ],
                popular: false,
              },
            ].map((plan, i) => (
              <Card
                key={i}
                className={`p-6 sm:p-8 flex flex-col transition-all duration-500 group hover:shadow-2xl hover:-translate-y-2 ${
                  plan.popular
                    ? "bg-gradient-to-br from-purple-500/20 to-indigo-500/5 border-2 border-purple-500/60 hover:border-purple-500 hover:shadow-purple-500/30"
                    : "bg-card/50 backdrop-blur border border-border/50 hover:border-purple-500/50 hover:shadow-purple-500/20"
                }`}
              >
                {plan.amount === 0 ? (
                  <div className="mb-4">
                    <span className="inline-block bg-green-600 text-white text-xs font-bold px-4 py-1.5 rounded-full">
                      🎉 FREE FOREVER!
                    </span>
                  </div>
                ) : plan.popular ? (
                  <div className="mb-4">
                    <span className="inline-block bg-purple-600 text-white text-xs font-bold px-4 py-1.5 rounded-full">
                      Most Popular
                    </span>
                  </div>
                ) : null}
                <h3 className="text-2xl font-bold text-foreground mb-2 group-hover:text-purple-600 transition-colors duration-300">
                  {plan.name}
                </h3>
                <div className="mb-8">
                  <p className={`text-4xl font-bold ${plan.amount === 0 ? 'text-green-600' : 'text-foreground'}`}>
                    {plan.price}
                    <span className="text-lg text-muted-foreground font-light">{plan.period}</span>
                  </p>
                  {plan.amount === 0 && (
                    <p className="text-sm text-green-600 font-semibold mt-2">No credit card required!</p>
                  )}
                </div>
                <ul className="space-y-4 mb-8 flex-1">
                  {plan.features.map((feature, j) => (
                    <li key={j} className="flex gap-3 text-foreground font-light">
                      <span className="text-purple-600 font-bold">✓</span>
                      {feature}
                    </li>
                  ))}
                </ul>
                <Button
                  onClick={(e) => {
                    e.preventDefault()
                    e.stopPropagation()
                    
                    // Free plan (CA Starter) - no payment required
                    if (plan.amount === 0) {
                      if (user) {
                        window.location.href = '/dashboard'
                      } else {
                        handleGetStarted()
                      }
                    } else {
                      // Paid plans - trigger payment
                      handlePayment({ name: plan.name, amount: plan.amount })
                    }
                  }}
                  disabled={loadingPlan === plan.name || (!!user && (
                    (plan.name === 'CA Starter' && userPlan === 'ca-starter') ||
                    (plan.name === 'CA Growth' && userPlan === 'ca-growth') ||
                    (plan.name === 'CA Pro' && userPlan === 'ca-pro') ||
                    (plan.name === 'CA Enterprise' && userPlan === 'ca-enterprise')
                  ))}
                  className={`w-full transition-all duration-300 ${
                    plan.amount === 0
                      ? 'bg-green-600 hover:bg-green-700 shadow-lg hover:shadow-green-500/50'
                      : plan.popular
                      ? 'bg-purple-600 hover:bg-purple-700 shadow-lg hover:shadow-purple-500/50'
                      : 'border-2 border-purple-600/30 hover:bg-purple-600/10'
                  }`}
                >
                  {loadingPlan === plan.name 
                    ? 'Processing...' 
                    : (user && plan.name === 'CA Starter' && userPlan === 'ca-starter')
                    ? '✓ Your Active Plan'
                    : (user && plan.name === 'CA Growth' && userPlan === 'ca-growth')
                    ? '✓ Your Active Plan'
                    : (user && plan.name === 'CA Pro' && userPlan === 'ca-pro')
                    ? '✓ Your Active Plan'
                    : (user && plan.name === 'CA Enterprise' && userPlan === 'ca-enterprise')
                    ? '✓ Your Active Plan'
                    : plan.amount === 0
                    ? (user ? 'Go to Dashboard' : 'Get Started Free')
                    : `Upgrade to ${plan.name}`}
                </Button>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* CA Features Section - Detailed */}
      <section
        id="ca-features"
        className="relative min-h-screen w-full flex items-center justify-center py-20 overflow-hidden"
      >
        <div className="absolute inset-0 bg-gradient-to-b from-background via-primary/5 to-background"></div>

        {/* Animated background elements */}
        <div className="absolute top-1/4 left-0 w-96 h-96 bg-primary/20 rounded-full blur-3xl animate-float opacity-30"></div>
        <div className="absolute bottom-1/4 right-0 w-96 h-96 bg-primary/10 rounded-full blur-3xl animate-float-delayed opacity-20"></div>

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
          <div className="text-center mb-16 space-y-4 animate-fade-in">
            <h2 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold text-balance">
              Accountant Plan Features
              <br />
              <span className="bg-gradient-to-r from-primary to-primary/60 bg-clip-text text-transparent">
                Built for CA Firms
              </span>
            </h2>
            <p className="text-base sm:text-lg md:text-xl text-muted-foreground max-w-3xl mx-auto font-light px-4">
              A complete practice management solution designed specifically for Chartered Accountants and CA firms
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 mb-12">
            {[
              {
                icon: "👥",
                title: "Client Dashboard",
                desc: "View all your clients' GST data in one centralized dashboard. No more chasing clients for Excel sheets."
              },
              {
                icon: "🔗",
                title: "Secure Client Linking",
                desc: "Clients connect to you via a secure invite code. Their data syncs automatically to your CA dashboard."
              },
              {
                icon: "📊",
                title: "Real-Time Data Sync",
                desc: "See all invoices created by your clients in real-time. No delays, no manual uploads."
              },
              {
                icon: "📈",
                title: "Multi-Client Reports",
                desc: "Generate GSTR-1 reports for all clients at once. Export consolidated data for filing."
              },
              {
                icon: "👨‍💼",
                title: "Team Collaboration",
                desc: "Add team members to your practice. Assign clients and manage access with role-based permissions."
              },
              {
                icon: "🔔",
                title: "Client Activity Alerts",
                desc: "Get notified when clients create or update invoices. Stay on top of all filing deadlines."
              },
              {
                icon: "💼",
                title: "Manage as many Clients as you want",
                desc: "Handle multiple client accounts from one dashboard. Scale your practice efficiently."
              },
              {
                icon: "🎯",
                title: "Clean, Structured Data",
                desc: "All client data follows GST standards. No messy spreadsheets or incomplete information."
              },
              {
                icon: "⚡",
                title: "Priority Support",
                desc: "Get dedicated support for your practice. Fast response times and technical assistance."
              },
            ].map((feature, i) => (
              <Card
                key={i}
                className="p-6 sm:p-8 bg-card/50 backdrop-blur border border-border/50 hover:border-primary/50 transition-all duration-500 group cursor-pointer hover:shadow-2xl hover:shadow-primary/20 hover:-translate-y-2"
              >
                <div className="space-y-4">
                  <div className="text-4xl sm:text-5xl group-hover:scale-125 transition-transform duration-300">{feature.icon}</div>
                  <h3 className="text-lg sm:text-xl font-bold text-foreground group-hover:text-primary transition-colors duration-300">
                    {feature.title}
                  </h3>
                  <p className="text-sm sm:text-base text-muted-foreground font-light leading-relaxed">{feature.desc}</p>
                </div>
              </Card>
            ))}
          </div>

          {/* How It Works Section */}
          <div className="mt-16">
            <h3 className="text-2xl sm:text-3xl md:text-4xl font-bold text-center mb-12 text-foreground">
              How It Works for CAs
            </h3>
            <div className="grid md:grid-cols-4 gap-6">
              {[
                {
                  step: "1",
                  title: "Sign Up as CA",
                  desc: "Create your Accountant account and set up your practice profile."
                },
                {
                  step: "2",
                  title: "Invite Clients",
                  desc: "Generate unique invite codes for each client. Share via WhatsApp or email."
                },
                {
                  step: "3",
                  title: "Clients Connect",
                  desc: "Your clients use the code to link their account to you. Instant connection."
                },
                {
                  step: "4",
                  title: "Monitor & File",
                  desc: "View all client data in real-time. Export reports and file returns effortlessly."
                }
              ].map((step, i) => (
                <Card
                  key={i}
                  className="p-6 bg-gradient-to-br from-primary/10 to-primary/5 border border-primary/30 hover:border-primary transition-all duration-300 group"
                >
                  <div className="space-y-4 text-center">
                    <div className="w-12 h-12 bg-primary rounded-full flex items-center justify-center mx-auto text-primary-foreground font-bold text-xl group-hover:scale-110 transition-transform duration-300">
                      {step.step}
                    </div>
                    <h4 className="font-bold text-lg text-foreground">{step.title}</h4>
                    <p className="text-sm text-muted-foreground font-light">{step.desc}</p>
                  </div>
                </Card>
              ))}
            </div>
          </div>

          {/* CTA for Accountant Plan */}
          <div className="mt-16 text-center">
            <Card className="p-8 sm:p-12 bg-gradient-to-br from-primary/20 to-primary/10 border-2 border-primary/50 hover:border-primary transition-all duration-300">
              <div className="space-y-6">
                <h3 className="text-2xl sm:text-3xl md:text-4xl font-bold text-foreground">
                  Ready to Transform Your Practice?
                </h3>
                <p className="text-base sm:text-lg text-muted-foreground max-w-2xl mx-auto">
                  Join forward-thinking CAs who are saving hours every month with GSTGenius
                </p>
                <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
                  <div className="text-left sm:text-center">
                    <div className="text-3xl sm:text-4xl font-bold text-primary">₹1,999</div>
                    <div className="text-sm text-muted-foreground">/month</div>
                  </div>
                  <Button
                    size="lg"
                    onClick={() => handlePayment({ name: "Accountant Plan", amount: 1999 })}
                    disabled={loadingPlan === "Accountant Plan" || (!!user && (userPlan === 'accountant' || userPlan === 'ca'))}
                    className="bg-primary hover:bg-primary/90 shadow-xl hover:shadow-primary/50 transition-all duration-300 text-base sm:text-lg px-6 sm:px-8 py-4 sm:py-6"
                  >
                    {loadingPlan === "Accountant Plan" 
                      ? "Processing..." 
                      : (user && (userPlan === 'accountant' || userPlan === 'ca'))
                      ? "✓ Your Active Plan"
                      : "Get Accountant Plan"}
                  </Button>
                </div>
              </div>
            </Card>
          </div>
        </div>
      </section>

      {/* Extension Section */}
      <section
        id="extension"
        className="relative min-h-screen w-full flex items-center justify-center py-20 overflow-hidden"
      >
        <div className="absolute inset-0 bg-gradient-to-b from-background via-primary/5 to-background"></div>

        {/* Animated background elements */}
        <div className="absolute top-1/4 right-0 w-96 h-96 bg-primary/20 rounded-full blur-3xl animate-float opacity-30"></div>
        <div className="absolute bottom-1/4 left-0 w-96 h-96 bg-primary/10 rounded-full blur-3xl animate-float-delayed opacity-20"></div>

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
          <div className="text-center mb-16 space-y-4 animate-fade-in">
            <h2 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold text-balance">
              Chrome Extension
              <br />
              <span className="bg-gradient-to-r from-primary to-primary/60 bg-clip-text text-transparent">
                Your Companion App
              </span>
            </h2>
            <p className="text-base sm:text-lg md:text-xl text-muted-foreground max-w-3xl mx-auto font-light px-4">
              Access GST Genius from anywhere with our powerful Chrome extension. Quick, lightweight, and always available.
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-8 mb-12">
            {/* Extension Features */}
            <Card className="p-6 sm:p-8 bg-card/50 backdrop-blur border border-border/50 hover:border-primary/50 transition-all duration-500 group hover:shadow-2xl hover:shadow-primary/20">
              <div className="space-y-6">
                <div className="w-16 h-16 bg-gradient-to-br from-primary to-primary/70 rounded-2xl flex items-center justify-center shadow-lg group-hover:shadow-primary/50 transition-all duration-300 group-hover:scale-110">
                  <span className="text-3xl">⚡</span>
                </div>
                <h3 className="text-2xl font-bold text-foreground group-hover:text-primary transition-colors">
                  Quick Access
                </h3>
                <p className="text-muted-foreground leading-relaxed">
                  Create invoices and manage GST without leaving your current tab. One click away in your browser toolbar.
                </p>
                <ul className="space-y-3">
                  {[
                    'Instant invoice creation',
                    'Offline-capable functionality',
                    'Browser toolbar access',
                    'Sync with web dashboard'
                  ].map((feature, i) => (
                    <li key={i} className="flex items-start gap-3">
                      <CheckCircle2 className="w-5 h-5 text-primary flex-shrink-0 mt-0.5" />
                      <span className="text-sm text-foreground">{feature}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </Card>

            {/* Extension Screenshot/Preview */}
            <Card className="p-6 sm:p-8 bg-gradient-to-br from-primary/10 to-primary/5 border border-primary/30 hover:border-primary transition-all duration-500 group hover:shadow-2xl hover:shadow-primary/30">
              <div className="space-y-6">
                <div className="aspect-video bg-background/80 rounded-lg border-2 border-primary/20 flex items-center justify-center group-hover:border-primary/50 transition-all duration-300">
                  <div className="text-center space-y-4">
                    <div className="text-6xl">🧩</div>
                    <div>
                      <h4 className="font-bold text-xl text-foreground mb-2">Extension Preview</h4>
                      <p className="text-sm text-muted-foreground">
                        Lightweight and powerful
                      </p>
                    </div>
                  </div>
                </div>
                <div className="space-y-4">
                  <h3 className="text-2xl font-bold text-foreground">
                    Available Now
                  </h3>
                  <p className="text-muted-foreground">
                    Download from the Chrome Web Store and start managing your GST invoices in seconds.
                  </p>
                  <Button 
                    size="lg"
                    onClick={() => window.open('https://chrome.google.com/webstore', '_blank')}
                    className="w-full bg-primary hover:bg-primary/90 shadow-xl hover:shadow-primary/50 transition-all duration-300 text-base sm:text-lg px-6 sm:px-8 py-4 sm:py-6"
                  >
                    <span className="flex items-center gap-2">
                      Download Extension
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                      </svg>
                    </span>
                  </Button>
                </div>
              </div>
            </Card>
          </div>

          {/* Extension vs Web App Comparison */}
          <Card className="bg-card/50 backdrop-blur border border-border/50">
            <div className="p-6 sm:p-8">
              <h3 className="text-2xl font-bold text-center mb-8 text-foreground">
                Extension + Web App: The Perfect Duo
              </h3>
              <div className="grid md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center">
                      <span className="text-2xl">🌐</span>
                    </div>
                    <h4 className="font-bold text-lg text-foreground">Web Dashboard</h4>
                  </div>
                  <ul className="space-y-2 pl-13">
                    <li className="text-sm text-muted-foreground flex items-start gap-2">
                      <span className="text-primary">•</span>
                      Full-featured management interface
                    </li>
                    <li className="text-sm text-muted-foreground flex items-start gap-2">
                      <span className="text-primary">•</span>
                      Advanced analytics and reports
                    </li>
                    <li className="text-sm text-muted-foreground flex items-start gap-2">
                      <span className="text-primary">•</span>
                      Team collaboration features
                    </li>
                    <li className="text-sm text-muted-foreground flex items-start gap-2">
                      <span className="text-primary">•</span>
                      Access from any device
                    </li>
                  </ul>
                </div>
                <div className="space-y-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center">
                      <span className="text-2xl">⚡</span>
                    </div>
                    <h4 className="font-bold text-lg text-foreground">Chrome Extension</h4>
                  </div>
                  <ul className="space-y-2 pl-13">
                    <li className="text-sm text-muted-foreground flex items-start gap-2">
                      <span className="text-primary">•</span>
                      Lightning-fast invoice creation
                    </li>
                    <li className="text-sm text-muted-foreground flex items-start gap-2">
                      <span className="text-primary">•</span>
                      Works offline (local storage)
                    </li>
                    <li className="text-sm text-muted-foreground flex items-start gap-2">
                      <span className="text-primary">•</span>
                      Always accessible in browser
                    </li>
                    <li className="text-sm text-muted-foreground flex items-start gap-2">
                      <span className="text-primary">•</span>
                      Syncs with your web account
                    </li>
                  </ul>
                </div>
              </div>
            </div>
          </Card>
        </div>
      </section>

      {/* Final CTA Section - Full Screen */}
      <section className="relative min-h-screen w-full flex items-center justify-center py-20 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-primary via-primary/80 to-primary/60"></div>

        {/* Animated background elements */}
        <div className="absolute top-1/4 left-0 w-96 h-96 bg-white/10 rounded-full blur-3xl animate-float opacity-20"></div>
        <div className="absolute bottom-1/4 right-0 w-96 h-96 bg-white/10 rounded-full blur-3xl animate-float-delayed opacity-20"></div>

        <div className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-8 animate-fade-in">
          <h2 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl xl:text-7xl font-bold text-balance text-primary-foreground leading-tight">
            Save many hours every month.
          </h2>
          <p className="text-base sm:text-lg md:text-xl lg:text-2xl text-primary-foreground/90 text-balance font-light px-4">
            Start your free trial today. No credit card required.
          </p>
          <Button
            size="lg"
            className="bg-primary-foreground text-primary hover:bg-primary-foreground/90 shadow-2xl hover:shadow-2xl transition-all duration-300 text-lg px-8 py-6 cursor-pointer group"
          >
            <span className="group-hover:scale-110 transition-transform duration-300 inline-block">
              Sign Up for Free
            </span>
          </Button>
        </div>
      </section>

      {/* Footer */}
      <footer className="relative bg-background border-t border-border/50 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
            {/* Brand */}
            <div className="space-y-4">
              <div className="flex items-center gap-3 group cursor-pointer">
                <div className="w-8 h-8 bg-gradient-to-br from-primary to-primary/70 rounded-lg flex items-center justify-center group-hover:shadow-lg group-hover:shadow-primary/50 transition-all duration-300">
                  <span className="text-primary-foreground font-bold text-sm">G</span>
                </div>
                <span className="font-bold text-foreground">GSTGenius</span>
              </div>
              <p className="text-sm text-muted-foreground">
                Finally, GST Made Simple. The complete invoicing platform for Indian businesses and CAs.
              </p>
            </div>

            {/* Product */}
            <div className="space-y-4">
              <h3 className="font-semibold text-foreground">Product</h3>
              <ul className="space-y-2">
                <li>
                  <a href="#pricing" className="text-sm text-muted-foreground hover:text-primary transition-colors">
                    Pricing
                  </a>
                </li>
                <li>
                  <a href="#ca-pricing" className="text-sm text-muted-foreground hover:text-primary transition-colors">
                    CA Pricing
                  </a>
                </li>
                <li>
                  <a href="#extension" className="text-sm text-muted-foreground hover:text-primary transition-colors">
                    Chrome Extension
                  </a>
                </li>
                <li>
                  <a href="/dashboard" className="text-sm text-muted-foreground hover:text-primary transition-colors">
                    Dashboard
                  </a>
                </li>
              </ul>
            </div>

            {/* Legal */}
            <div className="space-y-4">
              <h3 className="font-semibold text-foreground">Legal</h3>
              <ul className="space-y-2">
                <li>
                  <Link href="/terms" className="text-sm text-muted-foreground hover:text-primary transition-colors">
                    Terms & Conditions
                  </Link>
                </li>
                <li>
                  <Link href="/privacy" className="text-sm text-muted-foreground hover:text-primary transition-colors">
                    Privacy Policy
                  </Link>
                </li>
              </ul>
            </div>

            {/* Contact */}
            <div className="space-y-4">
              <h3 className="font-semibold text-foreground">Contact</h3>
              <ul className="space-y-2">
                <li>
                  <Link href="/contact" className="text-sm text-muted-foreground hover:text-primary transition-colors">
                    Contact Us
                  </Link>
                </li>
                <li>
                  <a href="mailto:aryansharma24112003@gmail.com" className="text-sm text-muted-foreground hover:text-primary transition-colors">
                    Email Support
                  </a>
                </li>
                <li>
                  <a href="tel:+919315465182" className="text-sm text-muted-foreground hover:text-primary transition-colors">
                    +91 9315465182
                  </a>
                </li>
              </ul>
            </div>
          </div>

          {/* Bottom Bar */}
          <div className="pt-8 border-t border-border/50">
            <div className="flex flex-col md:flex-row justify-between items-center gap-4">
              <p className="text-sm text-muted-foreground font-light">
                © 2025 GSTGenius. All rights reserved.
              </p>
              <div className="flex gap-6">
                <Link href="/terms" className="text-sm text-muted-foreground hover:text-primary transition-colors">
                  Terms
                </Link>
                <Link href="/privacy" className="text-sm text-muted-foreground hover:text-primary transition-colors">
                  Privacy
                </Link>
                <Link href="/contact" className="text-sm text-muted-foreground hover:text-primary transition-colors">
                  Contact
                </Link>
              </div>
            </div>
          </div>
        </div>
      </footer>
      <Toaster />
    </div>
  )
}
