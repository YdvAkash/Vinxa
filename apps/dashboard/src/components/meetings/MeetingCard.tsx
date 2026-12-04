import React, { useState } from 'react';
import { Meeting } from '../../types';
import { StatusBadge } from '../ui/StatusBadge';
import { PlatformIcon, PlatformBadge } from '../ui/PlatformBadge';
import { api } from '../../services/api';
import {
  Calendar,
  ChevronRight,
  Users,
  Trash2,
  MessageSquareText,
  CheckCircle2,
  CheckSquare,
  Link2,
  Check
} from 'lucide-react';

interface MeetingCardProps {
  meeting: Meeting;
  onSelect: (meeting: Meeting) => void;
  onDelete?: (meetingId: string) => void;
}

export const MeetingCard: React.FC<MeetingCardProps> = ({ meeting, onSelect, onDelete }) => {
  const [copiedShare, setCopiedShare] = useState(false);

  const handleQuickShare = async (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      const updated = await api.enablePublicShare(meeting.id);
      if (updated.shareToken) {
        await navigator.clipboard.writeText(
          `${window.location.origin}/?share=${updated.shareToken}`
        );
        setCopiedShare(true);
        setTimeout(() => setCopiedShare(false), 2500);
      }
    } catch {}
  };

  const formattedDate = new Date(meeting.createdAt).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });

  const formattedTime = new Date(meeting.createdAt).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit'
  });

  const speakerCount =
    meeting.participantCount ?? (meeting.participants ? meeting.participants.length : 0);
  const turnCount = meeting.segmentCount ?? 0;
  const decisionCount = meeting.decisionCount ?? (meeting.summary?.decisions?.length || 0);
  const actionCount = meeting.actionItemCount ?? (meeting.summary?.actionItems?.length || 0);

  const handleDelete = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (onDelete && window.confirm(`Delete meeting session "${meeting.title}"?`)) {
      onDelete(meeting.id);
    }
  };

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onSelect(meeting)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect(meeting);
        }
      }}
      className="p-5 vx-sketch-card vx-sketch-card-hover cursor-pointer group relative flex flex-col justify-between gap-4 focus:outline-none"
    >
      <div>
        <div className="flex items-start justify-between gap-2 mb-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <PlatformIcon platform={meeting.platform} className="w-8 h-8" />
            <PlatformBadge platform={meeting.platform} />
            <StatusBadge status={meeting.status} />
          </div>
          <div className="flex items-center space-x-1 shrink-0">
            <button
              type="button"
              onClick={handleQuickShare}
              title="Copy public share link"
              className="p-1.5 rounded-lg hover:bg-[#E5DEC9] text-[#57534E] hover:text-[#232220] transition cursor-pointer"
            >
              {copiedShare ? (
                <Check className="w-3.5 h-3.5 text-[#3B7A9E]" />
              ) : (
                <Link2 className="w-3.5 h-3.5" />
              )}
            </button>
            {onDelete && (
              <button
                type="button"
                onClick={handleDelete}
                aria-label={`Delete ${meeting.title}`}
                className="p-1.5 rounded-lg hover:bg-[#E2725B]/20 text-[#57534E] hover:text-[#E2725B] sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100 transition cursor-pointer"
                title="Delete session"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}
            <ChevronRight className="w-4 h-4 text-[#57534E] group-hover:text-[#232220] group-hover:translate-x-0.5 transition" />
          </div>
        </div>

        <h3 className="font-extrabold text-sm sm:text-base text-[#232220] group-hover:text-[#3B7A9E] transition line-clamp-2 leading-snug">
          {meeting.title}
        </h3>
      </div>

      <div className="space-y-2.5 pt-3 vx-dashed-rule">
        {/* Masking-Tape & Coastal Intelligence Pills */}
        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
          {turnCount > 0 && (
            <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-md bg-[#7C93A6] text-[#FAF7F2] border border-[#232220] font-bold">
              <MessageSquareText className="w-3 h-3" />
              <span>{turnCount} turns</span>
            </span>
          )}
          {decisionCount > 0 && (
            <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-md bg-[#88C9B9]/65 text-[#232220] border border-[#232220] font-bold">
              <CheckCircle2 className="w-3 h-3" />
              <span>
                {decisionCount} decision{decisionCount > 1 ? 's' : ''}
              </span>
            </span>
          )}
          {actionCount > 0 && (
            <span className="vx-tape-tag">
              <CheckSquare className="w-3 h-3 text-[#E2725B]" />
              <span>
                {actionCount} task{actionCount > 1 ? 's' : ''}
              </span>
            </span>
          )}
        </div>

        {/* Date & Speakers Footer */}
        <div className="flex items-center justify-between text-xs text-[#57534E] font-semibold">
          <div className="flex items-center space-x-1.5">
            <Calendar className="w-3.5 h-3.5" />
            <span>
              {formattedDate} · {formattedTime}
            </span>
          </div>
          <div className="flex items-center space-x-1">
            <Users className="w-3.5 h-3.5" />
            <span>
              {speakerCount} {speakerCount === 1 ? 'speaker' : 'speakers'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
