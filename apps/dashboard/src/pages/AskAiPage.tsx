import React, { useState, useRef, useEffect } from 'react';
import { Meeting, CopilotAskResponse, CopilotChatTurn } from '../types';
import { api } from '../services/api';
import {
  Sparkles,
  Send,
  User,
  ArrowRight,
  RotateCcw,
  Filter,
  ShieldCheck
} from 'lucide-react';
import { VinxaCoastalEmblem } from '../components/ui/CoastalArtwork';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  responseMeta?: CopilotAskResponse;
}

interface AskAiPageProps {
  meetings: Meeting[];
  fixedMeeting?: Meeting;
  initialPrompt?: string | null;
  onClearInitialPrompt?: () => void;
  onSelectCitation?: (meetingId: string, segmentId?: string | null) => void;
}

const STARTER_QUESTIONS = [
  'What key decisions were confirmed across our past meetings?',
  'List all action items, who they are assigned to, and their priorities.',
  'What launch dates, milestones, or deadlines were discussed?',
  'Summarize the main discussion highlights and any open questions.'
];

function renderFormattedText(text: string) {
  const lines = text.split('\n');
  return (
    <div className="space-y-1.5 text-sm leading-relaxed text-[#232220]">
      {lines.map((line, idx) => {
        const trimmed = line.trim();
        if (!trimmed) return <div key={idx} className="h-1" />;

        if (trimmed.startsWith('### ')) {
          return (
            <h4 key={idx} className="text-[#3B7A9E] font-extrabold text-sm pt-2 pb-0.5">
              {trimmed.replace('### ', '')}
            </h4>
          );
        }
        if (trimmed.startsWith('## ')) {
          return (
            <h3
              key={idx}
              className="text-[#232220] font-display font-black text-base pt-2 pb-1"
            >
              {trimmed.replace('## ', '')}
            </h3>
          );
        }

        const isBullet =
          trimmed.startsWith('- ') || trimmed.startsWith('* ') || trimmed.startsWith('• ');
        const cleanLine = isBullet ? trimmed.substring(2) : trimmed;

        const parts = cleanLine.split(/(\*\*.*?\*\*|`.*?`)/g);
        const formattedParts = parts.map((part, pIdx) => {
          if (part.startsWith('**') && part.endsWith('**')) {
            return (
              <strong key={pIdx} className="text-[#232220] font-extrabold">
                {part.slice(2, -2)}
              </strong>
            );
          }
          if (part.startsWith('`') && part.endsWith('`')) {
            return (
              <code
                key={pIdx}
                className="px-1.5 py-0.5 rounded bg-[#E5DEC9] border border-[#232220]/35 text-[#232220] font-mono text-xs font-bold"
              >
                {part.slice(1, -1)}
              </code>
            );
          }
          return <span key={pIdx}>{part}</span>;
        });

        if (isBullet) {
          return (
            <div key={idx} className="flex items-start space-x-2 pl-1">
              <span className="text-[#3B7A9E] font-extrabold mt-0.5">•</span>
              <span className="flex-1">{formattedParts}</span>
            </div>
          );
        }

        return <p key={idx}>{formattedParts}</p>;
      })}
    </div>
  );
}

export const AskAiPage: React.FC<AskAiPageProps> = ({
  meetings,
  fixedMeeting,
  initialPrompt,
  onClearInitialPrompt,
  onSelectCitation
}) => {
  const [selectedMeetingId, setSelectedMeetingId] = useState<string>(
    fixedMeeting ? fixedMeeting.id : 'ALL'
  );
  const [question, setQuestion] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (fixedMeeting) {
      setSelectedMeetingId(fixedMeeting.id);
    }
  }, [fixedMeeting]);

  useEffect(() => {
    if (initialPrompt && initialPrompt.trim()) {
      const promptToRun = initialPrompt.trim();
      onClearInitialPrompt?.();
      handleAsk(promptToRun);
    }
  }, [initialPrompt]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  const handleAsk = async (promptText?: string) => {
    const q = (promptText ?? question).trim();
    if (!q || isLoading) return;

    setError(null);
    if (!promptText) setQuestion('');

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: q,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    const historyTurns: CopilotChatTurn[] = messages.map((m) => ({
      role: m.role,
      content: m.content
    }));

    setMessages((prev) => [...prev, userMsg]);
    setIsLoading(true);

    try {
      const targetId = selectedMeetingId === 'ALL' ? null : selectedMeetingId;
      const res = await api.askCopilot(q, targetId, historyTurns);

      const aiMsg: ChatMessage = {
        id: `ai-${Date.now()}`,
        role: 'assistant',
        content: res.answer,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        responseMeta: res
      };

      setMessages((prev) => [...prev, aiMsg]);
    } catch (err: any) {
      setError(err.message || 'Failed to get an answer from Vinxa AI Copilot.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleClear = () => {
    setMessages([]);
    setError(null);
  };

  const activeScopeMeeting =
    selectedMeetingId !== 'ALL'
      ? meetings.find((m) => m.id === selectedMeetingId) || fixedMeeting
      : null;

  return (
    <div className="flex flex-col h-full space-y-4">
      {/* Header Banner (matches approved Screen 7) */}
      {!fixedMeeting && (
        <div className="p-5 sm:p-6 vx-sketch-card flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center space-x-2 text-[#E2725B] text-[11px] font-extrabold uppercase tracking-wider">
              <Sparkles className="w-4 h-4" />
              <span>Vinxa AI Meeting Assistant</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-display font-black text-[#232220] tracking-tight">
              Ask Anything Across Your Past Meetings
            </h1>
            <p className="text-[#57534E] text-xs font-semibold">
              Get instant answers grounded in your saved meeting transcripts, confirmed decisions, and Jira action items.
            </p>
          </div>

          {/* Scope Selector */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div className="flex items-center space-x-2 vx-sketch-input px-3 py-1.5 flex-1 sm:flex-initial min-w-0">
              <Filter className="w-3.5 h-3.5 text-[#3B7A9E] shrink-0" />
              <span className="text-xs text-[#57534E] font-bold shrink-0">Scope:</span>
              <select
                value={selectedMeetingId}
                onChange={(e) => setSelectedMeetingId(e.target.value)}
                className="bg-transparent text-xs font-extrabold text-[#232220] focus:outline-none w-full sm:max-w-[230px] truncate cursor-pointer"
              >
                <option value="ALL">All Past Meetings ({meetings.length} sessions)</option>
                {meetings.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.title} ({new Date(m.createdAt).toLocaleDateString()})
                  </option>
                ))}
              </select>
            </div>

            {messages.length > 0 && (
              <button
                type="button"
                onClick={handleClear}
                title="Clear conversation"
                className="vx-ink-btn text-sm py-1.5 px-3"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Clear Chat</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Torn Masking-Tape Starter Prompt Chips Row (matches Screen 7) */}
      <div className="flex flex-wrap items-center gap-2.5">
        {STARTER_QUESTIONS.map((q, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => handleAsk(q)}
            className="px-3.5 py-2 rounded-lg bg-[#E5DEC9] hover:bg-[#88C9B9]/65 border-[1.5px] border-[#232220] shadow-[1.5px_2px_0px_rgba(35,34,32,0.15)] text-xs font-hand font-bold text-[#232220] flex items-center gap-1.5 transition cursor-pointer text-left"
          >
            <span>{q}</span>
            <ArrowRight className="w-3 h-3 shrink-0" />
          </button>
        ))}
      </div>

      {/* Main Sketchbook Chat Container */}
      <div className="flex-1 vx-sketch-card flex flex-col overflow-hidden min-h-[430px] sm:min-h-[470px]">
        {/* Scope status bar */}
        <div className="px-4 sm:px-5 py-2.5 bg-[#E5DEC9]/65 border-b border-dashed border-[#232220]/25 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center space-x-2 text-[#57534E] min-w-0">
            <ShieldCheck className="w-4 h-4 text-[#3B7A9E] shrink-0" />
            <span className="truncate">
              Searching journal:{' '}
              <strong className="text-[#232220]">
                {activeScopeMeeting
                  ? `"${activeScopeMeeting.title}"`
                  : `All Past Meetings (${meetings.length} sessions)`}
              </strong>
            </span>
          </div>
          {fixedMeeting && messages.length > 0 && (
            <button
              type="button"
              onClick={handleClear}
              className="text-[#232220] hover:text-[#E2725B] flex items-center space-x-1 text-xs font-extrabold shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset Chat</span>
            </button>
          )}
        </div>

        {/* Messages Area */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
          {messages.length === 0 ? (
            <div className="py-10 max-w-xl mx-auto text-center space-y-3">
              <div className="flex justify-center">
                <VinxaCoastalEmblem size={58} />
              </div>
              <h3 className="text-lg sm:text-xl font-display font-black text-[#232220]">
                {activeScopeMeeting
                  ? `Ask AI about "${activeScopeMeeting.title}"`
                  : 'What would you like to know from your meeting journal?'}
              </h3>
              <p className="text-xs text-[#57534E] max-w-md mx-auto leading-relaxed">
                Click any torn-paper starter prompt above or type your own question below to search across transcripts, decisions, and Jira deliverables.
              </p>
            </div>
          ) : (
            messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex items-start gap-3 ${
                  msg.role === 'user' ? 'justify-end' : 'justify-start'
                }`}
              >
                {msg.role === 'assistant' && <VinxaCoastalEmblem size={34} className="mt-1" />}

                <div
                  className={`max-w-3xl rounded-2xl p-4 break-words border-[1.5px] border-[#232220] shadow-[2.5px_3px_0px_rgba(35,34,32,0.14)] ${
                    msg.role === 'user'
                      ? 'bg-[#E5DEC9] text-[#232220] font-semibold ml-4 sm:ml-12'
                      : 'bg-[#FAF7F2] text-[#232220] mr-2 sm:mr-4 flex-1 min-w-0 space-y-3'
                  }`}
                >
                  {msg.role === 'user' ? (
                    <div className="space-y-1">
                      <div className="text-[10px] font-hand text-[#57534E] text-right">
                        You · {msg.timestamp}
                      </div>
                      <p className="text-sm leading-relaxed">{msg.content}</p>
                    </div>
                  ) : (
                    <>
                      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-dashed border-[#232220]/20">
                        <span className="font-display font-black text-sm text-[#232220]">
                          Vinxa AI
                        </span>
                        {msg.responseMeta && (
                          <span className="px-2.5 py-0.5 rounded-full bg-[#88C9B9] border border-[#232220] text-[10px] font-extrabold text-[#232220]">
                            {msg.responseMeta.confidence} CONFIDENCE ·{' '}
                            {msg.responseMeta.meetingsAnalyzed} Meetings Analyzed
                          </span>
                        )}
                      </div>

                      {renderFormattedText(msg.content)}

                      {msg.responseMeta?.citations &&
                        msg.responseMeta.citations.length > 0 &&
                        onSelectCitation && (
                          <div className="pt-2 flex flex-wrap gap-2">
                            {msg.responseMeta.citations.slice(0, 3).map((cit, cIdx) => (
                              <button
                                key={cIdx}
                                type="button"
                                onClick={() => onSelectCitation(cit.meetingId, cit.segmentId)}
                                className="vx-tape-tag hover:bg-[#88C9B9] cursor-pointer text-[#3B7A9E]"
                              >
                                ▷ Jump to {cit.meetingTitle} →
                              </button>
                            ))}
                          </div>
                        )}
                    </>
                  )}
                </div>

                {msg.role === 'user' && (
                  <div className="w-8 h-8 rounded-full bg-[#7C93A6] border-[1.5px] border-[#232220] flex items-center justify-center text-[#FAF7F2] shrink-0 mt-1">
                    <User className="w-4 h-4" />
                  </div>
                )}
              </div>
            ))
          )}

          {isLoading && (
            <div className="flex items-start gap-3">
              <VinxaCoastalEmblem size={34} />
              <div className="p-3.5 sm:p-4 rounded-xl bg-[#E5DEC9]/75 border-[1.5px] border-[#232220] text-xs font-bold text-[#232220] flex items-center space-x-2">
                <span className="w-2 h-2 rounded-full bg-[#E2725B] animate-ping shrink-0" />
                <span>Reviewing your meeting journal, decisions, and Jira tasks...</span>
              </div>
            </div>
          )}

          {error && (
            <div className="p-3.5 rounded-xl bg-[#E2725B]/20 border-[1.5px] border-[#E2725B] text-xs font-bold text-[#232220]">
              {error}
            </div>
          )}

          <div ref={bottomRef} />
        </div>

        {/* Bottom Sketchbook Prompt Bar */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleAsk();
          }}
          className="p-3 sm:p-4 bg-[#FAF7F2] border-t-[1.5px] border-[#232220] flex flex-col xs:flex-row items-stretch xs:items-center gap-2.5 sm:gap-3"
        >
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            disabled={isLoading}
            placeholder={
              activeScopeMeeting
                ? `Ask a question about "${activeScopeMeeting.title}"...`
                : 'Ask a question across your transcripts, decisions, and action items...'
            }
            className="flex-1 vx-sketch-input px-3.5 sm:px-4 py-2.5 text-xs font-semibold min-w-0"
          />
          <button
            type="submit"
            disabled={!question.trim() || isLoading}
            className="vx-torn-btn vx-torn-coral py-2.5 px-5 shrink-0"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Ask Vinxa →</span>
          </button>
        </form>
      </div>
    </div>
  );
};
