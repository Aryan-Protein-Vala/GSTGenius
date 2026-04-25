import React from 'react';
import { Button } from '@/components/ui/button';
import { Bell } from 'lucide-react';

interface DashboardHeaderProps {
    userPlan: string;
    onLogout: () => void;
    userRole: string;
    isCAMode: boolean;
    setIsCAMode: (mode: boolean) => void;
    notifications: any[];
    showNotifications: boolean;
    setShowNotifications: (show: boolean) => void;
    onClearNotifications: () => void;
}

export function DashboardHeader({
    userPlan,
    onLogout,
    userRole,
    isCAMode,
    setIsCAMode,
    notifications,
    showNotifications,
    setShowNotifications,
    onClearNotifications
}: DashboardHeaderProps) {
    return (
        <nav className="sticky top-0 z-50 w-full bg-background/80 backdrop-blur-md border-b border-border/50">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
                <div className="flex items-center gap-2 sm:gap-3">
                    <img
                        src="/gst-genius-logo.png"
                        alt="GST Genius Logo"
                        className="h-8 sm:h-10 w-auto object-contain"
                    />
                </div>

                <div className="flex items-center gap-3">
                    <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 bg-primary/10 rounded-full">
                        <div className={`w-2 h-2 rounded-full ${userPlan === 'accountant' ? 'bg-purple-500' :
                                userPlan === 'pro' ? 'bg-primary' : 'bg-gray-400'
                            }`}></div>
                        <span className="text-xs font-medium text-foreground capitalize">
                            {userPlan === 'accountant' ? 'Accountant' : userPlan} Plan
                        </span>
                    </div>
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={onLogout}
                        className="hover:bg-primary/10 transition-colors duration-300"
                    >
                        Log Out
                    </Button>
                </div>
            </div>
        </nav>
    );
}
