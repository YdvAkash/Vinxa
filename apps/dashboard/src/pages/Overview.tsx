import React, { useState } from 'react';
import { Meeting } from '../types';
import { StatusBadge } from '../components/ui/StatusBadge';
import { PlatformIcon } from '../components/ui/PlatformBadge';
import meetIconUrl from '../assets/meet_icon.png';
import teamsIconUrl from '../assets/teams_icon.png';
import zoomIconUrl from '../assets/zoom_icon.png';
import {
  Play,
  Plus,
  Sparkles,
  Calendar,
  Users,
  ExternalLink,
  MoreVertical,
  Trash2,
  ArrowUpRight,
  Link2,
  Check
} from 'lucide-react';
import { api } from '../services/api';
import { EmptyBeachChairIllustration } from '../components/ui/CoastalArtwork';

interface OverviewProps {
  meetings: Meeting[];
  onSelectMeeting: (meeting: Meeting) => void;
  onGoToLive: () => void;
  onGoToCopilot?: (initialQuestion?: string) => void;
  onCreateMeeting: (title: string, platform: string, url: string) => Promise<void>;
  onDeleteMeeting?: (meetingId: string) => void;
}

export const Overview: React.FC<OverviewProps> = ({
  meetings,
  onSelectMeeting,
  onGoToLive,
  onGoToCopilot,
  onCreateMeeting,
  onDeleteMeeting
}) => {
  const [showModal, setShowModal] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newPlatform, setNewPlatform] = useState('GOOGLE_MEET');
  const [newUrl, setNewUrl] = useState('');
  const [creating, setCreating] = useState(false);
  const [platformFilter, setPlatformFilter] = useState<string>('ALL');
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [sharingId, setSharingId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleQuickShareLink = async (e: React.MouseEvent, meeting: Meeting) => {
    e.stopPropagation();
    setSharingId(meeting.id);
    try {
      const updated = await api.enablePublicShare(meeting.id);
      if (updated.shareToken) {
        const shareUrl = `${window.location.origin}/?share=${updated.shareToken}`;
        await navigator.clipboard.writeText(shareUrl);
        setCopiedId(meeting.id);
        setTimeout(() => setCopiedId((prev) => (prev === meeting.id ? null : prev)), 2500);
      }
    } catch (err) {
      console.error('Quick share failed:', err);
    } finally {
      setSharingId(null);
    }
  };

  const activeMeeting = meetings.find((m) => m.status === 'RECORDING');
  const completedMeetings = meetings.filter(
    (m) => m.status === 'ANALYSIS_COMPLETED' || m.status === 'COMPLETED'
  );
  const totalDecisions = meetings.reduce(
    (acc, m) => acc + (m.decisionCount ?? m.summary?.decisions?.length ?? 0),
    0
  );
  const totalActionItems = meetings.reduce(
    (acc, m) => acc + (m.actionItemCount ?? m.summary?.actionItems?.length ?? 0),
    0
  );
  const totalTranscriptTurns = meetings.reduce((acc, m) => acc + (m.segmentCount ?? 0), 0);

  const filteredByPlatform =
    platformFilter === 'ALL'
      ? meetings
      : meetings.filter((m) => m.platform === platformFilter);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    try {
      await onCreateMeeting(newTitle.trim(), newPlatform, newUrl.trim());
      setShowModal(false);
      setNewTitle('');
      setNewUrl('');
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* =====================================================================
          COASTAL SCRAPBOOK HERO BANNER (matches approved Screen 4)
          ===================================================================== */}
      <div className="vx-sketch-card p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6 overflow-hidden">
        <div className="space-y-3.5 max-w-xl relative z-10">
          <span className="vx-tape-tag uppercase tracking-widest">AI MEETING INTELLIGENCE</span>
          <h1 className="text-2xl sm:text-3xl lg:text-[36px] font-display font-black text-[#232220] tracking-tight leading-[1.15]">
            Turn every meeting into{' '}
            <span className="underline decoration-[#E2725B] decoration-wavy underline-offset-4">
              actionable
            </span>{' '}
            knowledge.
          </h1>
          <p className="text-[#57534E] text-xs sm:text-sm leading-relaxed font-semibold">
            Real-time captions, multi-language translation, AI summaries, key decisions and Jira action items — captured cleanly in your coastal field journal.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={onGoToLive}
              className="vx-torn-btn vx-torn-coral"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>{activeMeeting ? 'Live Session Active' : 'Open Live Monitor'}</span>
            </button>

            <button
              type="button"
              onClick={() => setShowModal(true)}
              className="vx-torn-btn vx-torn-sea"
            >
              <Plus className="w-4 h-4" />
              <span>New Session</span>
            </button>

            {onGoToCopilot && (
              <button
                type="button"
                onClick={() => onGoToCopilot()}
                className="vx-torn-btn vx-torn-sky"
              >
                <Sparkles className="w-4 h-4" />
                <span>Ask Vinxa AI</span>
              </button>
            )}
          </div>
        </div>

        {/* Right Side: Hand-Illustrated Coastal Sun, Seagulls & Soundwave Sketch */}
        <div className="hidden md:flex items-center justify-center relative w-72 h-40 shrink-0 select-none">
          <svg viewBox="0 0 260 150" fill="none" className="w-full h-full">
            {/* Rising Sun */}
            <circle cx="195" cy="44" r="21" fill="#E2725B" fillOpacity="0.32" stroke="#232220" strokeWidth="1.8" strokeDasharray="5 4" />
            <path
              d="M195 14V20M195 68V74M165 44H171M219 44H225M174 23L178 27M212 61L216 65M216 23L212 27M178 61L174 65"
              stroke="#232220"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
            {/* Seagulls */}
            <path d="M98 34C102 30 106 30.5 109 34C112 30.5 116 30 120 34" stroke="#232220" strokeWidth="1.8" strokeLinecap="round" />
            <path d="M132 25C135 22.5 138 23 140 25C142 23 145 22.5 148 25" stroke="#232220" strokeWidth="1.5" strokeLinecap="round" />
            {/* Soundwave Ocean Peaks */}
            <path
              d="M36 96H68L82 62L96 116L112 48L128 112L142 74L156 102L170 84L184 96H226"
              stroke="#3B7A9E"
              strokeWidth="2.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {/* Gentle Shoreline Waves */}
            <path
              d="M44 126C64 118 84 134 106 126C128 118 148 134 170 126C192 118 208 130 222 125"
              stroke="#232220"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </svg>
        </div>
      </div>

      {/* =====================================================================
          4 HAND-INKED KPI METRIC CARDS WITH WAVE SPARKLINES
          ===================================================================== */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 vx-sketch-card flex flex-col justify-between gap-3">
          <div className="flex items-start justify-between">
            <div>
              <div className="text-xs font-hand text-[#57534E] uppercase tracking-wider">
                Total Meetings
              </div>
              <div className="text-3xl font-display font-black text-[#232220] mt-0.5">
                {meetings.length}
              </div>
            </div>
            <svg className="w-20 h-9 text-[#3B7A9E] shrink-0" viewBox="0 0 80 36" fill="none">
              <path
                d="M2 28C14 28 18 18 28 20C38 22 44 30 54 18C64 6 70 10 78 6"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
            </svg>
          </div>
          <div className="pt-2 vx-dashed-rule text-xs text-[#57534E] font-semibold">
            <strong className="text-[#3B7A9E]">{completedMeetings.length} analyzed</strong> this month
          </div>
        </div>

        <div className="p-5 vx-sketch-card flex flex-col justify-between gap-3">
          <div className="flex items-start justify-between">
            <div>
              <div className="text-xs font-hand text-[#57534E] uppercase tracking-wider">
                Confirmed Decisions
              </div>
              <div className="text-3xl font-display font-black text-[#232220] mt-0.5">
                {totalDecisions}
              </div>
            </div>
            <svg className="w-20 h-9 text-[#88C9B9] shrink-0" viewBox="0 0 80 36" fill="none">
              <path
                d="M2 30C16 26 22 24 34 22C46 20 54 10 66 12C72 13 75 8 78 5"
                stroke="currentColor"
                strokeWidth="2.8"
                strokeLinecap="round"
              />
            </svg>
          </div>
          <div className="pt-2 vx-dashed-rule text-xs text-[#57534E] font-semibold">
            <strong className="text-[#232220]">100%</strong> evidence-linked
          </div>
        </div>

        <div className="p-5 vx-sketch-card flex flex-col justify-between gap-3">
          <div className="flex items-start justify-between">
            <div>
              <div className="text-xs font-hand text-[#57534E] uppercase tracking-wider">
                Action Items
              </div>
              <div className="text-3xl font-display font-black text-[#232220] mt-0.5">
                {totalActionItems}
              </div>
            </div>
            <svg className="w-20 h-9 text-[#E2725B] shrink-0" viewBox="0 0 80 36" fill="none">
              <path
                d="M2 26C14 28 24 16 36 20C48 24 56 12 68 14C73 15 76 8 78 6"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
            </svg>
          </div>
          <div className="pt-2 vx-dashed-rule text-xs text-[#57534E] font-semibold">
            <strong className="text-[#E2725B]">Tracked</strong> with Jira owners
          </div>
        </div>

        <div className="p-5 vx-sketch-card flex flex-col justify-between gap-3">
          <div className="flex items-start justify-between">
            <div>
              <div className="text-xs font-hand text-[#57534E] uppercase tracking-wider">
                Spoken Turns
              </div>
              <div className="text-3xl font-display font-black text-[#232220] mt-0.5">
                {totalTranscriptTurns}
              </div>
            </div>
            <svg className="w-20 h-9 text-[#7C93A6] shrink-0" viewBox="0 0 80 36" fill="none">
              <path
                d="M2 29C15 24 25 28 38 18C51 8 60 18 70 10C74 7 76 6 78 5"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
            </svg>
          </div>
          <div className="pt-2 vx-dashed-rule text-xs text-[#57534E] font-semibold">
            <strong className="text-[#3B7A9E]">Searchable</strong> across workspace
          </div>
        </div>
      </div>

      {/* =====================================================================
          RECENT MEETING SESSIONS + COASTAL EMPTY STATE MOTIF
          ===================================================================== */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-display font-black text-[#232220]">
              Recent Meetings
            </h2>
            <p className="text-xs text-[#57534E]">
              Automatically named from your meeting discussion and diarized by speaker.
            </p>
          </div>

          {/* Hand-Inked Platform Filter Pills */}
          <div className="flex flex-wrap items-center gap-1.5 self-start sm:self-center">
            {[
              { id: 'ALL', label: 'All', icon: null },
              { id: 'GOOGLE_MEET', label: 'Google Meet', icon: meetIconUrl },
              { id: 'MICROSOFT_TEAMS', label: 'MS Teams', icon: teamsIconUrl },
              { id: 'ZOOM', label: 'Zoom', icon: zoomIconUrl }
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setPlatformFilter(tab.id)}
                className={`px-3 py-1.5 rounded-full text-xs font-bold border-[1.5px] border-[#232220] transition flex items-center space-x-1.5 cursor-pointer ${
                  platformFilter === tab.id
                    ? 'bg-[#88C9B9] text-[#232220] shadow-[1.5px_2px_0px_rgba(35,34,32,0.2)]'
                    : 'bg-[#FAF7F2] text-[#57534E] hover:text-[#232220] hover:bg-[#E5DEC9]'
                }`}
              >
                {tab.icon && (
                  <img
                    src={tab.icon}
                    alt={tab.label}
                    className="w-3.5 h-3.5 object-contain shrink-0"
                  />
                )}
                <span>{tab.label}</span>
              </button>
            ))}
          </div>
        </div>

        {filteredByPlatform.length === 0 ? (
          <div className="p-10 text-center vx-sketch-card space-y-3">
            <EmptyBeachChairIllustration className="w-48 h-40" />
            <p className="text-xl font-hand font-bold text-[#232220]">
              {platformFilter === 'ALL'
                ? 'No sessions saved yet. Grab some memories! 🌊'
                : `No ${platformFilter.replace('_', ' ')} Sessions Found`}
            </p>
            <p className="text-xs text-[#57534E] max-w-md mx-auto">
              Join a Google Meet, Microsoft Teams, or Zoom call and click the Vinxa Live extension icon to capture live captions and generate AI summaries.
            </p>
            <div className="flex justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowModal(true)}
                className="vx-torn-btn vx-torn-sea"
              >
                + New Session
              </button>
              {platformFilter !== 'ALL' && (
                <button
                  type="button"
                  onClick={() => setPlatformFilter('ALL')}
                  className="vx-ink-btn"
                >
                  Show All
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
            <div className="lg:col-span-2 space-y-3.5">
              {filteredByPlatform.map((meeting) => {
                const dateStr = new Date(meeting.createdAt).toLocaleDateString(undefined, {
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric'
                });
                const timeStr = new Date(meeting.createdAt).toLocaleTimeString([], {
                  hour: '2-digit',
                  minute: '2-digit'
                });
                const turns = meeting.segmentCount ?? 0;
                const speakers = meeting.participantCount ?? 1;

                return (
                  <div
                    key={meeting.id}
                    onClick={() => onSelectMeeting(meeting)}
                    className="p-4 sm:p-5 vx-sketch-card vx-sketch-card-hover flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-pointer group"
                  >
                    <div className="flex items-start sm:items-center space-x-3.5 min-w-0">
                      <PlatformIcon platform={meeting.platform} className="w-10 h-10" />
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <StatusBadge status={meeting.status} />
                          {turns > 0 && (
                            <span className="px-2 py-0.5 rounded-full bg-[#7C93A6] text-[#FAF7F2] border border-[#232220] text-[10px] font-mono font-bold">
                              {turns} turns
                            </span>
                          )}
                        </div>
                        <h3 className="text-sm sm:text-base font-extrabold text-[#232220] group-hover:text-[#3B7A9E] truncate transition">
                          {meeting.title}
                        </h3>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-[#57534E]">
                          <span className="inline-flex items-center space-x-1">
                            <Calendar className="w-3 h-3" />
                            <span>{dateStr}</span>
                          </span>
                          <span>·</span>
                          <span>{timeStr}</span>
                          <span>·</span>
                          <span className="inline-flex items-center space-x-1">
                            <Users className="w-3 h-3" />
                            <span>
                              {speakers} {speakers === 1 ? 'speaker' : 'speakers'}
                            </span>
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Action Icons */}
                    <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
                      <button
                        type="button"
                        onClick={(e) => handleQuickShareLink(e, meeting)}
                        title="Copy Public Share Link"
                        className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold flex items-center space-x-1 border-[1.5px] border-[#232220] transition cursor-pointer ${
                          copiedId === meeting.id
                            ? 'bg-[#88C9B9] text-[#232220]'
                            : 'bg-[#FAF7F2] hover:bg-[#E5DEC9] text-[#232220]'
                        }`}
                      >
                        {copiedId === meeting.id ? (
                          <>
                            <Check className="w-3 h-3" />
                            <span>Copied!</span>
                          </>
                        ) : (
                          <>
                            <Link2 className="w-3 h-3" />
                            <span>{sharingId === meeting.id ? '...' : 'Share'}</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectMeeting(meeting);
                        }}
                        title="Open Full Analysis"
                        className="p-2 rounded-lg border-[1.5px] border-[#232220] bg-[#FAF7F2] hover:bg-[#E5DEC9] text-[#232220] transition cursor-pointer"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </button>

                      {onDeleteMeeting && (
                        <div className="relative">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setOpenMenuId(openMenuId === meeting.id ? null : meeting.id);
                            }}
                            title="More actions"
                            className="p-2 rounded-lg border-[1.5px] border-[#232220] bg-[#FAF7F2] hover:bg-[#E5DEC9] text-[#232220] transition cursor-pointer"
                          >
                            <MoreVertical className="w-3.5 h-3.5" />
                          </button>

                          {openMenuId === meeting.id && (
                            <div
                              onClick={(e) => e.stopPropagation()}
                              className="absolute right-0 mt-1.5 w-44 vx-sketch-card py-1.5 z-30"
                            >
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenMenuId(null);
                                  onSelectMeeting(meeting);
                                }}
                                className="w-full text-left px-3 py-2 text-xs font-bold text-[#232220] hover:bg-[#E5DEC9] flex items-center space-x-2 cursor-pointer"
                              >
                                <ArrowUpRight className="w-3.5 h-3.5 text-[#3B7A9E]" />
                                <span>Open Analysis</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenMenuId(null);
                                  if (window.confirm(`Delete meeting session "${meeting.title}"?`)) {
                                    onDeleteMeeting(meeting.id);
                                  }
                                }}
                                className="w-full text-left px-3 py-2 text-xs font-bold text-[#E2725B] hover:bg-[#E2725B]/15 flex items-center space-x-2 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>Delete Session</span>
                              </button>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Right Coastal Companion Guide Card (matches approved Screen 4) */}
            <div className="p-6 vx-sketch-card text-center space-y-3">
              <EmptyBeachChairIllustration className="w-40 h-32" />
              <h3 className="text-base font-hand font-bold text-[#232220]">
                Start a new session anytime via Chrome Extension
              </h3>
              <p className="text-xs text-[#57534E] leading-relaxed">
                Pin Vinxa Live in your Chrome toolbar to capture live captions, bilingual translations, and Jira decisions in one click.
              </p>
              <button
                type="button"
                onClick={() => setShowModal(true)}
                className="w-full vx-torn-btn vx-torn-ocean-grad text-sm"
              >
                <Plus className="w-4 h-4" />
                <span>Create Manual Session</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Hand-Inked Create Session Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-[#232220]/45 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="vx-sketch-card p-6 w-full max-w-md space-y-4">
            <div className="flex items-center justify-between border-b border-dashed border-[#232220]/25 pb-3">
              <h3 className="font-display font-black text-[#232220] text-lg">
                Create New Meeting Session
              </h3>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="text-[#57534E] hover:text-[#232220] text-sm font-bold px-2 py-0.5 rounded border border-[#232220] cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="text-sm font-hand font-bold text-[#232220] block mb-1.5">
                  Platform
                </label>
                <div className="grid grid-cols-1 xs:grid-cols-3 gap-2">
                  {[
                    { id: 'GOOGLE_MEET', label: 'Google Meet', icon: meetIconUrl },
                    { id: 'MICROSOFT_TEAMS', label: 'MS Teams', icon: teamsIconUrl },
                    { id: 'ZOOM', label: 'Zoom', icon: zoomIconUrl }
                  ].map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setNewPlatform(p.id)}
                      className={`p-2.5 rounded-xl border-[1.5px] border-[#232220] text-xs font-bold flex items-center justify-center space-x-1.5 transition cursor-pointer ${
                        newPlatform === p.id
                          ? 'bg-[#88C9B9] text-[#232220] shadow-[1.5px_2px_0px_rgba(35,34,32,0.18)]'
                          : 'bg-[#E5DEC9]/65 text-[#57534E] hover:bg-[#E5DEC9]'
                      }`}
                    >
                      <img src={p.icon} alt={p.label} className="w-4 h-4 object-contain" />
                      <span>{p.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-sm font-hand font-bold text-[#232220] block mb-1">
                  Meeting Title{' '}
                  <span className="text-[#57534E] font-normal text-xs">
                    (Leave blank for auto code)
                  </span>
                </label>
                <input
                  type="text"
                  placeholder="e.g. Q4 Product Strategy Sync"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="w-full vx-sketch-input px-3.5 py-2.5 text-xs font-semibold"
                />
              </div>

              <div>
                <label className="text-sm font-hand font-bold text-[#232220] block mb-1">
                  Meeting URL or Code (Optional)
                </label>
                <input
                  type="text"
                  placeholder="https://meet.google.com/abc-defg-hij"
                  value={newUrl}
                  onChange={(e) => setNewUrl(e.target.value)}
                  className="w-full vx-sketch-input px-3.5 py-2.5 text-xs font-semibold"
                />
              </div>

              <div className="flex items-center justify-end space-x-2.5 pt-3 border-t border-dashed border-[#232220]/20">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="vx-ink-btn"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="vx-torn-btn vx-torn-coral py-2 px-5"
                >
                  {creating ? 'Creating...' : 'Create Session'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
