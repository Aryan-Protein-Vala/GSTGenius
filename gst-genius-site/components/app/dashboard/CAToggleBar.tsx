import React from 'react';
import { Switch } from '@/components/ui/switch';
import { Bell } from 'lucide-react';

interface CAToggleBarProps {
    isCAMode: boolean;
    setIsCAMode: (mode: boolean) => void;
    notifications: any[];
    showNotifications: boolean;
    setShowNotifications: (show: boolean) => void;
    onClearNotifications: () => void;
    user: any;
}

export function CAToggleBar({
    isCAMode,
    setIsCAMode,
    notifications,
    showNotifications,
    setShowNotifications,
    onClearNotifications,
    user
}: CAToggleBarProps) {
    return (
        <div className="w-full mb-6 bg-gradient-to-r from-purple-50 to-indigo-50 dark:from-purple-950/20 dark:to-indigo-950/20 border border-purple-200 dark:border-purple-800 rounded-lg p-4 shadow-lg">
            <div className="flex items-center justify-between max-w-7xl mx-auto">
                <div className="flex items-center gap-4">
                    <div className="flex items-center gap-3">
                        <span className={`text-sm font-semibold transition-colors ${!isCAMode ? 'text-purple-600 dark:text-purple-400' : 'text-muted-foreground'}`}>
                            Client Mode
                        </span>
                        <Switch
                            checked={isCAMode}
                            onCheckedChange={setIsCAMode}
                            className="data-[state=checked]:bg-gradient-to-r data-[state=checked]:from-purple-600 data-[state=checked]:to-indigo-600"
                        />
                        <span className={`text-sm font-semibold transition-colors ${isCAMode ? 'text-purple-600 dark:text-purple-400' : 'text-muted-foreground'}`}>
                            CA Dashboard
                        </span>
                    </div>
                    <div className="h-6 w-px bg-purple-300 dark:bg-purple-700"></div>
                    <p className="text-xs text-muted-foreground">
                        {isCAMode ? '🎓 Managing clients & viewing their invoices' : '📝 Creating your own invoices'}
                    </p>
                </div>

                {/* Notification Bell - Only show in CA Mode */}
                {isCAMode && (
                    <div className="relative">
                        <button
                            className="relative p-2 hover:bg-purple-100 dark:hover:bg-purple-900/30 rounded-full transition-colors"
                            onClick={() => setShowNotifications(!showNotifications)}
                        >
                            <Bell className="w-5 h-5 text-purple-600 dark:text-purple-400" />
                            {notifications.length > 0 && (
                                <span className="absolute top-0 right-0 w-5 h-5 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center animate-pulse">
                                    {notifications.length}
                                </span>
                            )}
                        </button>

                        {/* Notification Dropdown */}
                        {showNotifications && (
                            <div className="absolute right-0 top-12 w-96 bg-white dark:bg-gray-900 border border-purple-200 dark:border-purple-800 rounded-lg shadow-2xl z-50 max-h-96 overflow-y-auto">
                                <div className="p-4 border-b border-purple-200 dark:border-purple-800">
                                    <div className="flex items-center justify-between">
                                        <h3 className="font-semibold text-sm text-foreground">Client Activity</h3>
                                        {notifications.length > 0 && (
                                            <button
                                                onClick={onClearNotifications}
                                                className="text-xs text-purple-600 hover:text-purple-700 dark:text-purple-400"
                                            >
                                                Clear all
                                            </button>
                                        )}
                                    </div>
                                </div>

                                <div className="divide-y divide-purple-100 dark:divide-purple-900">
                                    {notifications.length === 0 ? (
                                        <div className="p-8 text-center text-sm text-muted-foreground">
                                            <Bell className="w-8 h-8 mx-auto mb-2 opacity-50" />
                                            <p>No new notifications</p>
                                            <p className="text-xs mt-1">You'll be notified when clients create invoices</p>
                                        </div>
                                    ) : (
                                        notifications.map((notif, idx) => (
                                            <div key={idx} className="p-4 hover:bg-purple-50 dark:hover:bg-purple-950/30 transition-colors">
                                                <div className="flex items-start gap-3">
                                                    <div className="w-2 h-2 rounded-full bg-purple-600 mt-2 flex-shrink-0"></div>
                                                    <div className="flex-1 min-w-0">
                                                        <p className="text-sm text-foreground font-medium truncate">
                                                            {notif.clientName}
                                                        </p>
                                                        <p className="text-xs text-muted-foreground mt-0.5">
                                                            Created invoice #{notif.invoiceNumber}
                                                        </p>
                                                        <p className="text-xs text-purple-600 dark:text-purple-400 mt-1">
                                                            {new Date(notif.timestamp).toLocaleString('en-IN', {
                                                                dateStyle: 'medium',
                                                                timeStyle: 'short',
                                                                timeZone: 'Asia/Kolkata'
                                                            })}
                                                        </p>
                                                    </div>
                                                </div>
                                            </div>
                                        ))
                                    )}
                                </div>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}
