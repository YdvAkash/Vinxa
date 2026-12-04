import React from 'react';
import { MeetingStatus } from '../../types';
import { Check } from 'lucide-react';

interface StatusBadgeProps {
  status: MeetingStatus;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status }) => {
  const getBadgeConfig = () => {
    switch (status) {
      case 'RECORDING':
        return {
          bg: 'bg-[#E2725B] text-[#FAF7F2] border-[#232220]',
          dot: 'bg-[#FAF7F2] animate-pulse',
          label: 'RECORDING',
          showCheck: false
        };
      case 'ANALYSIS_COMPLETED':
      case 'COMPLETED':
        return {
          bg: 'bg-[#88C9B9] text-[#232220] border-[#232220]',
          dot: 'bg-[#232220]',
          label: 'Analyzed',
          showCheck: true
        };
      case 'ANALYSIS_PENDING':
      case 'FINALIZING':
      case 'STOPPING':
        return {
          bg: 'bg-[#E5DEC9] text-[#232220] border-[#232220]',
          dot: 'bg-[#3B7A9E] animate-spin',
          label: 'Processing',
          showCheck: false
        };
      case 'CONSENT_REQUIRED':
        return {
          bg: 'bg-[#7C93A6] text-[#FAF7F2] border-[#232220]',
          dot: 'bg-[#FAF7F2]',
          label: 'Consent Needed',
          showCheck: false
        };
      default:
        return {
          bg: 'bg-[#E5DEC9] text-[#57534E] border-[#232220]',
          dot: 'bg-[#57534E]',
          label: status,
          showCheck: false
        };
    }
  };

  const config = getBadgeConfig();

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-extrabold border ${config.bg}`}
    >
      {config.showCheck ? (
        <Check className="w-3 h-3 mr-1 text-[#232220] stroke-[2.6]" />
      ) : (
        <span className={`w-2 h-2 rounded-full mr-1.5 ${config.dot}`} />
      )}
      {config.label}
    </span>
  );
};
