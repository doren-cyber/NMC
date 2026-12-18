import React, { useState } from 'react';

export const HistreeLogo: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const [imgError, setImgError] = useState(false);

  return (
    <div className="flex items-center select-none shrink-0 bg-white px-2.5 py-1 rounded-xs shadow-xs border border-[#2d8d79]/20">
      {!imgError ? (
        <img
          src="/assets/aistudio/HisTree-logo_09ec5f8c.png"
          alt="HISTree — Empowering Healthcare Through Innovation"
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className={`${compact ? 'h-6' : 'h-7'} w-auto object-contain block`}
        />
      ) : (
        <div className="leading-none px-1 py-0.5">
          <div className="text-[15px] font-extrabold tracking-tight whitespace-nowrap">
            <span className="text-[#1f7a64]">HIS</span>
            <span className="text-[#1e293b]">Tree</span>
          </div>
          {!compact && (
            <div className="text-[7.5px] font-semibold text-slate-600 tracking-tight whitespace-nowrap mt-0.5">
              Empowering Healthcare Through Innovation
            </div>
          )}
        </div>
      )}
    </div>
  );
};
