import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { 
  Building2, 
  Wifi, 
  WifiOff, 
  RotateCw, 
  Eye, 
  EyeOff, 
  Bell, 
  User as UserIcon, 
  LogOut, 
  DollarSign, 
  ShieldCheck, 
  ChevronDown,
  Plus,
  Menu
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useFarm } from '../../context/FarmContext';
import { useCurrency } from '../../context/CurrencyContext';
import { usePrivacyShield } from '../../context/PrivacyShieldContext';
import { useOffline } from '../../context/OfflineContext';

export const Navbar: React.FC<{ onOpenMobileMenu?: () => void }> = ({ onOpenMobileMenu }) => {
  const { user, logout } = useAuth();
  const { farms, currentFarm, setCurrentFarm } = useFarm();
  const { currency, toggleCurrency, exchangeRateUSDToZiG } = useCurrency();
  const { isShieldActive, toggleShield } = usePrivacyShield();
  const { isOnline, pendingSyncCount, syncNow, isSyncing } = useOffline();
  const [showFarmDropdown, setShowFarmDropdown] = useState(false);

  return (
    <header className="h-16 bg-white border-b border-slate-200 px-3 sm:px-6 flex items-center justify-between">
      {/* Left: Mobile Menu Button + Farm Switcher */}
      <div className="flex items-center space-x-2 sm:space-x-3">
        {onOpenMobileMenu && (
          <button
            onClick={onOpenMobileMenu}
            className="lg:hidden p-2 rounded-lg border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
            aria-label="Open navigation menu"
          >
            <Menu className="w-5 h-5" />
          </button>
        )}
        <div className="relative">
          <button
            onClick={() => setShowFarmDropdown(!showFarmDropdown)}
            className="flex items-center space-x-2 px-3 py-1.5 rounded-lg border border-slate-200 hover:border-forest-400 bg-slate-50 transition-colors"
          >
            <Building2 className="w-4 h-4 text-forest-600" />
            <div className="text-left">
              <span className="block text-xs text-slate-500 font-medium">Active Farm</span>
              <span className="block text-sm font-semibold text-slate-800 truncate max-w-[160px] sm:max-w-[220px]">
                {currentFarm ? currentFarm.name : 'Select Farm'}
              </span>
            </div>
            <ChevronDown className="w-4 h-4 text-slate-400" />
          </button>

          {showFarmDropdown && (
            <div className="absolute left-0 mt-2 w-64 bg-white border border-slate-200 rounded-xl shadow-lg py-2 z-50">
              <div className="px-3 py-1 text-xs font-bold text-slate-400 uppercase tracking-wider">
                Your Registered Farms
              </div>
              {farms.map((f) => (
                <button
                  key={f.id}
                  onClick={() => {
                    setCurrentFarm(f);
                    setShowFarmDropdown(false);
                  }}
                  className={`w-full text-left px-3 py-2 text-sm hover:bg-forest-50 flex items-center justify-between ${
                    currentFarm?.id === f.id ? 'bg-forest-50/70 font-semibold text-forest-800' : 'text-slate-700'
                  }`}
                >
                  <span className="truncate">{f.name}</span>
                  <span className="text-xs text-slate-500">{f.total_area_hectares} ha</span>
                </button>
              ))}

              <div className="pt-1.5 mt-1 border-t border-slate-100 px-2">
                <Link
                  to="/farms"
                  onClick={() => setShowFarmDropdown(false)}
                  className="w-full py-1.5 px-2 rounded-lg text-xs font-bold text-forest-700 hover:bg-forest-50 flex items-center space-x-1.5 transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Register Another Farm</span>
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Right Controls */}
      <div className="flex items-center space-x-2 sm:space-x-4">
        {/* Offline / Online Status Indicator */}
        <div className="flex items-center space-x-1.5">
          {isOnline ? (
            <div className="flex items-center space-x-1 px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
              <Wifi className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Online</span>
            </div>
          ) : (
            <div className="flex items-center space-x-1 px-2.5 py-1 rounded-full text-xs font-medium bg-rose-50 text-rose-700 border border-rose-200 animate-pulse">
              <WifiOff className="w-3.5 h-3.5" />
              <span>Offline Mode</span>
            </div>
          )}

          {pendingSyncCount > 0 && (
            <button
              onClick={syncNow}
              disabled={!isOnline || isSyncing}
              className="flex items-center space-x-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200 hover:bg-amber-100 transition-colors disabled:opacity-50"
              title="Click to synchronize offline farm records"
            >
              <RotateCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
              <span>Sync ({pendingSyncCount})</span>
            </button>
          )}
        </div>

        {/* Multi-Currency Toggle */}
        <button
          onClick={toggleCurrency}
          title={`Switch Currency (1 USD = ${exchangeRateUSDToZiG} ZiG)`}
          className="flex items-center space-x-1 px-2.5 py-1.5 rounded-lg border border-slate-200 hover:border-slate-300 bg-slate-50 text-xs font-semibold text-slate-700"
        >
          <DollarSign className="w-3.5 h-3.5 text-forest-600" />
          <span className={currency === 'USD' ? 'text-forest-700 font-bold' : 'text-slate-400'}>USD</span>
          <span className="text-slate-300">/</span>
          <span className={currency === 'ZiG' ? 'text-earth-700 font-bold' : 'text-slate-400'}>ZiG</span>
        </button>

        {/* Privacy Shield Toggle */}
        <button
          onClick={toggleShield}
          title={isShieldActive ? 'Privacy Shield Active (Financials Masked)' : 'Activate Privacy Shield (Mask Financials)'}
          className={`p-2 rounded-lg border transition-colors ${
            isShieldActive
              ? 'bg-amber-100 text-amber-800 border-amber-300'
              : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-slate-300'
          }`}
        >
          {isShieldActive ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
        </button>

        {/* User Role & Logout */}
        <div className="flex items-center pl-2 border-l border-slate-200 space-x-2">
          <div className="hidden md:block text-right">
            <span className="block text-xs font-bold text-slate-800">{user?.full_name}</span>
            <span className="block text-[11px] text-forest-600 capitalize font-medium">
              {user?.role.replace('_', ' ')}
            </span>
          </div>

          <button
            onClick={logout}
            title="Log out"
            className="p-2 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-slate-100 transition-colors"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </header>
  );
};
