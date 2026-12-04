import React from 'react';
import {
  Home,
  Sparkles,
  Radio,
  Calendar,
  BarChart2,
  CheckSquare,
  Settings,
  X
} from 'lucide-react';
import { VinxaCoastalEmblem } from '../ui/CoastalArtwork';

export type NavTab =
  | 'overview'
  | 'copilot'
  | 'live'
  | 'history'
  | 'details'
  | 'action-items'
  | 'settings';

interface SidebarProps {
  currentTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  isRecording?: boolean;
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
  meetingCount?: number;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentTab,
  onSelectTab,
  isRecording,
  mobileOpen = false,
  onCloseMobile,
  meetingCount = 0
}) => {
  const navItems: {
    id: NavTab;
    label: string;
    shortLabel: string;
    icon: React.FC<{ className?: string }>;
    badge?: string;
  }[] = [
    { id: 'overview', label: 'Overview', shortLabel: 'Home', icon: Home },
    { id: 'copilot', label: 'Ask Vinxa AI', shortLabel: 'Ask AI', icon: Sparkles },
    {
      id: 'live',
      label: 'Live Session',
      shortLabel: 'Live',
      icon: Radio,
      badge: isRecording ? 'LIVE' : undefined
    },
    {
      id: 'history',
      label: 'Meetings',
      shortLabel: 'Meetings',
      icon: Calendar,
      badge: meetingCount > 0 ? String(meetingCount) : undefined
    },
    { id: 'details', label: 'Analysis', shortLabel: 'Analysis', icon: BarChart2 },
    { id: 'action-items', label: 'Action Items', shortLabel: 'Tasks', icon: CheckSquare },
    { id: 'settings', label: 'Settings & Privacy', shortLabel: 'Settings', icon: Settings }
  ];

  const mobileBottomItems = navItems.filter((item) =>
    ['overview', 'live', 'history', 'action-items', 'copilot'].includes(item.id)
  );

  const handleSelect = (id: NavTab) => {
    onSelectTab(id);
    onCloseMobile?.();
  };

  const sidebarContent = (showCloseButton = false) => (
    <div className="h-full flex flex-col justify-between p-4 bg-[#FAF7F2] select-none overflow-y-auto">
      <div className="space-y-6">
        {/* Top Coastal Sketchbook Brand Row */}
        <div className="flex items-center justify-between px-1.5 pt-1 pb-3 border-b border-dashed border-[#232220]/25">
          <div className="flex items-center space-x-2.5 min-w-0">
            <VinxaCoastalEmblem size={38} />
            <div className="min-w-0">
              <div className="flex items-center space-x-2">
                <span className="font-display font-black text-xl tracking-tight text-[#232220]">
                  Vinxa
                </span>
                <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-[#88C9B9] text-[#232220] border border-[#232220]">
                  Live
                </span>
              </div>
              <p className="text-[11px] font-hand text-[#57534E] leading-none mt-0.5">
                Coastal Field Journal
              </p>
            </div>
          </div>
          {showCloseButton && onCloseMobile && (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close navigation drawer"
              className="p-1.5 rounded-lg text-[#232220] hover:bg-[#E5DEC9] border border-[#232220] transition cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Navigation List */}
        <nav className="space-y-1.5" aria-label="Main Navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = currentTab === item.id;
            const isLiveBadge = item.badge === 'LIVE';

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-[15px] font-hand transition cursor-pointer ${
                  active
                    ? 'bg-[#88C9B9] text-[#232220] border-[1.5px] border-[#232220] shadow-[2px_2.5px_0px_rgba(35,34,32,0.18)] font-bold'
                    : 'text-[#57534E] hover:text-[#232220] hover:bg-[#E5DEC9]/65 border-[1.5px] border-transparent'
                }`}
              >
                <div className="flex items-center space-x-3 min-w-0">
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      active ? 'text-[#232220]' : 'text-[#57534E]'
                    }`}
                  />
                  <span className="truncate tracking-wide">{item.label}</span>
                </div>

                {isLiveBadge ? (
                  <span className="flex items-center space-x-1.5 px-2 py-0.5 rounded-full bg-[#E2725B] text-[#FAF7F2] border border-[#232220] font-sans text-[10px] font-extrabold shrink-0">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#FAF7F2] animate-ping" />
                    <span>LIVE</span>
                  </span>
                ) : item.badge ? (
                  <span
                    className={`px-2 py-0.5 rounded-full font-sans text-[10px] font-extrabold border border-[#232220] shrink-0 ${
                      active ? 'bg-[#FAF7F2] text-[#232220]' : 'bg-[#E5DEC9] text-[#232220]'
                    }`}
                  >
                    {item.badge}
                  </span>
                ) : null}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom Chrome Extension Status Card (matches approved Screen 4-8 sidebar) */}
      <div className="mt-6 p-3 rounded-xl bg-[#E5DEC9]/75 border-[1.5px] border-[#232220] space-y-1">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-extrabold text-[#232220] flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-[#3B7A9E]" />
            Chrome Extension
          </span>
          <span className="text-[9px] font-extrabold px-1.5 py-0.5 rounded bg-[#FAF7F2] border border-[#232220] text-[#232220]">
            MV3
          </span>
        </div>
        <p className="text-[11px] text-[#57534E] leading-snug">
          Ready for Google Meet, MS Teams &amp; Zoom Web capture.
        </p>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Persistent Sketchbook Sidebar */}
      <aside className="hidden lg:block w-64 border-r-[1.5px] border-[#232220] bg-[#FAF7F2] shrink-0 relative z-20">
        {sidebarContent(false)}
      </aside>

      {/* Mobile & Tablet Slide-Over Navigation Drawer */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-[#232220]/45 backdrop-blur-xs"
            onClick={onCloseMobile}
          />
          <aside className="relative w-72 max-w-[85vw] bg-[#FAF7F2] border-r-2 border-[#232220] h-full z-10 shadow-2xl">
            {sidebarContent(true)}
          </aside>
        </div>
      )}

      {/* Mobile & Tablet Bottom Quick Navigation Bar */}
      <nav
        aria-label="Mobile quick navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#FAF7F2] border-t-[1.5px] border-[#232220] px-2 py-1.5 flex items-center justify-around shadow-lg"
      >
        {mobileBottomItems.map((item) => {
          const Icon = item.icon;
          const active = currentTab === item.id;
          const isLiveBadge = item.badge === 'LIVE';
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelect(item.id)}
              className={`relative flex flex-col items-center justify-center py-1.5 px-2.5 rounded-xl min-w-[56px] transition cursor-pointer ${
                active
                  ? 'text-[#232220] bg-[#88C9B9] border border-[#232220] font-bold'
                  : 'text-[#57534E] hover:text-[#232220] font-semibold'
              }`}
            >
              <div className="relative">
                <Icon className={`w-4 h-4 ${active ? 'text-[#232220]' : 'text-[#57534E]'}`} />
                {isLiveBadge && (
                  <span className="absolute -top-1 -right-1.5 w-2 h-2 rounded-full bg-[#E2725B] animate-ping" />
                )}
              </div>
              <span className="text-[10px] mt-1 leading-none truncate">{item.shortLabel}</span>
            </button>
          );
        })}
      </nav>
    </>
  );
};
