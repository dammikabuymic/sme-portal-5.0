import React, { useState, useEffect } from 'react';
import { MessageSquareQuote, Plus, Star, Trash2, Save, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';
import { StoreDatabase } from '../../../../types';
import { getLocal, updateConfigValue } from './cmsHomeHelpers';
import { ConfigService } from '../../../../services/configService';
import { getIndustryProfile } from '../../../../data/industryProfiles';
import { generateIndustryTestimonials } from '../../../../utils/industry/industrySeedHelpers';
import { generateCmsId } from '../../../../utils/idGenerator';

interface CmsTestimonialsEditorProps {
  db: StoreDatabase;
  onSaveDb: (newDb: StoreDatabase) => void;
}

export const CmsTestimonialsEditor: React.FC<CmsTestimonialsEditorProps> = ({
  db,
  onSaveDb
}) => {
  const defaultTestimonials = generateIndustryTestimonials(
    getIndustryProfile(db.config?.industry || db.config?.industrySector),
    db.products || []
  );

  const [testimonials, setTestimonials] = useState<any[]>(() => 
    db.config.testimonials && db.config.testimonials.length > 0 ? db.config.testimonials : defaultTestimonials
  );
  const [isSaving, setIsSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  useEffect(() => {
    const curDefault = generateIndustryTestimonials(
      getIndustryProfile(db.config?.industry || db.config?.industrySector),
      db.products || []
    );
    if (db.config.testimonials && db.config.testimonials.length > 0) {
      setTestimonials(db.config.testimonials);
    } else {
      setTestimonials(curDefault);
    }
  }, [db.config.testimonials, db.config.industry, db.config.industrySector, db.products]);

  const handleAddTestimonial = () => {
    const sample = defaultTestimonials[0] || {
      name: 'Verified Customer',
      role: 'Regular Customer',
      location: 'Colombo',
      comment: { en: 'Exceptional quality and reliable service delivered right to our doorstep.', si: '', ta: '' }
    };
    const newT = {
      id: generateCmsId(),
      name: sample.name || 'Verified Customer',
      role: sample.role || 'Regular Customer',
      location: sample.location || 'Sri Lanka',
      comment: sample.comment || { en: 'Exceptional quality and reliable service delivered right to our doorstep.', si: '', ta: '' },
      rating: 5
    };
    const nextList = [newT, ...testimonials];
    setTestimonials(nextList);
    onSaveDb({ ...db, config: { ...db.config, testimonials: nextList } });
  };

  const handleUpdateTestimonial = (idx: number, field: string, val: any) => {
    const updated = [...testimonials];
    updated[idx] = { ...updated[idx], [field]: val };
    setTestimonials(updated);
    onSaveDb({ ...db, config: { ...db.config, testimonials: updated } });
  };

  const handleRemoveTestimonial = (idx: number) => {
    const updated = testimonials.filter((_: any, i: number) => i !== idx);
    setTestimonials(updated);
    onSaveDb({ ...db, config: { ...db.config, testimonials: updated } });
  };

  const handleSaveTestimonials = async () => {
    setIsSaving(true);
    setSaveStatus(null);
    try {
      await ConfigService.saveStoreConfig({
        testimonials,
        testimonialsEnabled: db.config.testimonialsEnabled !== false
      });
      onSaveDb({ ...db, config: { ...db.config, testimonials } });
      setSaveStatus({ message: 'Changes saved successfully!', type: 'success' });
      setTimeout(() => setSaveStatus(null), 3500);
    } catch {
      setSaveStatus({ message: 'Error saving changes. Please retry.', type: 'error' });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
        <div>
          <h3 className="text-base font-black text-slate-800 flex items-center gap-2">
            <MessageSquareQuote className="w-4 h-4 text-purple-600" />
            Customer Verified Reviews & Verified Social Proof
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">Showcase authentic customer ratings and professional endorsements to boost conversion rates.</p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => updateConfigValue(db, onSaveDb, 'testimonialsEnabled', db.config.testimonialsEnabled === false)}
            className={`px-3 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer border ${
              db.config.testimonialsEnabled !== false
                ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                : 'bg-slate-100 text-slate-500 border-slate-200'
            }`}
          >
            <span>{db.config.testimonialsEnabled !== false ? '✓ Reviews Enabled' : '✕ Reviews Disabled'}</span>
          </button>

          <button
            type="button"
            onClick={handleAddTestimonial}
            className="px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-xs border-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Review</span>
          </button>

          <button
            type="button"
            disabled={isSaving}
            onClick={handleSaveTestimonials}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white rounded-xl text-xs font-bold transition cursor-pointer shadow-xs border-0"
          >
            {isSaving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
            <span>{isSaving ? 'Saving changes... Please wait.' : 'Save Changes'}</span>
          </button>
        </div>
      </div>

      {saveStatus && (
        <div className={`p-3.5 rounded-2xl flex items-center gap-2 text-xs font-bold animate-fade-in ${
          saveStatus.type === 'success' ? 'bg-emerald-50 border border-emerald-200 text-emerald-800' : 'bg-rose-50 border border-rose-200 text-rose-800'
        }`}>
          {saveStatus.type === 'success' ? <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" /> : <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />}
          <span>{saveStatus.message}</span>
        </div>
      )}

      <div className="space-y-4">
        {testimonials.map((t: any, idx: number) => (
          <div key={t.id || idx} className="p-4 bg-slate-50 rounded-2xl border border-slate-200/80 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-xs font-black text-slate-700">Review #{idx + 1}</span>
                <div className="flex items-center text-amber-500">
                  {[...Array(5)].map((_: any, i: number) => (
                    <Star key={i} className={`w-3.5 h-3.5 ${i < t.rating ? 'fill-amber-400 text-amber-400' : 'text-slate-300'}`} />
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={() => handleRemoveTestimonial(idx)}
                className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg transition cursor-pointer border-0 bg-transparent"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase">Reviewer Name</label>
                <input
                  type="text"
                  value={t.name}
                  onChange={(e) => handleUpdateTestimonial(idx, 'name', e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-bold mt-1"
                />
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase">Role / Profession</label>
                <input
                  type="text"
                  value={t.role}
                  onChange={(e) => handleUpdateTestimonial(idx, 'role', e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-medium mt-1"
                />
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase">Location / City</label>
                <input
                  type="text"
                  value={t.location || ''}
                  onChange={(e) => handleUpdateTestimonial(idx, 'location', e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-medium mt-1"
                />
              </div>
            </div>

            <div>
              <label className="text-[10px] font-bold text-slate-500 uppercase">Customer Feedback</label>
              <textarea
                rows={2}
                value={getLocal(t.comment, 'en')}
                onChange={(e) => {
                  const updatedComm = typeof t.comment === 'object' ? { ...t.comment, en: e.target.value } : { en: e.target.value, si: '', ta: '' };
                  handleUpdateTestimonial(idx, 'comment', updatedComm);
                }}
                className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-medium mt-1"
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
