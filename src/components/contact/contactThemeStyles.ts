import { resolveTemplateRenderArchetype } from '../../utils/templateHelper';

export interface ContactThemeStyles {
  isMinimalist: boolean;
  isSage: boolean;
  isSpice: boolean;
  isGold: boolean;
  isNordic: boolean;
  isAmber: boolean;
  isRoyal: boolean;
  isOcean: boolean;
  isVintage: boolean;
  isEmerald: boolean;
  cardClass: string;
  inputClass: string;
  textClass: string;
  labelClass: string;
  sectionBg: string;
  mapBorderClass: string;
  headingFontClass: string;
}

export function getContactThemeStyles(layout: string, siteTemplates?: any[]): ContactThemeStyles {
  const normLayout = resolveTemplateRenderArchetype(layout, siteTemplates);
  const isMinimalist = normLayout === 'minimalist';
  const isSage = normLayout === 'sage';
  const isSpice = normLayout === 'spice';
  const isGold = normLayout === 'gold';
  const isNordic = normLayout === 'nordic';
  const isAmber = normLayout === 'amber';
  const isRoyal = normLayout === 'royal';
  const isOcean = normLayout === 'ocean';
  const isVintage = normLayout === 'vintage';
  const isEmerald = !isMinimalist && !isSage && !isSpice && !isGold && !isNordic && !isAmber && !isRoyal && !isOcean && !isVintage;

  let cardClass = 'bg-white rounded-3xl p-6 border border-slate-200/80 shadow-3xs';
  let inputClass = 'w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs focus:outline-none focus:ring-1 mt-1';
  let textClass = 'text-slate-900';
  let labelClass = 'block text-[10px] font-bold text-slate-400 uppercase';
  let sectionBg = 'bg-white';
  let mapBorderClass = 'rounded-3xl border border-slate-300';
  let headingFontClass = 'font-sans';

  if (isMinimalist) {
    cardClass = 'bg-white p-6 border-2 border-slate-950 font-mono';
    inputClass = 'w-full bg-stone-50 border-2 border-slate-950 rounded-none px-3 py-2.5 text-xs focus:outline-none focus:bg-white mt-1 font-mono text-slate-950';
    textClass = 'text-slate-950';
    labelClass = 'block text-[10px] font-black text-slate-950 uppercase font-mono';
    sectionBg = 'bg-stone-50 text-slate-900 font-mono';
    mapBorderClass = 'border-2 border-slate-950 rounded-none';
    headingFontClass = 'font-mono font-black uppercase';
  } else if (isSage) {
    cardClass = 'bg-white rounded-[32px] p-6 border border-[#dee6e1] shadow-sm text-[#2c3e35]';
    inputClass = 'w-full bg-[#fcfbf9] border border-[#dee6e1] rounded-2xl px-3 py-2.5 text-xs focus:outline-none focus:ring-1 focus:ring-[#2a4d3f] mt-1 text-[#2c3e35]';
    textClass = 'text-[#1c352d]';
    labelClass = 'block text-[10px] font-bold text-[#5a6f62] uppercase';
    sectionBg = 'bg-[#faf9f6]';
    mapBorderClass = 'rounded-[32px] border border-[#dee6e1]';
    headingFontClass = 'font-sans font-extrabold';
  } else if (isSpice) {
    cardClass = 'bg-white rounded-2xl p-6 border border-[#ebdcc8] shadow-2xs text-stone-800 font-serif';
    inputClass = 'w-full bg-[#faf8f5] border border-[#ebdcc8] rounded-xl px-3 py-2.5 text-xs focus:outline-none focus:ring-1 focus:ring-[#934a24] mt-1 text-stone-900 font-sans';
    textClass = 'text-[#723214]';
    labelClass = 'block text-[10px] font-bold text-[#934a24] uppercase font-sans';
    sectionBg = 'bg-[#faf6f0]';
    mapBorderClass = 'rounded-2xl border border-[#ebdcc8]';
    headingFontClass = 'font-serif font-bold';
  } else if (isGold) {
    cardClass = 'bg-slate-900/60 p-6 rounded-2xl border border-amber-600/15 text-slate-100';
    inputClass = 'w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-xs focus:outline-none focus:border-amber-500/50 mt-1 text-white';
    textClass = 'text-white';
    labelClass = 'block text-[10px] font-bold text-amber-500 uppercase';
    sectionBg = 'bg-slate-950 text-slate-100';
    mapBorderClass = 'rounded-2xl border border-amber-600/20';
    headingFontClass = 'font-sans font-black uppercase tracking-tight';
  } else if (isNordic) {
    cardClass = 'bg-[#f3f1eb] rounded-2xl p-6 border border-emerald-200/60 text-emerald-950 font-sans';
    inputClass = 'w-full bg-[#FAF9F5] border border-emerald-200 rounded-xl px-3 py-2.5 text-xs focus:outline-none focus:ring-1 focus:ring-emerald-800 mt-1 text-emerald-950';
    textClass = 'text-emerald-900';
    labelClass = 'block text-[10px] font-bold text-emerald-800 uppercase';
    sectionBg = 'bg-[#FAF9F5]';
    mapBorderClass = 'rounded-2xl border border-emerald-200';
    headingFontClass = 'font-sans font-extrabold';
  } else if (isAmber) {
    cardClass = 'bg-[#141210] p-6 rounded-none border border-amber-500/20 text-amber-500 font-mono';
    inputClass = 'w-full bg-stone-950 border border-amber-500/30 rounded-none px-3 py-2.5 text-xs focus:outline-none focus:border-amber-500 mt-1 text-amber-400 font-mono';
    textClass = 'text-amber-500';
    labelClass = 'block text-[10px] font-bold text-amber-400 uppercase font-mono';
    sectionBg = 'bg-stone-950 text-amber-500 font-mono';
    mapBorderClass = 'border-2 border-amber-500 rounded-none';
    headingFontClass = 'font-mono font-black uppercase tracking-tight';
  } else if (isRoyal) {
    cardClass = 'bg-[#FCFBF8] rounded-2xl p-6 border border-amber-200 shadow-sm text-amber-950 font-serif';
    inputClass = 'w-full bg-[#FAF5EE] border border-amber-200 rounded-xl px-3 py-2.5 text-xs focus:outline-none focus:ring-1 focus:ring-amber-700 mt-1 text-amber-950 font-sans';
    textClass = 'text-amber-950';
    labelClass = 'block text-[10px] font-bold text-amber-800 uppercase font-sans';
    sectionBg = 'bg-[#FCFBF8] text-amber-950';
    mapBorderClass = 'rounded-2xl border border-amber-200';
    headingFontClass = 'font-serif font-black tracking-tight';
  } else if (isOcean) {
    cardClass = 'bg-[#E0F2FE] rounded-3xl p-6 border border-sky-100 text-sky-950 font-sans';
    inputClass = 'w-full bg-white border border-sky-200 rounded-2xl px-3 py-2.5 text-xs focus:outline-none focus:ring-1 focus:ring-sky-800 mt-1 text-sky-950';
    textClass = 'text-sky-900';
    labelClass = 'block text-[10px] font-bold text-sky-800 uppercase';
    sectionBg = 'bg-[#F0F9FF]';
    mapBorderClass = 'rounded-[32px] border border-sky-100';
    headingFontClass = 'font-sans font-extrabold';
  } else if (isVintage) {
    cardClass = 'bg-[#FCF9F3] p-6 rounded-none border border-amber-900/15 text-amber-950 font-serif';
    inputClass = 'w-full bg-[#FAF6EE] border border-amber-900/20 rounded-none px-3 py-2.5 text-xs focus:outline-none focus:ring-1 focus:ring-amber-900 mt-1 text-amber-950 font-serif';
    textClass = 'text-amber-950';
    labelClass = 'block text-[10px] font-bold text-amber-900 uppercase font-sans';
    sectionBg = 'bg-[#FAF6EE] text-amber-950 font-serif border-double border-8 border-amber-900/10 rounded-lg m-4';
    mapBorderClass = 'border border-amber-900/20 rounded-none';
    headingFontClass = 'font-serif font-bold';
  }

  return {
    isMinimalist,
    isSage,
    isSpice,
    isGold,
    isNordic,
    isAmber,
    isRoyal,
    isOcean,
    isVintage,
    isEmerald,
    cardClass,
    inputClass,
    textClass,
    labelClass,
    sectionBg,
    mapBorderClass,
    headingFontClass
  };
}
