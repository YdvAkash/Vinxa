import React, { useState } from 'react';
import { Meeting } from '../types';
import { MeetingCard } from '../components/meetings/MeetingCard';
import { Calendar, Filter, ArrowUpDown } from 'lucide-react';
import { EmptyBeachChairIllustration } from '../components/ui/CoastalArtwork';

interface HistoryPageProps {
  meetings: Meeting[];
  onSelectMeeting: (meeting: Meeting) => void;
  onDeleteMeeting?: (meetingId: string) => void;
}

export const HistoryPage: React.FC<HistoryPageProps> = ({
  meetings,
  onSelectMeeting,
  onDeleteMeeting
}) => {
  const [platformFilter, setPlatformFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [sortBy, setSortBy] = useState<'NEWEST' | 'OLDEST' | 'MOST_TURNS'>('NEWEST');

  const filtered = meetings
    .filter((m) => (platformFilter === 'ALL' ? true : m.platform === platformFilter))
    .filter((m) => {
      if (statusFilter === 'ALL') return true;
      if (statusFilter === 'ANALYZED')
        return m.status === 'ANALYSIS_COMPLETED' || m.status === 'COMPLETED';
      if (statusFilter === 'ACTIVE') return m.status === 'RECORDING' || m.status === 'READY';
      return true;
    })
    .sort((a, b) => {
      if (sortBy === 'OLDEST') {
        return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      }
      if (sortBy === 'MOST_TURNS') {
        return (b.segmentCount ?? 0) - (a.segmentCount ?? 0);
      }
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });

  return (
    <div className="space-y-6">
      {/* Header & Filter Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 vx-sketch-card p-5 sm:p-6">
        <div>
          <h1 className="text-2xl font-display font-black text-[#232220] flex items-center space-x-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#88C9B9] border-[1.5px] border-[#232220] text-[#232220] flex items-center justify-center">
              <Calendar className="w-4 h-4" />
            </div>
            <span>Saved Sessions Archive</span>
          </h1>
          <p className="text-xs text-[#57534E] mt-1 font-semibold">
            Browse, filter, and revisit all your recorded meeting notes and AI summaries.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center space-x-1.5 vx-sketch-input px-3 py-2 flex-1 xs:flex-initial">
            <Filter className="w-3.5 h-3.5 text-[#3B7A9E] shrink-0" />
            <select
              value={platformFilter}
              onChange={(e) => setPlatformFilter(e.target.value)}
              aria-label="Filter by platform"
              className="w-full bg-transparent text-xs font-extrabold text-[#232220] focus:outline-none cursor-pointer"
            >
              <option value="ALL">All Platforms</option>
              <option value="GOOGLE_MEET">Google Meet</option>
              <option value="MICROSOFT_TEAMS">Microsoft Teams</option>
              <option value="ZOOM">Zoom</option>
            </select>
          </div>

          <div className="flex items-center space-x-1.5 vx-sketch-input px-3 py-2 flex-1 xs:flex-initial">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Filter by status"
              className="w-full bg-transparent text-xs font-extrabold text-[#232220] focus:outline-none cursor-pointer"
            >
              <option value="ALL">All Statuses</option>
              <option value="ANALYZED">Analyzed</option>
              <option value="ACTIVE">Active / Ready</option>
            </select>
          </div>

          <div className="flex items-center space-x-1.5 vx-sketch-input px-3 py-2 flex-1 xs:flex-initial">
            <ArrowUpDown className="w-3.5 h-3.5 text-[#3B7A9E] shrink-0" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              aria-label="Sort meetings"
              className="w-full bg-transparent text-xs font-extrabold text-[#232220] focus:outline-none cursor-pointer"
            >
              <option value="NEWEST">Newest First</option>
              <option value="OLDEST">Oldest First</option>
              <option value="MOST_TURNS">Most Spoken Turns</option>
            </select>
          </div>

          <span className="vx-tape-tag">
            {filtered.length} of {meetings.length}
          </span>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="p-14 text-center vx-sketch-card space-y-3">
          <EmptyBeachChairIllustration className="w-48 h-40" />
          <h3 className="text-xl font-hand font-bold text-[#232220]">
            {meetings.length === 0
              ? 'No sessions saved yet. Grab some memories! 🌊'
              : 'No Matching Meetings'}
          </h3>
          <p className="text-xs text-[#57534E] max-w-sm mx-auto">
            {meetings.length === 0
              ? 'Once you capture meetings with the Chrome Extension, completed transcripts and AI summaries will appear here.'
              : 'No meetings match the current filter criteria.'}
          </p>
          {meetings.length > 0 && (
            <div className="pt-2">
              <button
                type="button"
                onClick={() => {
                  setPlatformFilter('ALL');
                  setStatusFilter('ALL');
                }}
                className="vx-torn-btn vx-torn-sea"
              >
                Reset Filters
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((meeting) => (
            <MeetingCard
              key={meeting.id}
              meeting={meeting}
              onSelect={onSelectMeeting}
              onDelete={onDeleteMeeting}
            />
          ))}
        </div>
      )}
    </div>
  );
};
