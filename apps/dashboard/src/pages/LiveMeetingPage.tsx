import React, { useState, useEffect, useRef } from 'react';
import { Meeting } from '../types';
import { TranscriptFeed } from '../components/transcript/TranscriptFeed';
import { StatusBadge } from '../components/ui/StatusBadge';
import { PlatformIcon, PlatformBadge } from '../components/ui/PlatformBadge';
import { useMeetingSocket } from '../hooks/useMeetingSocket';
import { api } from '../services/api';
import {
  Radio,
  Square,
  Users,
  Activity,
  Sparkles,
  Globe,
  Languages,
  Copy,
  Check,
  Download,
  BookOpen
} from 'lucide-react';
import { LifebuoyBadge, EmptyBeachChairIllustration } from '../components/ui/CoastalArtwork';

interface LiveMeetingPageProps {
  meeting: Meeting | null;
  allMeetings?: Meeting[];
  onSelectLiveMeeting?: (meeting: Meeting) => void;
  onStopMeeting: () => void;
  onSelectAnotherMeeting?: () => void;
}

export const SPOKEN_LANGUAGES = [
  { code: 'multi', label: '🌐 Auto Multi-Language (English + Hindi + Global)' },
  { code: 'hi', label: '🇮🇳 Hindi (हिन्दी)' },
  { code: 'en-IN', label: '🇮🇳 English (India)' },
  { code: 'en-US', label: '🇺🇸 English (US)' },
  { code: 'ja', label: '🇯🇵 Japanese (日本語)' },
  { code: 'es', label: '🇪🇸 Spanish (Español)' },
  { code: 'fr', label: '🇫🇷 French (Français)' },
  { code: 'de', label: '🇩🇪 German (Deutsch)' },
  { code: 'pt', label: '🇧🇷 Portuguese (Português)' },
  { code: 'it', label: '🇮🇹 Italian (Italiano)' },
  { code: 'ru', label: '🇷🇺 Russian (Русский)' },
  { code: 'zh', label: '🇨🇳 Chinese (中文)' },
  { code: 'ko', label: '🇰🇷 Korean (한국어)' }
];

export const TRANSLATION_LANGUAGES = [
  { code: 'ORIGINAL', label: 'Original Speech Only (No Translation)' },
  { code: 'Hindi (हिन्दी)', label: '🇮🇳 Translate Live to Hindi (हिन्दी)' },
  { code: 'English', label: '🇺🇸 Translate Live to English' },
  { code: 'Japanese (日本語)', label: '🇯🇵 Translate Live to Japanese (日本語)' },
  { code: 'Spanish (Español)', label: '🇪🇸 Translate Live to Spanish (Español)' },
  { code: 'French (Français)', label: '🇫🇷 Translate Live to French (Français)' },
  { code: 'German (Deutsch)', label: '🇩🇪 Translate Live to German (Deutsch)' },
  { code: 'Portuguese (Português)', label: '🇧🇷 Translate Live to Portuguese' },
  { code: 'Arabic (العربية)', label: '🇸🇦 Translate Live to Arabic (العربية)' },
  { code: 'Chinese (中文)', label: '🇨🇳 Translate Live to Chinese (中文)' },
  { code: 'Russian (Русский)', label: '🇷🇺 Translate Live to Russian (Русский)' }
];

export const LiveMeetingPage: React.FC<LiveMeetingPageProps> = ({
  meeting,
  allMeetings = [],
  onSelectLiveMeeting,
  onStopMeeting,
  onSelectAnotherMeeting
}) => {
  const savedSettings = api.getStoredSettings();
  const [selectedSegmentId, setSelectedSegmentId] = useState<string | null>(null);
  const [spokenLanguage, setSpokenLanguage] = useState<string>(
    savedSettings.defaultSpokenLanguage || 'multi'
  );
  const [targetTranslation, setTargetTranslation] = useState<string>(
    savedSettings.defaultTranslationLanguage || 'ORIGINAL'
  );
  const [translations, setTranslations] = useState<Record<string, string>>({});
  const [translating, setTranslating] = useState<boolean>(false);
  const [switchingLang, setSwitchingLang] = useState<boolean>(false);
  const [copiedAll, setCopiedAll] = useState<boolean>(false);
  const [joineeInput, setJoineeInput] = useState<string>('');
  const [syncedJoinees, setSyncedJoinees] = useState<string[]>([]);
  const [syncingJoinees, setSyncingJoinees] = useState<boolean>(false);

  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const feedEndRef = useRef<HTMLDivElement>(null);

  const { segments, setSegments, interimText, connected } = useMeetingSocket(
    meeting ? meeting.id : null
  );

  useEffect(() => {
    if (savedSettings.autoScrollLive) {
      const el = scrollContainerRef.current;
      if (el) {
        el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
      }
    }
  }, [segments.length, interimText]);

  useEffect(() => {
    setTranslations({});
  }, [targetTranslation, meeting?.id]);

  // Automatically seed authenticated host / detected joinees on meeting selection
  useEffect(() => {
    if (!meeting?.id) return;
    api
      .syncMeetingJoinees(meeting.id, [])
      .then((res) => {
        if (Array.isArray(res.joinees) && res.joinees.length > 0) {
          setSyncedJoinees(res.joinees);
        }
      })
      .catch(() => {});
  }, [meeting?.id]);

  const handleSyncJoinees = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!meeting || !joineeInput.trim()) return;
    const names = joineeInput
      .split(',')
      .map((n) => n.trim())
      .filter(Boolean);
    if (names.length === 0) return;
    setSyncingJoinees(true);
    try {
      const merged = Array.from(new Set([...syncedJoinees, ...names]));
      const res = await api.syncMeetingJoinees(meeting.id, merged, names[0]);
      setSyncedJoinees(res.joinees || merged);
      setJoineeInput('');
      if (res.assignedSpeakers) {
        setSegments((prev) =>
          prev.map((s) =>
            res.assignedSpeakers[s.speakerKey]
              ? { ...s, speakerName: res.assignedSpeakers[s.speakerKey] }
              : s
          )
        );
      }
    } catch (err) {
      console.warn('Joinee sync error:', err);
    } finally {
      setSyncingJoinees(false);
    }
  };

  useEffect(() => {
    if (targetTranslation === 'ORIGINAL' || segments.length === 0) return;

    const untranslated = segments.filter((s) => !translations[s.id]);
    if (untranslated.length === 0) return;

    let isCancelled = false;
    async function runTranslation() {
      setTranslating(true);
      try {
        const texts = untranslated.map((s) => s.text);
        const translatedList = await api.translateTexts(texts, targetTranslation);
        if (isCancelled) return;

        setTranslations((prev) => {
          const next = { ...prev };
          untranslated.forEach((seg, idx) => {
            next[seg.id] = translatedList[idx] || seg.text;
          });
          return next;
        });
      } catch (e) {
        console.warn('Live translation error:', e);
      } finally {
        if (!isCancelled) setTranslating(false);
      }
    }

    runTranslation();
    return () => {
      isCancelled = true;
    };
  }, [segments, targetTranslation]);

  const handleSpokenLanguageChange = async (newLang: string) => {
    setSpokenLanguage(newLang);
    if (!meeting) return;
    setSwitchingLang(true);
    try {
      await api.changeMeetingLanguage(meeting.id, newLang);
    } catch (e) {
      console.warn('Language switch error:', e);
    } finally {
      setSwitchingLang(false);
    }
  };

  const handleRenameSpeaker = async (speakerKey: string, newDisplayName: string) => {
    if (!meeting) return;
    await api.renameSpeaker(meeting.id, speakerKey, newDisplayName);
    setSegments((prev) =>
      prev.map((s) => (s.speakerKey === speakerKey ? { ...s, speakerName: newDisplayName } : s))
    );
  };

  const handleCopyTranscript = () => {
    if (segments.length === 0) return;
    const text = segments
      .map((s) => {
        const trans =
          targetTranslation !== 'ORIGINAL' && translations[s.id]
            ? `\n  [${targetTranslation}]: ${translations[s.id]}`
            : '';
        return `${s.speakerName}: ${s.text}${trans}`;
      })
      .join('\n\n');
    navigator.clipboard.writeText(text);
    setCopiedAll(true);
    setTimeout(() => setCopiedAll(false), 2000);
  };

  const handleDownloadTranscript = () => {
    if (!meeting || segments.length === 0) return;
    const md = [
      `# ${meeting.title}`,
      `- **Platform:** ${meeting.platform}`,
      `- **Status:** ${meeting.status}`,
      `- **Date:** ${new Date(meeting.createdAt).toLocaleString()}`,
      '',
      '## Live Diarized Transcript',
      ...segments.map((s) => {
        const trans =
          targetTranslation !== 'ORIGINAL' && translations[s.id]
            ? `\n  - *${targetTranslation}:* ${translations[s.id]}`
            : '';
        return `- **${s.speakerName}**: ${s.text}${trans}`;
      })
    ].join('\n');

    const blob = new Blob([md], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${meeting.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-live.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!meeting) {
    return (
      <div className="p-12 text-center vx-sketch-card space-y-3">
        <EmptyBeachChairIllustration className="w-44 h-36" />
        <h3 className="text-xl font-hand font-bold text-[#232220]">
          No Active Meeting Selected 🌊
        </h3>
        <p className="text-xs text-[#57534E] max-w-sm mx-auto">
          Select an active meeting or start a session using the Vinxa Chrome Extension on Google Meet, Teams, or Zoom.
        </p>
        {onSelectAnotherMeeting && (
          <div className="pt-2">
            <button
              type="button"
              onClick={onSelectAnotherMeeting}
              className="vx-torn-btn vx-torn-sea"
            >
              Go to Meeting Overview
            </button>
          </div>
        )}
      </div>
    );
  }

  const isRecording = meeting.status === 'RECORDING' || meeting.status === 'READY';
  const isProcessing =
    meeting.status === 'ANALYSIS_PENDING' ||
    meeting.status === 'FINALIZING' ||
    meeting.status === 'STOPPING';

  const uniqueSpeakers =
    new Set(segments.map((s) => s.speakerKey)).size || meeting.participantCount || 1;

  return (
    <div className="space-y-5">
      {/* =====================================================================
          ACTIVE SESSION HEADER CARD (matches approved Screen 5)
          ===================================================================== */}
      <div className="p-5 sm:p-6 vx-sketch-card flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-2 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <PlatformIcon platform={meeting.platform} className="w-7 h-7" />
            <PlatformBadge platform={meeting.platform} />
            <StatusBadge status={meeting.status} />
            <span className="inline-flex items-center space-x-1.5 px-2.5 py-0.5 rounded-full bg-[#FAF7F2] border border-[#232220] text-[11px] font-bold text-[#232220]">
              <Activity
                className={`w-3.5 h-3.5 ${connected ? 'text-[#3B7A9E]' : 'text-[#E2725B]'}`}
              />
              <span>
                {uniqueSpeakers} Speaker(s) · {connected ? 'WebSocket Connected' : 'Reconnecting...'}
              </span>
            </span>

            {allMeetings.length > 1 && onSelectLiveMeeting && (
              <select
                value={meeting.id}
                onChange={(e) => {
                  const found = allMeetings.find((m) => m.id === e.target.value);
                  if (found) onSelectLiveMeeting(found);
                }}
                aria-label="Switch meeting session"
                className="max-w-full vx-sketch-input px-2.5 py-1 text-xs font-bold truncate"
              >
                {allMeetings.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.status === 'RECORDING' ? '🔴 [LIVE] ' : ''}
                    {m.title} (
                    {new Date(m.createdAt).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit'
                    })}
                    )
                  </option>
                ))}
              </select>
            )}
          </div>

          <h2 className="text-xl sm:text-2xl font-display font-black text-[#232220] break-words">
            {meeting.title}
          </h2>
        </div>

        {/* Concentric Ripple Coral Stop Action */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {isRecording ? (
            <button
              type="button"
              onClick={onStopMeeting}
              className="w-full sm:w-auto vx-stop-ripple"
            >
              <span className="w-4 h-4 rounded-sm bg-[#FAF7F2] border border-[#232220] flex items-center justify-center">
                <Square className="w-2.5 h-2.5 text-[#E2725B] fill-[#E2725B]" />
              </span>
              <span>Stop &amp; Analyze</span>
            </button>
          ) : isProcessing ? (
            <div className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-[#E5DEC9] text-[#232220] border-[1.5px] border-[#232220] text-xs font-extrabold flex items-center justify-center space-x-2 animate-pulse">
              <Sparkles className="w-4 h-4 animate-spin text-[#3B7A9E]" />
              <span>Generating AI Summary...</span>
            </div>
          ) : (
            <div className="px-3.5 py-2 rounded-xl bg-[#E5DEC9] border border-[#232220] text-[#232220] text-xs font-bold">
              Meeting Finalized
            </div>
          )}
        </div>
      </div>

      {/* =====================================================================
          LIFEBUOY CONSENT REMINDER STRIP (matches 03_recording & Screen 5)
          ===================================================================== */}
      <div className="relative pt-3">
        <div className="absolute left-1/2 -top-1 -translate-x-1/2 z-10">
          <LifebuoyBadge size={32} />
        </div>
        <div className="px-4 pt-5 pb-3 rounded-xl bg-[#E5DEC9]/80 border-[1.5px] border-[#232220] text-center font-hand text-sm sm:text-base text-[#232220] shadow-[2px_2.5px_0px_rgba(35,34,32,0.12)]">
          Make sure everyone in the call knows this conversation is being transcribed — streaming real-time 16kHz audio via Vinxa Extension.
        </div>
      </div>

      {/* =====================================================================
          CONTROLS & PARTICIPANT JOINEE SYNC CARD
          ===================================================================== */}
      <div className="p-4 sm:p-5 vx-sketch-card space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 items-end">
          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <label className="text-xs font-hand font-bold text-[#57534E] uppercase flex items-center gap-1.5">
                <Globe className="w-3.5 h-3.5 text-[#3B7A9E]" />
                <span>Spoken Language</span>
              </label>
              {switchingLang && (
                <span className="text-[10px] text-[#3B7A9E] font-bold animate-pulse">
                  Switching...
                </span>
              )}
            </div>
            <select
              value={spokenLanguage}
              onChange={(e) => handleSpokenLanguageChange(e.target.value)}
              className="w-full vx-sketch-input px-3 py-2 text-xs font-bold cursor-pointer"
            >
              {SPOKEN_LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.label}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <label className="text-xs font-hand font-bold text-[#57534E] uppercase flex items-center gap-1.5">
                <Languages className="w-3.5 h-3.5 text-[#3B7A9E]" />
                <span>Live Bilingual Translation</span>
              </label>
              {translating && (
                <span className="text-[10px] text-[#3B7A9E] font-bold animate-pulse">
                  Translating...
                </span>
              )}
            </div>
            <select
              value={targetTranslation}
              onChange={(e) => setTargetTranslation(e.target.value)}
              className="w-full vx-sketch-input px-3 py-2 text-xs font-bold cursor-pointer"
            >
              {TRANSLATION_LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.label}
                </option>
              ))}
            </select>
          </div>

          <form onSubmit={handleSyncJoinees} className="space-y-1">
            <label className="text-xs font-hand font-bold text-[#57534E] uppercase flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-[#3B7A9E]" />
              <span>Participant Joinee Sync</span>
            </label>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={joineeInput}
                onChange={(e) => setJoineeInput(e.target.value)}
                placeholder="e.g. Akash, Priya, Rahul"
                className="flex-1 vx-sketch-input px-3 py-2 text-xs font-semibold min-w-0"
              />
              <button
                type="submit"
                disabled={!joineeInput.trim() || syncingJoinees}
                className="vx-torn-btn vx-torn-sea py-1.5 px-3 text-sm shrink-0"
              >
                {syncingJoinees ? '...' : 'Sync Speakers'}
              </button>
            </div>
          </form>
        </div>

        <div className="pt-3 vx-dashed-rule flex flex-wrap items-center justify-between gap-2 text-xs text-[#57534E]">
          <span>
            {syncedJoinees.length > 0
              ? `Participants Matched: ${syncedJoinees.join(' · ')}`
              : 'Diarization active · Auto-matching speakers from Meet, Teams, or Zoom call tiles.'}
          </span>

          {segments.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleCopyTranscript}
                className="vx-ink-btn text-sm py-1 px-3"
              >
                {copiedAll ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#3B7A9E]" />
                    <span>Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy Transcript</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleDownloadTranscript}
                className="vx-ink-btn text-sm py-1 px-3"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download .md</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* =====================================================================
          LIVE TRANSCRIPT JOURNAL CARD
          ===================================================================== */}
      <div className="p-4 sm:p-6 vx-sketch-card space-y-4 relative">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 vx-dashed-rule border-t-0 border-b border-dashed border-[#232220]/25">
          <div className="flex items-center space-x-2">
            <BookOpen className="w-4 h-4 text-[#3B7A9E]" />
            <h3 className="font-display font-black text-[#232220] text-base">
              Live Transcript Journal
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {interimText && (
              <span className="px-2.5 py-0.5 rounded-full bg-[#88C9B9] text-[#232220] border border-[#232220] text-[10px] font-extrabold animate-pulse">
                Streaming Speech
              </span>
            )}
            <span className="text-xs text-[#57534E] font-bold">
              {segments.length} finalized turn(s)
            </span>
          </div>
        </div>

        {segments.length === 0 && !interimText ? (
          <div className="py-12 sm:py-14 text-center text-[#57534E] space-y-2.5">
            <div className="w-12 h-12 rounded-2xl bg-[#E5DEC9] border-[1.5px] border-[#232220] flex items-center justify-center mx-auto text-[#E2725B]">
              <Radio className="w-5 h-5 animate-pulse" />
            </div>
            <p className="text-base font-hand font-bold text-[#232220]">
              Listening for live meeting speech...
            </p>
            <p className="text-xs text-[#57534E] max-w-md mx-auto">
              Speak in your meeting tab. Live diarized captions appear both on your meeting screen and right here in real time.
            </p>
          </div>
        ) : (
          <div
            ref={scrollContainerRef}
            className="max-h-[520px] overflow-y-auto pr-1 sm:pr-2 space-y-2"
          >
            <TranscriptFeed
              segments={segments}
              interimText={interimText}
              translations={targetTranslation !== 'ORIGINAL' ? translations : {}}
              targetLanguageLabel={targetTranslation !== 'ORIGINAL' ? targetTranslation : undefined}
              highlightedId={selectedSegmentId}
              onSelectSegment={(id) => setSelectedSegmentId(id)}
              onRenameSpeaker={handleRenameSpeaker}
            />
            <div ref={feedEndRef} />
          </div>
        )}
      </div>
    </div>
  );
};
