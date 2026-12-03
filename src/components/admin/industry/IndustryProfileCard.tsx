import React from 'react';
import { Building2 } from 'lucide-react';
import { IndustryProfile, IndustryType } from '../../../data/industryProfiles';
import { ICON_MAP } from './industrySelectorConstants';

interface IndustryProfileCardProps {
  industryKey: IndustryType;
  profile: IndustryProfile;
  isSelected: boolean;
  isCurrentInDb: boolean;
  industryIndex: number;
  renderLocal: (val: any) => string;
  onSelect: (key: IndustryType) => void;
  t?: (key: string) => string;
}

export const IndustryProfileCard: React.FC<IndustryProfileCardProps> = ({
  industryKey,
  profile,
  isSelected,
  isCurrentInDb,
  industryIndex,
  renderLocal,
  onSelect,
  t = (k: string) => k,
}) => {
  const IconComp = ICON_MAP[profile.iconName] || Building2;

  return (
    <button
      type="button"
      onClick={() => onSelect(industryKey)}
      className={`p-3.5 rounded-2xl border text-left transition-all relative flex flex-col justify-between gap-3 cursor-pointer ${
        isSelected
          ? 'bg-emerald-50/90 border-emerald-600 ring-2 ring-emerald-600/30 shadow-xs'
          : 'bg-slate-50/60 border-slate-200/80 hover:bg-slate-100/90 hover:border-slate-300'
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className={`p-2 rounded-xl shrink-0 ${isSelected ? 'bg-emerald-700 text-white' : 'bg-white text-slate-700 border border-slate-200'}`}>
          <IconComp className="w-4.5 h-4.5" />
        </div>
        <div className="flex flex-col items-end gap-1">
          <span className="text-[9px] font-mono font-bold text-slate-400">
            #{industryIndex}
          </span>
          {isCurrentInDb && (
            <span className="bg-emerald-700 text-white text-[8px] font-black px-2 py-0.5 rounded-full uppercase tracking-wider">
              {t('ind_active_badge') || 'Active'}
            </span>
          )}
        </div>
      </div>

      <div>
        <span className="text-[9px] font-extrabold uppercase tracking-wider text-slate-400 block truncate">
          {renderLocal(profile.groupName) || profile.group}
        </span>
        <h5 className="text-xs font-bold text-slate-900 leading-snug mt-0.5">
          {renderLocal(profile.name)}
        </h5>
        <p className="text-[10px] text-slate-500 mt-1 line-clamp-2 leading-relaxed">
          {renderLocal(profile.description)}
        </p>
      </div>

      <div className="pt-2 border-t border-slate-200/60 flex items-center justify-between text-[10px]">
        <span className="text-slate-500 font-mono">
          {t('ind_unit_label') || 'Unit:'} <strong className="text-slate-800">{profile.defaultUnit}</strong>
        </span>
        <span className="text-emerald-700 font-bold bg-white px-1.5 py-0.5 rounded border border-emerald-100">
          {profile.attributes.length} {t('ind_specs_label') || 'Specs'}
        </span>
      </div>
    </button>
  );
};
