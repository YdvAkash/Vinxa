import React, { useState, useEffect } from 'react';
import { PublicSharedMeetingData } from '../types';
import { api } from '../services/api';
import { SummaryView } from '../components/meetings/SummaryView';
import { ActionItemsView } from '../components/meetings/ActionItemsView';
import { TranscriptFeed } from '../components/transcript/TranscriptFeed';
import { StatusBadge } from '../components/ui/StatusBadge';
import { PlatformIcon, PlatformBadge } from '../components/ui/PlatformBadge';
import {
  FileText,
  CheckSquare,
  ListOrdered,
  Globe,
  Copy,
  Check,
  AlertCircle,
  ArrowUpRight
} from 'lucide-react';
import { VinxaCoastalEmblem, PalmCornerShadows } from '../components/ui/CoastalArtwork';

interface PublicSharedMeetingPageProps {
  shareToken: string;
}

export const PublicSharedMeetingPage: React.FC<PublicSharedMeetingPageProps> = ({
  shareToken
}) => {
  const [data, setData] = useState<PublicSharedMeetingData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'summary' | 'actionItems' | 'transcript'>('summary');
  const [highlightedSegmentId, setHighlightedSegmentId] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    setLoading(true);
    setError(null);
    api
      .getPublicSharedMeeting(shareToken)
      .then((res) => {
        setData(res);
      })
      .catch((err: any) => {
        setError(err.message || 'Unable to load shared meeting analysis.');
      })
      .finally(() => {
        setLoading(false);
      });
  }, [shareToken]);

  const handleEvidenceClick = (segmentId: string) => {
    setActiveTab('transcript');
    setHighlightedSegmentId(segmentId);
    setTimeout(() => {
      const element = document.getElementById(segmentId);
      element?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 100);
  };

  const handleCopyShareUrl = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  return (
    <div className="min-h-screen text-[#232220] flex flex-col relative">
      <PalmCornerShadows />

      {/* Public Top Navigation Bar */}
      <header className="min-h-16 py-2.5 bg-[#FAF7F2]/95 border-b-[1.5px] border-[#232220] px-3.5 sm:px-8 flex flex-wrap items-center justify-between gap-2.5 sticky top-0 z-30">
        <div className="flex items-center space-x-2.5 min-w-0">
          <VinxaCoastalEmblem size={36} />
          <div className="min-w-0 flex items-center space-x-2">
            <span className="font-display font-black text-lg text-[#232220] tracking-tight">
              Vinxa
            </span>
            <span className="hidden xs:inline-block vx-tape-tag">Shared Field Journal</span>
          </div>
        </div>

        <div className="flex items-center space-x-2.5 shrink-0">
          <button
            type="button"
            onClick={handleCopyShareUrl}
            className="vx-ink-btn text-sm py-1.5 px-3"
          >
            {copiedLink ? (
              <>
                <Check className="w-3.5 h-3.5 text-[#3B7A9E]" />
                <span>Copied!</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>Copy Link</span>
              </>
            )}
          </button>

          <a href="/" className="vx-torn-btn vx-torn-coral text-sm py-1.5 px-4">
            <span>Open Workspace</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </a>
        </div>
      </header>

      <main className="flex-1 max-w-5xl w-full mx-auto p-4 sm:p-6 lg:p-8 space-y-6 relative z-10">
        {loading ? (
          <div className="py-24 text-center text-[#57534E] text-base font-hand animate-pulse">
            Opening shared meeting journal...
          </div>
        ) : error || !data ? (
          <div className="p-12 vx-sketch-card text-center space-y-3 max-w-lg mx-auto my-12">
            <AlertCircle className="w-10 h-10 text-[#E2725B] mx-auto" />
            <h2 className="text-lg font-display font-black text-[#232220]">
              Shared Link Unavailable
            </h2>
            <p className="text-xs text-[#57534E] leading-relaxed">
              {error || 'This shared meeting link is invalid or has been revoked by the owner.'}
            </p>
            <div className="pt-2">
              <a href="/" className="vx-torn-btn vx-torn-sea">
                Go to Vinxa Dashboard
              </a>
            </div>
          </div>
        ) : (
          <>
            {/* Meeting Header Card */}
            <div className="p-6 vx-sketch-card space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <PlatformIcon platform={data.meeting.platform} className="w-7 h-7" />
                  <PlatformBadge platform={data.meeting.platform} />
                  <StatusBadge status={data.meeting.status} />
                  <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full bg-[#88C9B9] text-[#232220] border border-[#232220] text-[11px] font-extrabold">
                    <Globe className="w-3 h-3" />
                    <span>Public Read-Only Report</span>
                  </span>
                </div>
                <span className="text-xs text-[#57534E] font-semibold">
                  Shared by {data.sharedBy} · {new Date(data.meeting.createdAt).toLocaleString()}
                </span>
              </div>

              <h1 className="text-xl sm:text-2xl font-display font-black text-[#232220] tracking-tight">
                {data.meeting.title}
              </h1>
            </div>

            {/* Section Tabs */}
            <div className="grid grid-cols-1 xs:grid-cols-3 sm:flex sm:flex-wrap items-center gap-2 pb-2 border-b-[1.5px] border-[#232220]/25">
              {[
                { id: 'summary', label: 'Summary & Decisions', icon: FileText },
                {
                  id: 'actionItems',
                  label: `Action Items (${data.actionItems.length})`,
                  icon: CheckSquare
                },
                {
                  id: 'transcript',
                  label: `Full Transcript (${data.transcript.length})`,
                  icon: ListOrdered
                }
              ].map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id as any)}
                    className={`flex items-center justify-center sm:justify-start space-x-2 px-4 py-2 rounded-xl text-sm font-hand border-[1.5px] transition cursor-pointer ${
                      active
                        ? 'bg-[#FAF7F2] text-[#232220] border-[#232220] font-bold shadow-[2px_2.5px_0px_rgba(35,34,32,0.18)]'
                        : 'bg-[#E5DEC9]/75 text-[#57534E] border-transparent hover:text-[#232220]'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Tab Content */}
            <div>
              {activeTab === 'summary' && (
                <SummaryView
                  summary={data.summary || undefined}
                  onEvidenceClick={handleEvidenceClick}
                />
              )}

              {activeTab === 'actionItems' && (
                <ActionItemsView
                  actionItems={data.actionItems}
                  onEvidenceClick={handleEvidenceClick}
                />
              )}

              {activeTab === 'transcript' && (
                <div className="p-6 vx-sketch-card">
                  {data.transcript.length === 0 ? (
                    <p className="text-center text-[#57534E] text-xs py-8">
                      No transcript segments recorded for this meeting.
                    </p>
                  ) : (
                    <TranscriptFeed
                      segments={data.transcript}
                      highlightedId={highlightedSegmentId}
                      onSelectSegment={(id) => setHighlightedSegmentId(id)}
                    />
                  )}
                </div>
              )}
            </div>
          </>
        )}
      </main>
    </div>
  );
};
