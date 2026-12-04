import React, { useState } from 'react';
import { TranscriptSegment } from '../../types';
import { Languages, Edit3, Check, Copy } from 'lucide-react';

interface TranscriptFeedProps {
  segments: TranscriptSegment[];
  interimText?: string;
  translations?: Record<string, string>;
  targetLanguageLabel?: string;
  onSelectSegment?: (segmentId: string) => void;
  highlightedId?: string | null;
  onRenameSpeaker?: (speakerKey: string, newDisplayName: string) => Promise<void>;
}

const SPEAKER_PILL_STYLES: Record<string, string> = {
  'speaker-1': 'bg-[#88C9B9] text-[#232220]',
  'speaker-2': 'bg-[#7C93A6] text-[#FAF7F2]',
  'speaker-3': 'bg-[#E2725B]/85 text-[#FAF7F2]',
  'speaker-4': 'bg-[#3B7A9E] text-[#FAF7F2]'
};

export const TranscriptFeed: React.FC<TranscriptFeedProps> = React.memo(
  ({
    segments,
    interimText,
    translations = {},
    targetLanguageLabel,
    onSelectSegment,
    highlightedId,
    onRenameSpeaker
  }) => {
    const [editingSpeakerKey, setEditingSpeakerKey] = useState<string | null>(null);
    const [draftSpeakerName, setDraftSpeakerName] = useState<string>('');
    const [savingSpeaker, setSavingSpeaker] = useState<boolean>(false);
    const [copiedId, setCopiedId] = useState<string | null>(null);

    const formatTime = (ms: number) => {
      const totalSec = Math.floor((ms || 0) / 1000);
      const m = Math.floor(totalSec / 60);
      const s = totalSec % 60;
      return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
    };

    const getSpeakerPill = (speakerKey: string) =>
      SPEAKER_PILL_STYLES[speakerKey] || 'bg-[#88C9B9] text-[#232220]';

    const handleCopyTurn = (e: React.MouseEvent, seg: TranscriptSegment) => {
      e.stopPropagation();
      const translated = translations[seg.id];
      const textToCopy = translated
        ? `[${formatTime(seg.startMs)}] ${seg.speakerName}: ${seg.text}\n(${targetLanguageLabel}: ${translated})`
        : `[${formatTime(seg.startMs)}] ${seg.speakerName}: ${seg.text}`;
      navigator.clipboard.writeText(textToCopy);
      setCopiedId(seg.id);
      setTimeout(() => setCopiedId(null), 1500);
    };

    const handleSaveSpeaker = async (e: React.FormEvent, speakerKey: string) => {
      e.preventDefault();
      e.stopPropagation();
      if (!draftSpeakerName.trim() || !onRenameSpeaker) {
        setEditingSpeakerKey(null);
        return;
      }
      setSavingSpeaker(true);
      try {
        await onRenameSpeaker(speakerKey, draftSpeakerName.trim());
      } finally {
        setSavingSpeaker(false);
        setEditingSpeakerKey(null);
      }
    };

    return (
      <div className="divide-y divide-dashed divide-[#232220]/20 font-sans">
        {segments.map((seg, index) => {
          const isHighlighted = highlightedId === seg.id;
          const isLatest = index === segments.length - 1;
          const translatedText = translations[seg.id];
          const pillClass = getSpeakerPill(seg.speakerKey);

          return (
            <div
              key={seg.id}
              id={seg.id}
              onClick={() => onSelectSegment?.(seg.id)}
              className={`py-3.5 px-3 sm:px-4 transition cursor-pointer group rounded-xl ${
                isHighlighted
                  ? 'bg-[#88C9B9]/25 border-[1.5px] border-[#232220] my-1.5 shadow-[2px_2.5px_0px_rgba(35,34,32,0.16)]'
                  : 'hover:bg-[#E5DEC9]/45'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-2 text-xs">
                <div className="flex items-center flex-wrap gap-2">
                  {/* Steel-Sky Timestamp Pill (matches 05_session_detail_transcript_screen.png) */}
                  <span className="px-2 py-0.5 rounded-md bg-[#7C93A6] text-[#FAF7F2] border border-[#232220] font-mono text-[11px] font-bold">
                    {formatTime(seg.startMs)}
                  </span>

                  {editingSpeakerKey === seg.speakerKey ? (
                    <form
                      onSubmit={(e) => handleSaveSpeaker(e, seg.speakerKey)}
                      onClick={(e) => e.stopPropagation()}
                      className="flex items-center space-x-1"
                    >
                      <input
                        type="text"
                        value={draftSpeakerName}
                        onChange={(e) => setDraftSpeakerName(e.target.value)}
                        autoFocus
                        placeholder="Speaker name"
                        className="vx-sketch-input px-2 py-0.5 text-xs font-bold w-36"
                      />
                      <button
                        type="submit"
                        disabled={savingSpeaker}
                        className="p-1 rounded-md bg-[#88C9B9] text-[#232220] border border-[#232220] font-bold cursor-pointer"
                      >
                        <Check className="w-3 h-3" />
                      </button>
                    </form>
                  ) : (
                    <div className="inline-flex items-center gap-1">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border border-[#232220] text-xs font-extrabold ${pillClass}`}
                      >
                        <span>{seg.speakerName}</span>
                        {onRenameSpeaker && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setDraftSpeakerName(seg.speakerName);
                              setEditingSpeakerKey(seg.speakerKey);
                            }}
                            title="Rename speaker across this meeting"
                            className="opacity-75 hover:opacity-100 cursor-pointer"
                          >
                            <Edit3 className="w-3 h-3" />
                          </button>
                        )}
                      </span>
                    </div>
                  )}

                  {isHighlighted && (
                    <span className="text-[10px] font-extrabold text-[#E2725B] uppercase tracking-wider">
                      Evidence Match
                    </span>
                  )}

                  {isLatest && !interimText && !isHighlighted && (
                    <span className="vx-tape-tag text-[10px]">Latest Turn</span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={(e) => handleCopyTurn(e, seg)}
                  title="Copy quote"
                  className="sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100 p-1.5 rounded-lg bg-[#FAF7F2] hover:bg-[#E5DEC9] border border-[#232220]/40 text-[#57534E] hover:text-[#232220] transition cursor-pointer"
                >
                  {copiedId === seg.id ? (
                    <Check className="w-3 h-3 text-[#3B7A9E]" />
                  ) : (
                    <Copy className="w-3 h-3" />
                  )}
                </button>
              </div>

              <p className="text-sm text-[#232220] font-medium leading-relaxed break-words">
                {seg.text}
              </p>

              {translatedText && (
                <div className="mt-2 p-2.5 rounded-lg bg-[#E5DEC9]/80 border-l-[3px] border-[#3B7A9E] space-y-0.5">
                  <div className="flex items-center space-x-1 text-[10px] font-extrabold uppercase tracking-wider text-[#3B7A9E]">
                    <Languages className="w-3 h-3" />
                    <span>{targetLanguageLabel || 'Live Translation'}</span>
                  </div>
                  <p className="text-sm text-[#232220] font-semibold leading-relaxed break-words">
                    {translatedText}
                  </p>
                </div>
              )}
            </div>
          );
        })}

        {interimText && (
          <div className="mt-3 p-3.5 rounded-xl border-[1.5px] border-dashed border-[#3B7A9E] bg-[#88C9B9]/20">
            <div className="flex items-center justify-between mb-1 text-xs text-[#3B7A9E] font-extrabold">
              <div className="flex items-center space-x-2">
                <span className="inline-flex items-end gap-0.5 h-3.5">
                  <span className="w-1 h-2 bg-[#3B7A9E] rounded-full animate-pulse" />
                  <span className="w-1 h-3.5 bg-[#E2725B] rounded-full animate-bounce" />
                  <span className="w-1 h-2.5 bg-[#88C9B9] rounded-full animate-pulse" />
                </span>
                <span>Active Speaker — Streaming Live...</span>
              </div>
              <span className="text-[10px] font-mono uppercase tracking-wider text-[#57534E]">
                16kHz Live
              </span>
            </div>
            <p className="text-sm sm:text-base text-[#232220] font-bold italic break-words">
              "{interimText}"
            </p>
          </div>
        )}
      </div>
    );
  }
);
