import React from 'react';
import { Platform } from '../../types';
import meetIconUrl from '../../assets/meet_icon.png';
import teamsIconUrl from '../../assets/teams_icon.png';
import zoomIconUrl from '../../assets/zoom_icon.png';

interface PlatformBadgeProps {
  platform: Platform;
}

export const getPlatformIconUrl = (platform: Platform): string => {
  switch (platform) {
    case 'GOOGLE_MEET':
      return meetIconUrl;
    case 'MICROSOFT_TEAMS':
      return teamsIconUrl;
    case 'ZOOM':
    default:
      return zoomIconUrl;
  }
};

export const PlatformIcon: React.FC<{ platform: Platform; className?: string }> = ({
  platform,
  className = 'w-8 h-8'
}) => {
  const iconUrl = getPlatformIconUrl(platform);
  const title =
    platform === 'GOOGLE_MEET'
      ? 'Google Meet'
      : platform === 'MICROSOFT_TEAMS'
      ? 'Microsoft Teams'
      : 'Zoom';

  return (
    <div
      className={`${className} rounded-xl bg-[#FAF7F2] border-[1.5px] border-[#232220] flex items-center justify-center shrink-0 shadow-[2px_2px_0px_rgba(35,34,32,0.14)] p-1.5`}
      title={title}
    >
      <img src={iconUrl} alt={title} className="w-full h-full object-contain" />
    </div>
  );
};

export const PlatformBadge: React.FC<PlatformBadgeProps> = ({ platform }) => {
  const getStyle = () => {
    switch (platform) {
      case 'GOOGLE_MEET':
        return 'text-[#232220] bg-[#88C9B9]/45 border-[#232220]';
      case 'MICROSOFT_TEAMS':
        return 'text-[#232220] bg-[#7C93A6]/35 border-[#232220]';
      case 'ZOOM':
        return 'text-[#232220] bg-[#E5DEC9] border-[#232220]';
      default:
        return 'text-[#57534E] bg-[#E5DEC9] border-[#232220]';
    }
  };

  const getLabel = () => {
    switch (platform) {
      case 'GOOGLE_MEET':
        return 'Google Meet';
      case 'MICROSOFT_TEAMS':
        return 'MS Teams';
      case 'ZOOM':
        return 'Zoom';
      default:
        return 'Meeting';
    }
  };

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-md text-[11px] font-bold border ${getStyle()}`}
    >
      {getLabel()}
    </span>
  );
};
