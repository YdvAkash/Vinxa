import React, { useState } from 'react';
import { ActionItem, WebhookDispatchResult } from '../../types';
import { api } from '../../services/api';
import {
  CheckSquare,
  Square,
  Calendar,
  User,
  Send,
  Check,
  Webhook
} from 'lucide-react';
import { EmptyBeachChairIllustration } from '../ui/CoastalArtwork';

interface ActionItemsViewProps {
  meetingId?: string;
  actionItems?: ActionItem[];
  onToggleStatus?: (id: string) => void;
  onEvidenceClick?: (segmentId: string) => void;
}

function formatDeadline(deadline: any): string | null {
  if (!deadline) return null;
  const str = String(deadline).trim();
  if (!str) return null;

  const d = new Date(str);
  if (!isNaN(d.getTime()) && str.includes('-')) {
    return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
  }
  return str;
}

export function parseJiraTaskDetails(rawText: string, index: number) {
  const ticketKey = `VX-${101 + index}`;
  let cleaned = (rawText || 'Action Item Deliverable').trim();
  let issueType = 'TASK';

  const typeMatch = cleaned.match(/^\[([A-Z0-9_-]+)\]\s*(.*)$/);
  if (typeMatch) {
    issueType = typeMatch[1].replace('JIRA-', '');
    cleaned = typeMatch[2].trim();
  }

  let summary = cleaned;
  let acceptanceCriteria =
    'Complete implementation according to meeting requirements, verify functionality, and update Jira issue status.';

  const splitParts = cleaned.split(/\s*(?:—|--|-)\s*(?:Deliverable|Acceptance Criteria|Scope):\s*/i);
  if (splitParts.length >= 2) {
    summary = splitParts[0].trim();
    acceptanceCriteria = splitParts.slice(1).join(' — ').trim();
  } else if (cleaned.includes(' — ')) {
    const dashParts = cleaned.split(' — ');
    summary = dashParts[0].trim();
    acceptanceCriteria = dashParts.slice(1).join(' — ').trim();
  }

  return {
    ticketKey,
    issueType,
    summary,
    acceptanceCriteria
  };
}

export const ActionItemsView: React.FC<ActionItemsViewProps> = ({
  meetingId,
  actionItems = [],
  onToggleStatus,
  onEvidenceClick
}) => {
  const [pushingId, setPushingId] = useState<string | null>(null);
  const [pushedMap, setPushedMap] = useState<Record<string, WebhookDispatchResult>>({});
  const [pushErrorMap, setPushErrorMap] = useState<Record<string, string>>({});
  const [pushingAll, setPushingAll] = useState(false);
  const [pushAllSummary, setPushAllSummary] = useState<string | null>(null);

  const getPriorityBadge = (priority: string = 'MEDIUM') => {
    switch (priority.toUpperCase()) {
      case 'HIGH':
        return 'bg-[#E2725B] text-[#FAF7F2] border-[#232220]';
      case 'LOW':
        return 'bg-[#E5DEC9] text-[#57534E] border-[#232220]';
      default:
        return 'bg-[#7C93A6] text-[#FAF7F2] border-[#232220]';
    }
  };

  const itemsList = Array.isArray(actionItems) ? actionItems : [];

  const handlePushSingle = async (item: ActionItem) => {
    const targetMeetingId = meetingId || item.meetingId;
    if (!targetMeetingId) return;
    setPushingId(item.id);
    setPushErrorMap((prev) => ({ ...prev, [item.id]: '' }));
    try {
      const res = await api.pushActionItemToWebhook(targetMeetingId, item.id);
      setPushedMap((prev) => ({ ...prev, [item.id]: res }));
      if (!res.success) {
        setPushErrorMap((prev) => ({
          ...prev,
          [item.id]: 'Unable to sync task to your project board right now.'
        }));
      }
    } catch (err: any) {
      setPushErrorMap((prev) => ({
        ...prev,
        [item.id]: err.message || 'Unable to sync task right now.'
      }));
    } finally {
      setPushingId(null);
    }
  };

  const handlePushAll = async () => {
    if (!meetingId || itemsList.length === 0) return;
    setPushingAll(true);
    setPushAllSummary(null);
    try {
      const res = await api.pushAllMeetingActionsToWebhook(meetingId);
      setPushAllSummary(`Synced ${res.succeeded} of ${res.total} task(s) to your project board.`);
      const nextMap: Record<string, WebhookDispatchResult> = { ...pushedMap };
      itemsList.forEach((it, idx) => {
        if (res.results && res.results[idx]) {
          nextMap[it.id] = res.results[idx];
        }
      });
      setPushedMap(nextMap);
    } catch {
      setPushAllSummary('Unable to sync tasks right now.');
    } finally {
      setPushingAll(false);
    }
  };

  if (itemsList.length === 0) {
    return (
      <div className="p-10 text-center vx-sketch-card space-y-2">
        <EmptyBeachChairIllustration className="w-36 h-28" />
        <p className="text-base font-hand font-bold text-[#232220]">
          No action items extracted for this meeting.
        </p>
        <p className="text-xs text-[#57534E]">
          Action items are generated automatically when deliverables, owners, or deadlines are discussed.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4 font-sans">
      {meetingId && itemsList.length > 0 && (
        <div className="p-4 vx-sketch-card flex flex-col xs:flex-row xs:items-center justify-between gap-3">
          <div className="flex items-center space-x-2 text-sm font-display font-black text-[#232220]">
            <Webhook className="w-4 h-4 text-[#3B7A9E] shrink-0" />
            <span>Jira Action Items</span>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {pushAllSummary && (
              <span className="text-xs font-extrabold text-[#3B7A9E]">{pushAllSummary}</span>
            )}
            <button
              type="button"
              onClick={handlePushAll}
              disabled={pushingAll}
              className="w-full xs:w-auto vx-ink-btn text-sm py-1.5 px-3.5"
            >
              <Send className="w-3.5 h-3.5" />
              <span>
                {pushingAll
                  ? 'Syncing All...'
                  : `Push All (${itemsList.length}) to Project Board`}
              </span>
            </button>
          </div>
        </div>
      )}

      {itemsList.map((item, idx) => {
        const isDone = (item.status || '').toUpperCase() === 'DONE';
        const rawTaskText = item.task || item.title || 'Action Item';
        const jira = parseJiraTaskDetails(rawTaskText, idx);
        const priority = (item.priority || 'MEDIUM').toUpperCase();
        const formattedDeadline = formatDeadline(item.deadline);
        const pushResult = pushedMap[item.id];
        const pushError = pushErrorMap[item.id];
        const isPushing = pushingId === item.id;

        return (
          <div
            key={item.id}
            className={`p-4 sm:p-5 vx-sketch-card transition ${
              isDone ? 'bg-[#E5DEC9]/55 opacity-75' : ''
            }`}
          >
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
              <div className="flex items-start space-x-3.5 flex-1 min-w-0">
                <button
                  type="button"
                  onClick={() => onToggleStatus?.(item.id)}
                  title={isDone ? 'Mark Jira task as TO DO' : 'Mark Jira task as DONE'}
                  className={`mt-0.5 p-1 rounded-lg hover:bg-[#E5DEC9] transition cursor-pointer ${
                    isDone ? 'text-[#3B7A9E]' : 'text-[#232220]'
                  }`}
                >
                  {isDone ? <CheckSquare className="w-5 h-5" /> : <Square className="w-5 h-5" />}
                </button>

                <div className="flex-1 min-w-0 space-y-2">
                  {/* Masking-Tape Jira Ticket Header Row */}
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="vx-tape-tag font-mono">
                      {jira.ticketKey} [{jira.issueType}]
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase tracking-wider border ${getPriorityBadge(
                        priority
                      )}`}
                    >
                      {priority}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase tracking-wider border border-[#232220] ${
                        isDone ? 'bg-[#88C9B9] text-[#232220]' : 'bg-[#FAF7F2] text-[#232220]'
                      }`}
                    >
                      {isDone ? 'DONE' : 'TO DO'}
                    </span>

                    {item.evidenceSegmentIds &&
                      item.evidenceSegmentIds.length > 0 &&
                      onEvidenceClick && (
                        <button
                          type="button"
                          onClick={() => onEvidenceClick(item.evidenceSegmentIds![0])}
                          className="vx-tape-tag hover:bg-[#88C9B9] cursor-pointer"
                        >
                          [Evidence →]
                        </button>
                      )}
                  </div>

                  {/* Jira Issue Summary Title */}
                  <p
                    className={`text-sm sm:text-base font-extrabold break-words ${
                      isDone ? 'line-through text-[#57534E]' : 'text-[#232220]'
                    }`}
                  >
                    {jira.summary}
                  </p>

                  {/* Deliverable & Acceptance Criteria Box */}
                  <div className="p-3 rounded-xl bg-[#E5DEC9]/65 border border-[#232220]/30 text-xs text-[#57534E] leading-relaxed">
                    <span className="font-extrabold text-[#232220]">Acceptance: </span>
                    <span>{jira.acceptanceCriteria}</span>
                  </div>

                  {/* Metadata Footer: Assignee & Due Date */}
                  <div className="flex flex-wrap items-center gap-4 pt-0.5 text-xs text-[#57534E]">
                    <div className="flex items-center space-x-1.5">
                      <User className="w-3.5 h-3.5 text-[#3B7A9E]" />
                      <span className="text-[#232220] font-extrabold">
                        @{item.assignee || 'Unassigned'}
                      </span>
                    </div>

                    <div className="flex items-center space-x-1.5">
                      <Calendar className="w-3.5 h-3.5 text-[#E2725B]" />
                      <span>Due:</span>
                      <span className="text-[#232220] font-bold">
                        {formattedDeadline || 'Current Sprint'}
                      </span>
                    </div>
                  </div>

                  {pushError && (
                    <p className="mt-2 text-xs text-[#E2725B] font-extrabold">{pushError}</p>
                  )}

                  {pushResult?.success && (
                    <p className="mt-2 text-xs text-[#3B7A9E] font-extrabold flex items-center space-x-1.5">
                      <Check className="w-3.5 h-3.5 shrink-0" />
                      <span>Task synced to connected project board</span>
                    </p>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2 self-stretch sm:self-start justify-end shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-dashed border-[#232220]/20">
                <button
                  type="button"
                  onClick={() => handlePushSingle(item)}
                  disabled={isPushing}
                  className="w-full sm:w-auto vx-torn-btn vx-torn-sea text-sm py-1.5 px-3.5"
                >
                  {pushResult?.success ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>Synced to Board</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-3.5 h-3.5" />
                      <span>{isPushing ? 'Syncing...' : 'Send to Project Board'}</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};
