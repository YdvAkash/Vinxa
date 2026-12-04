import React from 'react';
import { MeetingSummary } from '../../types';
import { Check, HelpCircle, Lightbulb, Sparkles, FileText } from 'lucide-react';

interface SummaryViewProps {
  summary?: MeetingSummary;
  onEvidenceClick?: (segmentId: string) => void;
}

export const SummaryView: React.FC<SummaryViewProps> = ({ summary, onEvidenceClick }) => {
  if (!summary) {
    return (
      <div className="p-10 text-center text-[#57534E] vx-sketch-card font-hand text-base">
        AI Meeting Intelligence pending or meeting is currently active. Click "Regenerate" above to synthesize notes.
      </div>
    );
  }

  const rawOverview = (summary.overview || '').trim();
  const paragraphs = rawOverview
    ? rawOverview
        .split(/\n\n+/)
        .map((p) => p.trim())
        .filter(Boolean)
    : [];
  const wordCount = rawOverview ? rawOverview.split(/\s+/).filter(Boolean).length : 0;

  return (
    <div className="space-y-5">
      {/* Comprehensive Executive Overview + Confirmed Decisions Card (matches Screen 6 & 05_session_detail) */}
      <div className="p-6 vx-sketch-card space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-dashed border-[#232220]/25">
          <div className="flex items-center space-x-2">
            <Sparkles className="w-5 h-5 text-[#E2725B]" />
            <h3 className="text-lg font-display font-black text-[#232220]">AI Summary</h3>
          </div>
          {wordCount > 0 && (
            <span className="vx-tape-tag">
              <FileText className="w-3 h-3" />
              <span>Detailed Journal · {wordCount} words</span>
            </span>
          )}
        </div>

        <div className="space-y-3 text-sm text-[#232220] leading-relaxed font-medium">
          {paragraphs.length > 0 ? (
            paragraphs.map((para, idx) => (
              <p key={idx} className="leading-relaxed">
                {para}
              </p>
            ))
          ) : (
            <p className="leading-relaxed">{rawOverview}</p>
          )}
        </div>

        {/* Confirmed Decisions inside Summary Card with Sea-Glass Check Circles & Masking-Tape Evidence */}
        {summary.decisions && summary.decisions.length > 0 && (
          <div className="pt-4 vx-dashed-rule space-y-3">
            <div className="text-xs font-hand font-bold uppercase tracking-widest text-[#3B7A9E]">
              CONFIRMED DECISIONS
            </div>
            <div className="space-y-2.5">
              {summary.decisions.map((dec, index) => (
                <div
                  key={index}
                  className="p-3.5 rounded-xl bg-[#E5DEC9]/55 border border-[#232220]/40 flex flex-col sm:flex-row sm:items-start justify-between gap-2.5"
                >
                  <div className="flex items-start space-x-2.5 min-w-0">
                    <span className="w-5 h-5 rounded-full bg-[#88C9B9] border border-[#232220] flex items-center justify-center shrink-0 mt-0.5">
                      <Check className="w-3 h-3 text-[#232220] stroke-[2.8]" />
                    </span>
                    <div className="space-y-1 min-w-0">
                      <p className="text-sm font-extrabold text-[#232220]">{dec.decision}</p>
                      {dec.reason && (
                        <p className="text-xs text-[#57534E] leading-relaxed">{dec.reason}</p>
                      )}
                    </div>
                  </div>

                  {dec.evidenceSegmentIds &&
                    dec.evidenceSegmentIds.length > 0 &&
                    onEvidenceClick && (
                      <button
                        type="button"
                        onClick={() => onEvidenceClick(dec.evidenceSegmentIds[0])}
                        className="vx-tape-tag hover:bg-[#88C9B9] transition cursor-pointer shrink-0 self-start"
                        title="Jump to spoken transcript proof"
                      >
                        [Evidence #{index + 1} →]
                      </button>
                    )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Key Points */}
      {summary.keyPoints && summary.keyPoints.length > 0 && (
        <div className="p-6 vx-sketch-card space-y-3">
          <div className="flex items-center space-x-2 text-sm font-hand font-bold uppercase tracking-wider text-[#232220]">
            <Lightbulb className="w-4 h-4 text-[#E2725B]" />
            <span>Key Discussion Highlights</span>
          </div>
          <ul className="space-y-2">
            {summary.keyPoints.map((point, index) => (
              <li key={index} className="flex items-start space-x-2.5 text-sm text-[#232220]">
                <span className="text-[#3B7A9E] mt-0.5 font-extrabold">•</span>
                <span>{point}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Open Questions */}
      {summary.openQuestions && summary.openQuestions.length > 0 && (
        <div className="p-6 vx-sketch-card space-y-3">
          <div className="flex items-center space-x-2 text-sm font-hand font-bold uppercase tracking-wider text-[#3B7A9E]">
            <HelpCircle className="w-4 h-4 text-[#3B7A9E]" />
            <span>Open Questions &amp; Follow-ups</span>
          </div>
          <ul className="space-y-2">
            {summary.openQuestions.map((q, index) => (
              <li key={index} className="flex items-start space-x-2.5 text-sm text-[#232220]">
                <span className="text-[#E2725B] mt-0.5 font-extrabold">?</span>
                <span>{q}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};
