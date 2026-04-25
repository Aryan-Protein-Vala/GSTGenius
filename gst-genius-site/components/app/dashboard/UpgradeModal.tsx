import React from 'react';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { useRouter } from 'next/navigation';

interface UpgradeModalProps {
    isOpen: boolean;
    onClose: () => void;
    userPlan: string;
}

export function UpgradeModal({ isOpen, onClose, userPlan }: UpgradeModalProps) {
    const router = useRouter();

    const redirectToPricing = () => {
        router.push('/#pricing');
    };

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="bg-background border border-border/50 shadow-2xl max-w-2xl">
                <DialogHeader>
                    <DialogTitle className="text-2xl font-bold text-foreground">
                        🚀 Upgrade Your Plan
                    </DialogTitle>
                    <DialogDescription className="text-muted-foreground">
                        {userPlan === 'free'
                            ? 'You\'re on the Free plan (5 invoices). Upgrade to unlock more features.'
                            : userPlan === 'starter'
                                ? 'You\'re on the Starter plan (50 invoices). Upgrade for unlimited access and advanced features.'
                                : 'Choose a plan that fits your needs.'}
                    </DialogDescription>
                </DialogHeader>
                <div className="py-4 space-y-4">
                    {/* Starter Plan */}
                    {userPlan === 'free' && (
                        <div className="border border-border rounded-lg p-4 hover:border-primary transition-colors">
                            <div className="flex items-center justify-between mb-2">
                                <h3 className="text-lg font-bold">Starter</h3>
                                <span className="text-2xl font-bold text-primary">₹299<span className="text-sm text-muted-foreground">/mo</span></span>
                            </div>
                            <p className="text-sm text-muted-foreground mb-3">Perfect for freelancers</p>
                            <ul className="space-y-2 mb-4">
                                <li className="flex items-start gap-2 text-sm">
                                    <span className="text-primary">✓</span> 50 invoices/month
                                </li>
                                <li className="flex items-start gap-2 text-sm">
                                    <span className="text-primary">✓</span> E-way bills & GST reports
                                </li>
                                <li className="flex items-start gap-2 text-sm">
                                    <span className="text-primary">✓</span> Email support
                                </li>
                            </ul>
                            <Button className="w-full" onClick={redirectToPricing}>Upgrade to Starter</Button>
                        </div>
                    )}

                    {/* Pro Plan */}
                    {(userPlan === 'free' || userPlan === 'starter') && (
                        <div className="border-2 border-primary rounded-lg p-4 bg-primary/5">
                            <div className="flex items-center justify-between mb-2">
                                <div className="flex items-center gap-2">
                                    <h3 className="text-lg font-bold">Pro</h3>
                                    <span className="text-xs bg-primary text-primary-foreground px-2 py-1 rounded">Most Popular</span>
                                </div>
                                <span className="text-2xl font-bold text-primary">₹799<span className="text-sm text-muted-foreground">/mo</span></span>
                            </div>
                            <p className="text-sm text-muted-foreground mb-3">For growing businesses</p>
                            <ul className="space-y-2 mb-4">
                                <li className="flex items-start gap-2 text-sm">
                                    <span className="text-primary">✓</span> Unlimited invoices
                                </li>
                                <li className="flex items-start gap-2 text-sm">
                                    <span className="text-primary">✓</span> WhatsApp integration
                                </li>
                                <li className="flex items-start gap-2 text-sm">
                                    <span className="text-primary">✓</span> Payment links & recurring invoices
                                </li>
                                <li className="flex items-start gap-2 text-sm">
                                    <span className="text-primary">✓</span> TDS management
                                </li>
                            </ul>
                            <Button className="w-full bg-primary" onClick={redirectToPricing}>Upgrade to Pro</Button>
                        </div>
                    )}

                    {/* Business Plan */}
                    {(userPlan === 'free' || userPlan === 'starter') && (
                        <div className="border border-border rounded-lg p-4 hover:border-primary transition-colors">
                            <div className="flex items-center justify-between mb-2">
                                <h3 className="text-lg font-bold">Business</h3>
                                <span className="text-2xl font-bold text-primary">₹1,999<span className="text-sm text-muted-foreground">/mo</span></span>
                            </div>
                            <p className="text-sm text-muted-foreground mb-3">For teams</p>
                            <ul className="space-y-2 mb-4">
                                <li className="flex items-start gap-2 text-sm">
                                    <span className="text-primary">✓</span> Everything in Pro
                                </li>
                                <li className="flex items-start gap-2 text-sm">
                                    <span className="text-primary">✓</span> Team workspaces (5 users)
                                </li>
                                <li className="flex items-start gap-2 text-sm">
                                    <span className="text-primary">✓</span> Advanced analytics & inventory
                                </li>
                                <li className="flex items-start gap-2 text-sm">
                                    <span className="text-primary">✓</span> Multi-currency & API access
                                </li>
                            </ul>
                            <Button className="w-full" variant="outline" onClick={redirectToPricing}>Upgrade to Business</Button>
                        </div>
                    )}
                </div>
                <DialogFooter>
                    <Button variant="ghost" onClick={onClose}>
                        Maybe Later
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
