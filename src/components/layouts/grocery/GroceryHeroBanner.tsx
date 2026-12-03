import React from 'react';
import { Sparkles } from 'lucide-react';

interface GroceryHeroBannerProps {
  primaryColor: string;
}

export const GroceryHeroBanner: React.FC<GroceryHeroBannerProps> = ({ primaryColor }) => {
  return (
    <div 
      className="text-white p-6 sm:p-8 rounded-3xl shadow-lg flex flex-col md:flex-row items-center justify-between gap-6 relative overflow-hidden transition-all"
      style={{ backgroundColor: primaryColor || '#047857' }}
    >
      <div className="space-y-2 text-center md:text-left z-10 max-w-2xl">
        <div className="inline-flex items-center gap-1.5 bg-white/20 backdrop-blur-md text-white text-[10px] font-extrabold tracking-wider uppercase px-3 py-1 rounded-full border border-white/20">
          <Sparkles className="w-3 h-3 text-yellow-300" /> Curated Direct-to-Consumer Storefront
        </div>
        <h2 className="text-2xl sm:text-4xl font-black font-sans tracking-tight">High-Density Essentials Collection</h2>
        <p className="text-xs sm:text-sm text-emerald-100/90 font-medium leading-relaxed">
          Directly from verified producers & authorized distributors. Optimized for quick orders, multi-option packs & express nationwide delivery.
        </p>
      </div>
      <div className="z-10 shrink-0 bg-white/10 backdrop-blur-md p-4 rounded-2xl border border-white/20 text-center min-w-[180px]">
        <span className="text-[10px] font-bold text-emerald-200 uppercase tracking-widest block">Logistics Guarantee</span>
        <p className="text-sm font-black font-mono text-white mt-1">1-2 Days Delivery</p>
        <span className="text-[10px] text-emerald-100 block mt-0.5">Insured Express Courier</span>
      </div>
    </div>
  );
};
