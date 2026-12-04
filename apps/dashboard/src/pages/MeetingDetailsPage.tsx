import React, { useState, useEffect } from 'react';
import { Meeting, TranscriptSegment, MeetingSummary, ActionItem } from '../types';
import { SummaryView } from '../components/meetings/SummaryView';
import { ActionItemsView } from '../components/meetings/ActionItemsView';
import { TranscriptFeed } from '../components/transcript/TranscriptFeed';
import { AskAiPage } from './AskAiPage';
import { StatusBadge } from '../components/ui/StatusBadge';
import { PlatformIcon, PlatformBadge } from '../components/ui/PlatformBadge';
import { api } from '../services/api';
import {
  Download,
  Trash2,
  ArrowLeft,
  FileText,
  CheckSquare,
  ListOrdered,
  Share2,
  Sparkles,
  Edit3,
  Check,
  Copy,
  RefreshCw,
  Languages,
  Globe,
  Link2,
  Users
} from 'lucide-react';
import { TRANSLATION_LANGUAGES } from './LiveMeetingPage';

interface MeetingDetailsPageProps {
  meeting: Meeting;
  initialSegmentId?: string | null;
  onBack: () => void;
  onDelete: (meetingId: string) => void;
  onRename?: (meetingId: string, newTitle: string) => Promise<void>;
}

export const MeetingDetailsPage: React.FC<MeetingDetailsPageProps> = ({
  meeting,
  initialSegmentId,
  onBack,
  onDelete,
  onRename
}) => {
  const [activeTab, setActiveTab] = useState<'summary' | 'actionItems' | 'transcript' | 'copilot'>(
    initialSegmentId ? 'transcript' : 'summary'
  );
  const [highlightedSegmentId, setHighlightedSegmentId] = useState<string | null>(
    initialSegmentId || null
  );
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [draftTitle, setDraftTitle] = useState(meeting.title);

  const [transcript, setTranscript] = useState<TranscriptSegment[]>([]);
  const [summary, setSummary] = useState<MeetingSummary | undefined>(meeting.summary);
  const [actionItems, setActionItems] = useState<ActionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [reanalyzing, setReanalyzing] = useState(false);
  const [copiedTranscript, setCopiedTranscript] = useState(false);

  const [targetTranslation, setTargetTranslation] = useState<string>('ORIGINAL');
  const [translations, setTranslations] = useState<Record<string, string>>({});
  const [translating, setTranslating] = useState<boolean>(false);

  const [shareToken, setShareToken] = useState<string | null>(meeting.shareToken || null);
  const [publicShared, setPublicShared] = useState<boolean>(Boolean(meeting.publicShared));
  const [showShareModal, setShowShareModal] = useState<boolean>(false);
  const [sharingLoading, setSharingLoading] = useState<boolean>(false);
  const [copiedShareLink, setCopiedShareLink] = useState<boolean>(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const [transcripts, sum, actions] = await Promise.all([
        api.getTranscript(meeting.id),
        api.getSummary(meeting.id),
        api.getActionItems(meeting.id)
      ]);
      setTranscript(transcripts);
      if (sum) setSummary(sum);
      setActionItems(actions);
    } catch (err) {
      console.error('Failed loading meeting details:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setDraftTitle(meeting.title);
    setShareToken(meeting.shareToken || null);
    setPublicShared(Boolean(meeting.publicShared));
    loadData();
  }, [meeting.id]);

  const getPublicShareUrl = (token: string | null) => {
    if (!token) return '';
    return `${window.location.origin}/?share=${token}`;
  };

  const handleOpenShareModal = async () => {
    setShowShareModal(true);
    if (!publicShared || !shareToken) {
      setSharingLoading(true);
      try {
        const updated = await api.enablePublicShare(meeting.id);
        setShareToken(updated.shareToken || null);
        setPublicShared(Boolean(updated.publicShared));
        if (updated.shareToken) {
          navigator.clipboard.writeText(getPublicShareUrl(updated.shareToken));
          setCopiedShareLink(true);
          setTimeout(() => setCopiedShareLink(false), 2500);
        }
      } catch (err) {
        console.error('Failed to enable public share:', err);
      } finally {
        setSharingLoading(false);
      }
    }
  };

  const handleDisableShare = async () => {
    setSharingLoading(true);
    try {
      const updated = await api.disablePublicShare(meeting.id);
      setPublicShared(Boolean(updated.publicShared));
    } catch (err) {
      console.error('Failed to disable public share:', err);
    } finally {
      setSharingLoading(false);
    }
  };

  const handleCopyShareUrl = () => {
    if (!shareToken) return;
    navigator.clipboard.writeText(getPublicShareUrl(shareToken));
    setCopiedShareLink(true);
    setTimeout(() => setCopiedShareLink(false), 2500);
  };

  useEffect(() => {
    if (initialSegmentId) {
      setActiveTab('transcript');
      setHighlightedSegmentId(initialSegmentId);
      setTimeout(() => {
        const element = document.getElementById(initialSegmentId);
        element?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 250);
    }
  }, [initialSegmentId]);

  useEffect(() => {
    if (targetTranslation === 'ORIGINAL' || transcript.length === 0) {
      setTranslations({});
      return;
    }
    let isCancelled = false;
    async function runTranslate() {
      setTranslating(true);
      try {
        const texts = transcript.map((s) => s.text);
        const translatedList = await api.translateTexts(texts, targetTranslation);
        if (isCancelled) return;
        const map: Record<string, string> = {};
        transcript.forEach((seg, idx) => {
          map[seg.id] = translatedList[idx] || seg.text;
        });
        setTranslations(map);
      } catch (e) {
        console.warn('Translation error:', e);
      } finally {
        if (!isCancelled) setTranslating(false);
      }
    }
    runTranslate();
    return () => {
      isCancelled = true;
    };
  }, [targetTranslation, transcript]);

  const handleEvidenceClick = (segmentId: string) => {
    setHighlightedSegmentId(segmentId);
    const el = document.getElementById(segmentId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    } else {
      setActiveTab('transcript');
      setTimeout(() => {
        document.getElementById(segmentId)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 120);
    }
  };

  const handleToggleStatus = async (actionId: string) => {
    try {
      const updated = await api.toggleActionItem(meeting.id, actionId);
      setActionItems((prev) =>
        prev.map((item) => (item.id === actionId ? { ...item, status: updated.status } : item))
      );
    } catch {
      setActionItems((prev) =>
        prev.map((item) =>
          item.id === actionId
            ? { ...item, status: item.status === 'DONE' ? 'OPEN' : 'DONE' }
            : item
        )
      );
    }
  };

  const handleRenameSpeaker = async (speakerKey: string, newDisplayName: string) => {
    await api.renameSpeaker(meeting.id, speakerKey, newDisplayName);
    setTranscript((prev) =>
      prev.map((s) => (s.speakerKey === speakerKey ? { ...s, speakerName: newDisplayName } : s))
    );
  };

  const handleReanalyze = async () => {
    setReanalyzing(true);
    try {
      await api.reanalyzeMeeting(meeting.id);
      for (let attempt = 0; attempt < 20; attempt++) {
        await new Promise((r) => setTimeout(r, 1200));
        try {
          const updatedMeeting = await api.getMeeting(meeting.id);
          if (
            updatedMeeting.status === 'ANALYSIS_COMPLETED' ||
            updatedMeeting.status === 'ERROR'
          ) {
            setDraftTitle(updatedMeeting.title);
            break;
          }
        } catch {}
      }
      await loadData();
      window.dispatchEvent(new CustomEvent('vinxa-meeting-status-updated'));
    } finally {
      setReanalyzing(false);
    }
  };

  useEffect(() => {
    if (
      meeting.status !== 'ANALYSIS_PENDING' &&
      meeting.status !== 'FINALIZING' &&
      meeting.status !== 'STOPPING'
    ) {
      return;
    }
    let cancelled = false;
    const pollPending = setInterval(async () => {
      try {
        const updatedMeeting = await api.getMeeting(meeting.id);
        if (
          !cancelled &&
          (updatedMeeting.status === 'ANALYSIS_COMPLETED' || updatedMeeting.status === 'ERROR')
        ) {
          clearInterval(pollPending);
          await loadData();
          window.dispatchEvent(new CustomEvent('vinxa-meeting-status-updated'));
        }
      } catch {}
    }, 1500);
    return () => {
      cancelled = true;
      clearInterval(pollPending);
    };
  }, [meeting.id, meeting.status]);

  const handleCopyTranscript = () => {
    if (transcript.length === 0) return;
    const text = transcript.map((s) => `${s.speakerName}: ${s.text}`).join('\n\n');
    navigator.clipboard.writeText(text);
    setCopiedTranscript(true);
    setTimeout(() => setCopiedTranscript(false), 2000);
  };

  const handleExport = async (format: 'md' | 'json') => {
    let data = '';
    if (format === 'md') {
      try {
        data = await api.exportMarkdownFromServer(meeting.id);
      } catch {
        data = `# Meeting Notes: ${meeting.title}\n\n## Overview\n${summary?.overview || ''}`;
      }
    } else {
      data = JSON.stringify({ meeting, summary, actionItems, transcript }, null, 2);
    }

    const blob = new Blob([data], {
      type: format === 'md' ? 'text/markdown' : 'application/json'
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${meeting.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.${format}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const isPendingPipeline =
    reanalyzing ||
    meeting.status === 'ANALYSIS_PENDING' ||
    meeting.status === 'FINALIZING' ||
    meeting.status === 'STOPPING';

  return (
    <div className="space-y-5">
      {/* =====================================================================
          HEADER BAR (matches approved Screen 6 & 05_session_detail)
          ===================================================================== */}
      <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
        <div className="flex items-start space-x-3.5 min-w-0">
          <button
            type="button"
            onClick={onBack}
            title="Back to Overview"
            className="w-10 h-10 rounded-full bg-[#FAF7F2] hover:bg-[#E5DEC9] border-[1.5px] border-[#232220] shadow-[2px_2px_0px_rgba(35,34,32,0.16)] flex items-center justify-center shrink-0 mt-0.5 cursor-pointer transition"
          >
            <ArrowLeft className="w-4 h-4 text-[#232220]" />
          </button>

          <div className="min-w-0 space-y-2 flex-1">
            {isEditingTitle ? (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (draftTitle.trim() && onRename) {
                    await onRename(meeting.id, draftTitle.trim());
                  }
                  setIsEditingTitle(false);
                }}
                className="flex flex-col xs:flex-row items-stretch xs:items-center gap-2"
              >
                <input
                  type="text"
                  value={draftTitle}
                  onChange={(e) => setDraftTitle(e.target.value)}
                  autoFocus
                  className="flex-1 vx-sketch-input px-3.5 py-2 text-base sm:text-lg font-display font-bold"
                />
                <button
                  type="submit"
                  className="vx-torn-btn vx-torn-sea py-1.5 px-4 text-sm"
                >
                  <Check className="w-4 h-4" />
                  <span>Save</span>
                </button>
              </form>
            ) : (
              <div className="flex items-center flex-wrap gap-2">
                <h1 className="text-xl sm:text-2xl lg:text-[28px] font-display font-black text-[#232220] tracking-tight break-words leading-tight">
                  {meeting.title}
                </h1>
                {onRename && (
                  <button
                    type="button"
                    onClick={() => {
                      setDraftTitle(meeting.title);
                      setIsEditingTitle(true);
                    }}
                    title="Rename meeting"
                    className="p-1.5 rounded-lg bg-[#FAF7F2] hover:bg-[#E5DEC9] border border-[#232220] text-[#232220] transition cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2 text-xs text-[#57534E] font-semibold">
              <PlatformIcon platform={meeting.platform} className="w-6 h-6" />
              <PlatformBadge platform={meeting.platform} />
              <StatusBadge status={meeting.status} />
              <span>·</span>
              <span>{new Date(meeting.createdAt).toLocaleString()}</span>
            </div>
          </div>
        </div>

        {/* Right Action Cluster */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleReanalyze}
            disabled={reanalyzing}
            className="px-3.5 py-1.5 rounded-full bg-[#88C9B9] hover:brightness-105 border-[1.5px] border-[#232220] shadow-[2px_2px_0px_rgba(35,34,32,0.16)] text-xs font-extrabold text-[#232220] flex items-center space-x-1.5 transition cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${reanalyzing ? 'animate-spin' : ''}`} />
            <span>{reanalyzing ? 'Regenerating...' : 'Regenerate'}</span>
          </button>

          <button
            type="button"
            onClick={() => handleExport('md')}
            className="vx-ink-btn text-sm py-1.5 px-3"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export .md</span>
          </button>

          <button
            type="button"
            onClick={() => handleExport('json')}
            className="vx-ink-btn text-sm py-1.5 px-3"
            title="Download full JSON report"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>JSON</span>
          </button>

          <button
            type="button"
            onClick={handleOpenShareModal}
            className="vx-ink-btn text-sm py-1.5 px-3"
          >
            <Link2 className="w-3.5 h-3.5 text-[#3B7A9E]" />
            <span>{publicShared ? 'Public Link On' : 'Share Public Link'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              if (window.confirm(`Delete meeting session "${meeting.title}"?`)) {
                onDelete(meeting.id);
              }
            }}
            title="Delete session"
            className="p-2 rounded-xl bg-[#FAF7F2] hover:bg-[#E2725B]/20 border-[1.5px] border-[#232220] text-[#E2725B] transition cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* =====================================================================
          PROCESSING PIPELINE CARD (inspired by 06_transcribing_audio_modal)
          ===================================================================== */}
      {isPendingPipeline && (
        <div className="p-5 vx-sketch-card space-y-3">
          <div className="flex items-center justify-between pb-2.5 border-b border-dashed border-[#232220]/20">
            <div className="flex items-center space-x-2.5">
              <Sparkles className="w-5 h-5 text-[#88C9B9] animate-spin" />
              <div>
                <h3 className="font-display font-black text-base text-[#232220]">
                  Synthesizing Meeting Intelligence
                </h3>
                <p className="text-xs text-[#57534E]">
                  Running Gemini post-meeting analysis &amp; Jira task extraction...
                </p>
              </div>
            </div>
            <span className="px-2.5 py-0.5 rounded-full bg-[#88C9B9] border border-[#232220] text-[11px] font-extrabold text-[#232220]">
              Running
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs font-bold">
            <div className="p-2.5 rounded-xl bg-[#E5DEC9]/65 border border-[#232220]/40 flex items-center space-x-2">
              <Check className="w-4 h-4 text-[#3B7A9E] shrink-0" />
              <span>1. Finalize Deepgram Stream</span>
            </div>
            <div className="p-2.5 rounded-xl bg-[#E5DEC9]/65 border border-[#232220]/40 flex items-center space-x-2">
              <Users className="w-4 h-4 text-[#3B7A9E] shrink-0" />
              <span>2. Attribute Meeting Speakers</span>
            </div>
            <div className="p-2.5 rounded-xl bg-[#88C9B9]/40 border border-[#232220] flex items-center space-x-2">
              <Sparkles className="w-4 h-4 text-[#232220] animate-pulse shrink-0" />
              <span>3. Build Summary &amp; Jira Tasks</span>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          4 SEGMENTED SKETCHBOOK TABS (matches approved Screen 6)
          ===================================================================== */}
      <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 pb-2 border-b-[1.5px] border-[#232220]/25">
        {[
          { id: 'summary', label: 'AI Summary', icon: FileText },
          { id: 'actionItems', label: `Action Items (${actionItems.length})`, icon: CheckSquare },
          { id: 'transcript', label: `Transcript (${transcript.length})`, icon: ListOrdered },
          { id: 'copilot', label: 'Ask AI', icon: Sparkles }
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex items-center justify-center sm:justify-start space-x-2 px-4 py-2 rounded-xl text-sm font-hand transition cursor-pointer border-[1.5px] ${
                isActive
                  ? 'bg-[#FAF7F2] text-[#232220] border-[#232220] font-bold shadow-[2px_2.5px_0px_rgba(35,34,32,0.18)]'
                  : 'bg-[#E5DEC9]/75 text-[#57534E] hover:text-[#232220] border-transparent hover:border-[#232220]/40'
              }`}
            >
              <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-[#E2725B]' : ''}`} />
              <span className="truncate">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* =====================================================================
          TAB CONTENT PANELS
          ===================================================================== */}
      <div>
        {loading ? (
          <div className="py-12 text-center text-[#57534E] text-base font-hand animate-pulse">
            Opening your meeting journal and transcript...
          </div>
        ) : (
          <>
            {activeTab === 'summary' && (
              <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
                {/* Left 7 Columns: Executive Summary + Jira Action Items (matches Screen 6) */}
                <div className="xl:col-span-7 space-y-5">
                  <SummaryView summary={summary} onEvidenceClick={handleEvidenceClick} />
                  <ActionItemsView
                    meetingId={meeting.id}
                    actionItems={actionItems}
                    onToggleStatus={handleToggleStatus}
                    onEvidenceClick={handleEvidenceClick}
                  />
                </div>

                {/* Right 5 Columns: Side-by-Side Diarized & Bilingual Transcript */}
                <div className="xl:col-span-5 p-5 vx-sketch-card space-y-4 xl:sticky xl:top-20">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-dashed border-[#232220]/25">
                    <h3 className="font-display font-black text-base text-[#232220]">
                      Diarized &amp; Bilingual Transcript
                    </h3>
                    <div className="flex items-center gap-1.5">
                      <select
                        value={targetTranslation}
                        onChange={(e) => setTargetTranslation(e.target.value)}
                        className="vx-sketch-input px-2.5 py-1 text-[11px] font-bold max-w-[155px]"
                      >
                        {TRANSLATION_LANGUAGES.map((l) => (
                          <option key={l.code} value={l.code}>
                            {l.label}
                          </option>
                        ))}
                      </select>
                      {transcript.length > 0 && (
                        <button
                          type="button"
                          onClick={handleCopyTranscript}
                          className="vx-ink-btn text-xs py-1 px-2.5"
                        >
                          {copiedTranscript ? (
                            <Check className="w-3.5 h-3.5 text-[#3B7A9E]" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                          <span>{copiedTranscript ? 'Copied' : 'Copy'}</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {translating && (
                    <div className="text-xs font-bold text-[#3B7A9E] animate-pulse">
                      Translating transcript...
                    </div>
                  )}

                  {transcript.length === 0 ? (
                    <p className="text-center text-[#57534E] text-xs py-8">
                      No transcript segments recorded for this meeting.
                    </p>
                  ) : (
                    <div className="max-h-[680px] overflow-y-auto pr-1">
                      <TranscriptFeed
                        segments={transcript}
                        translations={targetTranslation !== 'ORIGINAL' ? translations : {}}
                        targetLanguageLabel={
                          targetTranslation !== 'ORIGINAL' ? targetTranslation : undefined
                        }
                        highlightedId={highlightedSegmentId}
                        onSelectSegment={(id) => setHighlightedSegmentId(id)}
                        onRenameSpeaker={handleRenameSpeaker}
                      />
                    </div>
                  )}
                </div>
              </div>
            )}

            {activeTab === 'actionItems' && (
              <ActionItemsView
                meetingId={meeting.id}
                actionItems={actionItems}
                onToggleStatus={handleToggleStatus}
                onEvidenceClick={handleEvidenceClick}
              />
            )}

            {activeTab === 'transcript' && (
              <div className="p-6 vx-sketch-card space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-dashed border-[#232220]/25">
                  <div className="flex items-center space-x-2">
                    <Languages className="w-4 h-4 text-[#3B7A9E]" />
                    <span className="text-xs text-[#232220] font-extrabold">Bilingual View:</span>
                    <select
                      value={targetTranslation}
                      onChange={(e) => setTargetTranslation(e.target.value)}
                      className="vx-sketch-input px-3 py-1.5 text-xs font-bold"
                    >
                      {TRANSLATION_LANGUAGES.map((l) => (
                        <option key={l.code} value={l.code}>
                          {l.label}
                        </option>
                      ))}
                    </select>
                    {translating && (
                      <span className="text-xs text-[#3B7A9E] font-bold animate-pulse">
                        Translating...
                      </span>
                    )}
                  </div>

                  {transcript.length > 0 && (
                    <button
                      type="button"
                      onClick={handleCopyTranscript}
                      className="vx-ink-btn text-sm py-1 px-3 self-start"
                    >
                      {copiedTranscript ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-[#3B7A9E]" />
                          <span>Copied All!</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Copy Full Transcript</span>
                        </>
                      )}
                    </button>
                  )}
                </div>

                {transcript.length === 0 ? (
                  <p className="text-center text-[#57534E] text-xs py-8">
                    No transcript segments recorded for this meeting.
                  </p>
                ) : (
                  <TranscriptFeed
                    segments={transcript}
                    translations={targetTranslation !== 'ORIGINAL' ? translations : {}}
                    targetLanguageLabel={
                      targetTranslation !== 'ORIGINAL' ? targetTranslation : undefined
                    }
                    highlightedId={highlightedSegmentId}
                    onSelectSegment={(id) => setHighlightedSegmentId(id)}
                    onRenameSpeaker={handleRenameSpeaker}
                  />
                )}
              </div>
            )}

            {activeTab === 'copilot' && (
              <AskAiPage
                meetings={[meeting]}
                fixedMeeting={meeting}
                onSelectCitation={(_mId, segId) => {
                  if (segId) handleEvidenceClick(segId);
                }}
              />
            )}
          </>
        )}
      </div>

      {/* =====================================================================
          SHARE PUBLIC LINK MODAL
          ===================================================================== */}
      {showShareModal && (
        <div className="fixed inset-0 bg-[#232220]/45 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="vx-sketch-card p-6 w-full max-w-lg space-y-4">
            <div className="flex items-center justify-between border-b border-dashed border-[#232220]/25 pb-3">
              <div className="flex items-center space-x-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#88C9B9] border-[1.5px] border-[#232220] text-[#232220] flex items-center justify-center">
                  <Globe className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-display font-black text-[#232220] text-base">
                    Share Meeting Analysis Link
                  </h3>
                  <p className="text-[11px] text-[#57534E]">
                    Anyone with this public URL can read the summary, decisions, action items, and transcript.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowShareModal(false)}
                className="text-[#57534E] hover:text-[#232220] text-xs font-bold px-2 py-0.5 rounded border border-[#232220] cursor-pointer"
              >
                ✕
              </button>
            </div>

            {sharingLoading ? (
              <div className="py-8 text-center text-sm font-hand text-[#3B7A9E] animate-pulse">
                Generating secure public share link...
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex items-center justify-between p-3.5 rounded-xl bg-[#E5DEC9]/70 border-[1.5px] border-[#232220]">
                  <div className="flex items-center space-x-2.5">
                    <span
                      className={`w-2.5 h-2.5 rounded-full border border-[#232220] ${
                        publicShared ? 'bg-[#88C9B9]' : 'bg-[#57534E]'
                      }`}
                    />
                    <div>
                      <p className="text-xs font-extrabold text-[#232220]">
                        {publicShared ? 'Public Link is Active' : 'Public Link is Disabled'}
                      </p>
                      <p className="text-[11px] text-[#57534E]">
                        {publicShared
                          ? 'Viewers do not need a Vinxa account to view this report.'
                          : 'Only you can access this meeting right now.'}
                      </p>
                    </div>
                  </div>
                  {publicShared ? (
                    <button
                      type="button"
                      onClick={handleDisableShare}
                      className="px-3 py-1.5 rounded-lg bg-[#E2725B] text-[#FAF7F2] border border-[#232220] text-xs font-bold cursor-pointer"
                    >
                      Disable Link
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handleOpenShareModal}
                      className="px-3 py-1.5 rounded-lg bg-[#88C9B9] text-[#232220] border border-[#232220] text-xs font-bold cursor-pointer"
                    >
                      Enable Link
                    </button>
                  )}
                </div>

                {publicShared && shareToken && (
                  <div className="space-y-2">
                    <label className="text-xs font-hand font-bold text-[#232220] block">
                      Public Shareable Link
                    </label>
                    <div className="flex flex-col xs:flex-row items-stretch xs:items-center gap-2">
                      <input
                        type="text"
                        readOnly
                        value={getPublicShareUrl(shareToken)}
                        className="flex-1 vx-sketch-input px-3.5 py-2.5 text-xs font-semibold min-w-0"
                      />
                      <button
                        type="button"
                        onClick={handleCopyShareUrl}
                        className="vx-torn-btn vx-torn-sea py-2 px-4 text-sm shrink-0"
                      >
                        {copiedShareLink ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            <span>Copied!</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span>Copy Link</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                )}

                <div className="flex items-center justify-between pt-2 border-t border-dashed border-[#232220]/20">
                  {publicShared && shareToken ? (
                    <a
                      href={getPublicShareUrl(shareToken)}
                      target="_blank"
                      rel="noreferrer"
                      className="text-xs font-extrabold text-[#3B7A9E] hover:underline"
                    >
                      Preview Public Page in New Tab →
                    </a>
                  ) : (
                    <span />
                  )}
                  <button
                    type="button"
                    onClick={() => setShowShareModal(false)}
                    className="vx-ink-btn py-1.5 px-4"
                  >
                    Done
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
