import React from 'react';
import { Home, Compass, Library, Download, Settings } from 'lucide-react';
import { NavView } from '../Sidebar/Sidebar';

interface BottomNavProps {
  currentView: NavView;
  onNavigate: (view: NavView) => void;
  hasActivePlayer: boolean;
}

export const BottomNav: React.FC<BottomNavProps> = ({
  currentView,
  onNavigate,
  hasActivePlayer,
}) => {
  const isLibraryActive =
    currentView === 'library' ||
    currentView === 'library-liked' ||
    currentView === 'library-playlists' ||
    currentView === 'library-local' ||
    currentView === 'library-history';

  const items: { id: NavView; label: string; icon: React.ComponentType<{ className?: string }>; active: boolean }[] = [
    { id: 'home', label: 'Home', icon: Home, active: currentView === 'home' },
    { id: 'search', label: 'Discover', icon: Compass, active: currentView === 'search' },
    { id: 'library-playlists', label: 'Library', icon: Library, active: isLibraryActive },
    { id: 'downloads', label: 'Offline', icon: Download, active: currentView === 'downloads' },
    { id: 'settings', label: 'Settings', icon: Settings, active: currentView === 'settings' },
  ];

  return (
    <nav
      className={`md:hidden fixed left-0 right-0 z-20 bg-[#1a2e38]/85 backdrop-blur-2xl border-t border-white/15 px-2 py-1 flex items-center justify-around select-none transition-all ${
        hasActivePlayer ? 'bottom-[64px]' : 'bottom-0'
      }`}
    >
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <button
            key={item.id}
            onClick={() => onNavigate(item.id)}
            className={`flex flex-col items-center justify-center py-1.5 px-3 rounded-xl transition min-w-[56px] min-h-[44px] ${
              item.active ? 'text-[#7ee8a8]' : 'text-white/60 hover:text-white'
            }`}
          >
            <Icon className="w-5 h-5 mb-0.5" />
            <span className="text-[10px] font-medium">{item.label}</span>
          </button>
        );
      })}
    </nav>
  );
};
