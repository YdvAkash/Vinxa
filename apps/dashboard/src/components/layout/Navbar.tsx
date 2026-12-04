import React, { useState, useEffect, useRef } from 'react';
import { AuthUser, Meeting, SearchResultItem } from '../../types';
import { api } from '../../services/api';
import {
  LogOut,
  Search,
  X,
  Menu,
  FileText,
  Quote,
  ArrowRight,
  Bell,
  ChevronDown,
  Sparkles,
  CheckCircle2
} from 'lucide-react';
import { VinxaCoastalEmblem } from '../ui/CoastalArtwork';

interface NavbarProps {
  onSearch?: (query: string) => void;
  user?: AuthUser | null;
  onLogout?: () => void;
  meetings?: Meeting[];
  onSelectMeetingResult?: (meetingId: string, segmentId?: string) => void;
  onToggleMobileMenu?: () => void;
  mobileMenuOpen?: boolean;
}

export const Navbar: React.FC<NavbarProps> = ({
  onSearch,
  user,
  onLogout,
  meetings = [],
  onSelectMeetingResult,
  onToggleMobileMenu,
  mobileMenuOpen
}) => {
  const [query, setQuery] = useState('');
  const [transcriptResults, setTranscriptResults] = useState<SearchResultItem[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);

  const searchContainerRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const initials = user?.email ? user.email.substring(0, 2).toUpperCase() : 'AY';

  // Keyboard shortcut Cmd+K / Ctrl+K to focus global search
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        inputRef.current?.focus();
        setDropdownOpen(true);
      } else if (e.key === 'Escape') {
        setDropdownOpen(false);
        setNotifOpen(false);
        setUserMenuOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Close popovers when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setUserMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Debounced full-text search across Neon PostgreSQL transcripts
  useEffect(() => {
    onSearch?.(query);
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setTranscriptResults([]);
      setIsSearching(false);
      return;
    }

    setIsSearching(true);
    const timer = setTimeout(async () => {
      try {
        const res = await api.search(trimmed);
        setTranscriptResults(Array.isArray(res) ? res.slice(0, 6) : []);
      } catch {
        setTranscriptResults([]);
      } finally {
        setIsSearching(false);
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [query]);

  const matchedMeetings =
    query.trim().length >= 2
      ? meetings
          .filter(
            (m) =>
              m.title.toLowerCase().includes(query.toLowerCase()) ||
              m.platform.toLowerCase().includes(query.toLowerCase())
          )
          .slice(0, 4)
      : [];

  const formatTime = (ms: number) => {
    const totalSec = Math.floor((ms || 0) / 1000);
    const m = Math.floor(totalSec / 60);
    const s = totalSec % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const recentAnalyzed = meetings.slice(0, 4);

  return (
    <header className="h-16 border-b-[1.5px] border-[#232220] bg-[#FAF7F2]/95 backdrop-blur-xs sticky top-0 z-30 px-3 sm:px-6 lg:px-7 flex items-center justify-between gap-2.5 sm:gap-4">
      {/* Left: Mobile Menu Button + Brand on Mobile + Wide Hand-Inked Search Bar */}
      <div className="flex items-center gap-2 sm:gap-3 flex-1 min-w-0 max-w-xl">
        {onToggleMobileMenu && (
          <button
            type="button"
            onClick={onToggleMobileMenu}
            aria-label="Toggle navigation menu"
            className="lg:hidden p-2 rounded-xl text-[#232220] hover:bg-[#E5DEC9] border border-[#232220] transition shrink-0 cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        )}

        <div className="flex lg:hidden items-center space-x-1.5 shrink-0">
          <VinxaCoastalEmblem size={30} />
          <span className="hidden xs:inline font-display font-black text-base tracking-tight text-[#232220]">
            Vinxa
          </span>
        </div>

        <div ref={searchContainerRef} className="flex-1 min-w-0 relative">
          <div className="relative">
            <Search className="w-4 h-4 text-[#57534E] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onFocus={() => setDropdownOpen(true)}
              onChange={(e) => {
                setQuery(e.target.value);
                setDropdownOpen(true);
              }}
              placeholder="Search across transcripts, decisions & tasks..."
              aria-label="Search meetings and transcripts"
              className="w-full vx-sketch-input pl-9 pr-8 sm:pr-16 py-2 text-xs sm:text-[13px] font-semibold"
            />
            {query ? (
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  onSearch?.('');
                  setTranscriptResults([]);
                }}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#57534E] hover:text-[#232220] p-0.5"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            ) : (
              <span className="hidden sm:inline-block absolute right-3 top-1/2 -translate-y-1/2 px-2 py-0.5 rounded bg-[#FAF7F2] text-[10px] font-mono font-extrabold text-[#232220] border border-[#232220] pointer-events-none">
                ⌘ K
              </span>
            )}
          </div>

          {/* Search Results Sketchbook Popover */}
          {dropdownOpen && query.trim().length >= 2 && (
            <div className="fixed sm:absolute left-3 right-3 sm:left-0 sm:right-0 top-16 sm:top-auto sm:mt-2 vx-sketch-card overflow-hidden z-50 max-h-[70vh] sm:max-h-[420px] overflow-y-auto divide-y divide-[#232220]/15">
              {matchedMeetings.length > 0 && (
                <div className="p-3 space-y-1">
                  <div className="text-[11px] font-hand uppercase tracking-wider text-[#57534E] px-2">
                    Matching Meetings ({matchedMeetings.length})
                  </div>
                  {matchedMeetings.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => {
                        onSelectMeetingResult?.(m.id);
                        setDropdownOpen(false);
                      }}
                      className="w-full text-left px-3 py-2 rounded-xl hover:bg-[#E5DEC9]/75 flex items-center justify-between gap-2 transition group cursor-pointer"
                    >
                      <div className="flex items-center space-x-2.5 min-w-0">
                        <FileText className="w-4 h-4 text-[#3B7A9E] shrink-0" />
                        <div className="truncate">
                          <p className="text-xs font-extrabold text-[#232220] truncate">
                            {m.title}
                          </p>
                          <p className="text-[10px] text-[#57534E]">
                            {m.platform.replace('_', ' ')} ·{' '}
                            {new Date(m.createdAt).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                      <ArrowRight className="w-3.5 h-3.5 text-[#57534E] group-hover:text-[#232220] shrink-0" />
                    </button>
                  ))}
                </div>
              )}

              <div className="p-3 space-y-1">
                <div className="text-[11px] font-hand uppercase tracking-wider text-[#57534E] px-2 flex items-center justify-between">
                  <span>Spoken Transcript Matches</span>
                  {isSearching && (
                    <span className="text-[#3B7A9E] font-bold animate-pulse">
                      Searching journal...
                    </span>
                  )}
                </div>

                {transcriptResults.length === 0 && !isSearching ? (
                  <div className="px-3 py-4 text-center text-xs text-[#57534E]">
                    {matchedMeetings.length === 0
                      ? `No meetings or transcript quotes found for "${query}".`
                      : 'No exact transcript quotes matched.'}
                  </div>
                ) : (
                  transcriptResults.map((item) => (
                    <button
                      key={item.segmentId}
                      type="button"
                      onClick={() => {
                        onSelectMeetingResult?.(item.meetingId, item.segmentId);
                        setDropdownOpen(false);
                      }}
                      className="w-full text-left px-3 py-2.5 rounded-xl hover:bg-[#E5DEC9]/75 space-y-1 transition group cursor-pointer"
                    >
                      <div className="flex items-center justify-between text-[10px] text-[#3B7A9E] font-extrabold gap-2">
                        <span className="truncate">{item.meetingTitle}</span>
                        <span className="font-mono px-1.5 py-0.5 rounded bg-[#7C93A6] text-[#FAF7F2] shrink-0">
                          {formatTime(item.startMs)}
                        </span>
                      </div>
                      <div className="flex items-start space-x-2">
                        <Quote className="w-3.5 h-3.5 text-[#E2725B] shrink-0 mt-0.5" />
                        <p className="text-xs text-[#232220] line-clamp-2 break-words">
                          "{item.content}"
                        </p>
                      </div>
                    </button>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Right: Extension Synced Pill + Notification Bell + User Profile & Logout */}
      <div className="flex items-center space-x-1.5 sm:space-x-2.5 shrink-0">
        <div
          title="Your workspace is connected with the Vinxa browser extension"
          className="hidden md:flex items-center space-x-2 text-xs font-bold text-[#232220] bg-[#88C9B9]/65 px-3 py-1 rounded-full border-[1.5px] border-[#232220]"
        >
          <span className="w-2 h-2 rounded-full bg-[#232220]" />
          <span>Extension Synced</span>
        </div>

        {/* Notifications Bell Popover */}
        <div ref={notifRef} className="relative">
          <button
            type="button"
            onClick={() => setNotifOpen(!notifOpen)}
            aria-label="Notifications"
            className="relative p-2 rounded-xl text-[#232220] hover:bg-[#E5DEC9] border-[1.5px] border-[#232220] bg-[#FAF7F2] transition cursor-pointer"
          >
            <Bell className="w-4 h-4" />
            <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-[#E2725B] border border-[#232220]" />
          </button>

          {notifOpen && (
            <div className="fixed sm:absolute right-3 left-3 sm:left-auto sm:right-0 top-16 sm:top-auto sm:mt-2 sm:w-80 vx-sketch-card p-3 z-50 space-y-2">
              <div className="flex items-center justify-between px-2 py-1 border-b border-dashed border-[#232220]/25">
                <span className="text-sm font-hand font-bold text-[#232220]">Recent Activity</span>
                <span className="text-[10px] font-extrabold text-[#232220] bg-[#88C9B9] px-2 py-0.5 rounded-full border border-[#232220]">
                  Up to Date
                </span>
              </div>
              {recentAnalyzed.length === 0 ? (
                <p className="text-xs text-[#57534E] text-center py-4">
                  No recent meeting notifications yet.
                </p>
              ) : (
                <div className="space-y-1 max-h-60 overflow-y-auto">
                  {recentAnalyzed.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => {
                        onSelectMeetingResult?.(m.id);
                        setNotifOpen(false);
                      }}
                      className="w-full text-left p-2.5 rounded-xl hover:bg-[#E5DEC9]/75 flex items-start space-x-2.5 transition cursor-pointer"
                    >
                      <CheckCircle2 className="w-4 h-4 text-[#3B7A9E] shrink-0 mt-0.5" />
                      <div className="min-w-0">
                        <p className="text-xs font-extrabold text-[#232220] truncate">{m.title}</p>
                        <p className="text-[11px] text-[#57534E]">
                          {m.status === 'RECORDING'
                            ? 'Live transcription in progress'
                            : `${m.segmentCount ?? 0} spoken turns · Summary ready`}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* User Profile Dropdown */}
        {user && (
          <div ref={userMenuRef} className="relative flex items-center gap-2">
            <button
              type="button"
              onClick={() => setUserMenuOpen(!userMenuOpen)}
              className="flex items-center space-x-1.5 sm:space-x-2 pl-1.5 pr-2.5 py-1 rounded-full bg-[#E5DEC9] hover:bg-[#88C9B9]/45 border-[1.5px] border-[#232220] transition cursor-pointer"
            >
              <div className="w-7 h-7 rounded-full bg-[#7C93A6] border border-[#232220] flex items-center justify-center text-[11px] font-extrabold text-[#FAF7F2]">
                {initials}
              </div>
              <span className="text-xs font-bold text-[#232220] hidden sm:inline max-w-[160px] truncate">
                {user.email}
              </span>
              <ChevronDown className="w-3.5 h-3.5 text-[#232220]" />
            </button>

            {userMenuOpen && (
              <div className="fixed sm:absolute right-3 left-3 sm:left-auto sm:right-0 top-16 sm:top-auto sm:mt-2 sm:w-60 vx-sketch-card p-2 z-50 space-y-1">
                <div className="px-3 py-2 border-b border-dashed border-[#232220]/20">
                  <p className="text-xs font-extrabold text-[#232220] truncate">{user.email}</p>
                  <p className="text-[11px] text-[#3B7A9E] font-bold flex items-center space-x-1 mt-0.5">
                    <Sparkles className="w-3 h-3" />
                    <span>Active Coastal Workspace</span>
                  </p>
                </div>
                {onLogout && (
                  <button
                    type="button"
                    onClick={() => {
                      setUserMenuOpen(false);
                      onLogout();
                    }}
                    className="w-full text-left px-3 py-2 rounded-xl hover:bg-[#E2725B]/20 text-[#E2725B] text-xs font-extrabold flex items-center space-x-2 transition cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Sign Out</span>
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </header>
  );
};
