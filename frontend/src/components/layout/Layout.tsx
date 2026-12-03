import React, { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { Navbar } from './Navbar';
import { useOffline } from '../../context/OfflineContext';
import { WifiOff } from 'lucide-react';

export const Layout: React.FC = () => {
  const { isOnline, pendingSyncCount } = useOffline();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="flex h-screen bg-slate-50 overflow-hidden">
      {/* Desktop Sidebar */}
      <div className="hidden lg:flex lg:flex-shrink-0 no-print">
        <Sidebar />
      </div>

      {/* Mobile Drawer Sidebar */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex no-print">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative z-10 flex w-64 max-w-[80vw] h-full">
            <Sidebar onNavigate={() => setMobileMenuOpen(false)} />
          </div>
        </div>
      )}

      {/* Main Container */}
      <div className="flex-1 flex flex-col min-w-0 overflow-y-auto">
        <div className="no-print sticky top-0 z-30">
          <Navbar onOpenMobileMenu={() => setMobileMenuOpen(true)} />
        </div>

        {/* Offline Notification Banner */}
        {!isOnline && (
          <div className="no-print bg-amber-500 text-white px-4 py-2 text-xs font-semibold flex items-center justify-between shadow-inner">
            <div className="flex items-center space-x-2">
              <WifiOff className="w-4 h-4 animate-bounce flex-shrink-0" />
              <span>
                You are currently working offline. Cached farm data remains available while connectivity is restored.
              </span>
            </div>
            {pendingSyncCount > 0 && (
              <span className="bg-amber-700 px-2 py-0.5 rounded text-[11px] flex-shrink-0 ml-2">
                {pendingSyncCount} changes queued
              </span>
            )}
          </div>
        )}

        {/* Page Content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
