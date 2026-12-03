import React from 'react';
import { NavLink } from 'react-router-dom';
import { 
  LayoutDashboard, 
  MapPin, 
  Globe2, 
  Sprout, 
  Layers, 
  ScanLine, 
  Beef, 
  Package, 
  Warehouse, 
  Tractor, 
  Users, 
  CheckSquare, 
  QrCode, 
  ShoppingBag, 
  Receipt, 
  TrendingUp, 
  Bot, 
  BrainCircuit, 
  CloudRain, 
  Landmark, 
  BookOpen, 
  MessagesSquare, 
  HelpCircle, 
  BarChart3,
  X
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useOffline } from '../../context/OfflineContext';

interface NavItem {
  name: string;
  to: string;
  icon: any;
  badge?: string;
  badgeColor?: string;
  requireFinance?: boolean;
}

interface NavSection {
  title: string;
  items: NavItem[];
}

export const Sidebar: React.FC<{ onNavigate?: () => void }> = ({ onNavigate }) => {
  const { canViewFinances } = useAuth();
  const { isOnline } = useOffline();

  const sections: NavSection[] = [
    {
      title: 'Command Centre',
      items: [
        { name: 'Dashboard', to: '/', icon: LayoutDashboard },
        { name: 'Chief Farm Manager', to: '/chief-manager', icon: Bot, badge: 'AI Proactive', badgeColor: 'bg-emerald-500' },
        { name: 'DeepSeek AI Assistant', to: '/ai-assistant', icon: BrainCircuit, badge: 'Voice', badgeColor: 'bg-forest-600' }
      ]
    },
    {
      title: 'Agronomy & GIS',
      items: [
        { name: 'Farms & Parcels', to: '/farms', icon: MapPin },
        { name: 'GIS & Satellite Map', to: '/gis-map', icon: Globe2, badge: 'NDVI', badgeColor: 'bg-blue-600' },
        { name: 'Crop Cycles & Calendar', to: '/crops', icon: Sprout },
        { name: 'AI Disease Detection', to: '/disease-scanner', icon: ScanLine, badge: 'Vision', badgeColor: 'bg-amber-500' },
        { name: 'Soil Management', to: '/soil', icon: Layers },
        { name: 'Livestock Management', to: '/livestock', icon: Beef }
      ]
    },
    {
      title: 'Operations & Fleet',
      items: [
        { name: 'Farm Tasks', to: '/tasks', icon: CheckSquare },
        { name: 'Harvests & Traceability', to: '/harvests', icon: QrCode, badge: 'QR Batch', badgeColor: 'bg-indigo-600' },
        { name: 'Inventory & Supplies', to: '/inventory', icon: Package },
        { name: 'Warehouses & Silos', to: '/warehouses', icon: Warehouse },
        { name: 'Machinery & Equipment', to: '/machinery', icon: Tractor },
        { name: 'Labour & Workforce', to: '/labour', icon: Users }
      ]
    },
    {
      title: 'Business & Intelligence',
      items: [
        { name: 'Sales & Customers', to: '/sales', icon: ShoppingBag, requireFinance: true },
        { name: 'Financial Management', to: '/finance', icon: Receipt, requireFinance: true },
        { name: 'Market Intelligence', to: '/markets', icon: TrendingUp },
        { name: 'Weather & Irrigation', to: '/weather', icon: CloudRain },
        { name: 'Zimbabwe Agritex Hub', to: '/zimbabwe', icon: Landmark, badge: 'Tobacco/GMB', badgeColor: 'bg-amber-600' }
      ]
    },
    {
      title: 'Community & Reports',
      items: [
        { name: 'Learning Centre', to: '/learning', icon: BookOpen },
        { name: 'Farmer Community', to: '/community', icon: MessagesSquare },
        { name: 'Expert Consultations', to: '/consultations', icon: HelpCircle },
        { name: 'Reports & Analytics', to: '/reports', icon: BarChart3, requireFinance: true }
      ]
    }
  ];

  return (
    <aside className="w-64 bg-slate-900 text-slate-300 flex flex-col h-screen sticky top-0 overflow-y-auto border-r border-slate-800">
      {/* Brand Header */}
      <div className="h-16 flex items-center justify-between px-6 border-b border-slate-800/80 bg-slate-950/60 flex-shrink-0">
        <div className="flex items-center space-x-2.5">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-forest-600 to-emerald-400 flex items-center justify-center text-white shadow-md shadow-forest-900/50">
            <Sprout className="w-5 h-5" />
          </div>
          <div>
            <span className="font-extrabold text-base tracking-tight text-white block">
              AgriSense <span className="text-emerald-400 text-xs font-semibold px-1.5 py-0.5 rounded bg-emerald-950/80 border border-emerald-800/60 ml-1">AI</span>
            </span>
            <span className="text-[10px] text-slate-400 block tracking-wider uppercase font-semibold">
              Digital Farm OS
            </span>
          </div>
        </div>
        {onNavigate && (
          <button
            onClick={onNavigate}
            className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
            aria-label="Close navigation menu"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Nav Menu Items */}
      <nav className="flex-1 py-4 px-3 space-y-6">
        {sections.map((section, idx) => {
          const visibleItems = section.items.filter(item => !item.requireFinance || canViewFinances);
          if (visibleItems.length === 0) return null;

          return (
            <div key={idx} className="space-y-1">
              <h3 className="px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                {section.title}
              </h3>
              {visibleItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  onClick={onNavigate}
                  className={({ isActive }) =>
                    `flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium transition-all ${
                      isActive
                        ? 'bg-forest-600 text-white font-semibold shadow-sm shadow-forest-950'
                        : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
                    }`
                  }
                >
                  <div className="flex items-center space-x-2.5 truncate">
                    <item.icon className="w-4 h-4 flex-shrink-0" />
                    <span className="truncate">{item.name}</span>
                  </div>

                  {item.badge && (
                    <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded text-white ${item.badgeColor || 'bg-slate-700'}`}>
                      {item.badge}
                    </span>
                  )}
                </NavLink>
              ))}
            </div>
          );
        })}
      </nav>

      {/* Footer Info */}
      <div className="p-3 bg-slate-950/80 border-t border-slate-800 text-[11px] text-slate-400 flex items-center justify-between flex-shrink-0">
        <span>AgriSense v1.0 • PWA</span>
        {isOnline ? (
          <span className="text-emerald-400 flex items-center space-x-1">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
            <span>Online</span>
          </span>
        ) : (
          <span className="text-amber-400 flex items-center space-x-1">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-400"></span>
            <span>Offline</span>
          </span>
        )}
      </div>
    </aside>
  );
};
