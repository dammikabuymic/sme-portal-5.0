import React, { useState } from 'react';
import { UserCheck, X, AlertCircle } from 'lucide-react';
import { Customer } from '../../../../types';
import { parseAndFormatPhone, parseAndFormatAddress } from '../customerFormatters';
import {
  validateCustomerName,
  validateCustomerEmail,
  validateCustomerPhone
} from '../../../../utils/dataValidation';

interface CustomerEditPanelProps {
  editingCustomer: Partial<Customer>;
  setEditingCustomer: (c: Partial<Customer> | null) => void;
  onSaveCustomer: (c: Partial<Customer>) => void;
  t: (key: string) => string;
}

export const CustomerEditPanel: React.FC<CustomerEditPanelProps> = ({
  editingCustomer,
  setEditingCustomer,
  onSaveCustomer,
  t
}) => {
  const [formError, setFormError] = useState<string | null>(null);

  const currentFirstName = editingCustomer.firstName || (editingCustomer.name ? editingCustomer.name.split(' ')[0] : '');
  const currentSurname = editingCustomer.surname || (editingCustomer.name && editingCustomer.name.includes(' ') ? editingCustomer.name.split(' ').slice(1).join(' ') : '');

  const buildComposedAddr = (fields: { home?: string; street?: string; l1?: string; l2?: string; postal?: string }) =>
    [fields.home, fields.street, fields.l1, fields.l2, fields.postal ? `Postal Code: ${fields.postal}` : '']
      .filter(Boolean)
      .join(', ');

  return (
    <div className="p-6 bg-slate-50 border border-slate-200 rounded-2xl space-y-4 text-left animate-fade-in mb-6">
      <div className="flex items-center justify-between">
        <h4 className="text-xs font-black text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
          <UserCheck className="w-4 h-4 text-emerald-600" />
          {editingCustomer.id ? t('cust_edit_profile_title') : t('cust_register_new_title')}
        </h4>
        <button
          onClick={() => {
            setFormError(null);
            setEditingCustomer(null);
          }}
          className="text-slate-400 hover:text-slate-600 border-0 bg-transparent cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {formError && (
        <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 font-medium flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
          <span>{formError}</span>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-[10px] font-extrabold text-slate-500 uppercase">{t('cust_first_name_req')}</label>
          <input
            type="text"
            value={currentFirstName}
            onChange={(e) => {
              setFormError(null);
              const newF = e.target.value;
              setEditingCustomer({ ...editingCustomer, firstName: newF, name: [newF, currentSurname].filter(Boolean).join(' ') });
            }}
            placeholder={t('cust_first_name_ph')}
            className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-emerald-600 mt-1"
          />
        </div>

        <div>
          <label className="block text-[10px] font-extrabold text-slate-500 uppercase">{t('cust_surname_req')}</label>
          <input
            type="text"
            value={currentSurname}
            onChange={(e) => {
              setFormError(null);
              const newS = e.target.value;
              setEditingCustomer({ ...editingCustomer, surname: newS, name: [currentFirstName, newS].filter(Boolean).join(' ') });
            }}
            placeholder={t('cust_surname_ph')}
            className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-emerald-600 mt-1"
          />
        </div>

        <div>
          <label className="block text-[10px] font-extrabold text-slate-500 uppercase">{t('cust_email_req')}</label>
          <input
            type="email"
            value={editingCustomer.email || ''}
            onChange={(e) => {
              setFormError(null);
              setEditingCustomer({ ...editingCustomer, email: e.target.value });
            }}
            placeholder={t('cust_email_ph')}
            className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-emerald-600 mt-1"
          />
        </div>

        <div>
          <label className="block text-[10px] font-extrabold text-slate-500 uppercase">{t('cust_mobile_wa_label')}</label>
          <input
            type="text"
            value={editingCustomer.phone ? parseAndFormatPhone(editingCustomer.phone).mobile || editingCustomer.phone : ''}
            onChange={(e) => {
              setFormError(null);
              setEditingCustomer({ ...editingCustomer, phone: e.target.value });
            }}
            placeholder={t('cust_mobile_wa_ph')}
            className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-emerald-600 mt-1"
          />
        </div>

        <div className="md:col-span-2 pt-2 border-t border-slate-200/80 space-y-3">
          <div className="flex items-center justify-between">
            <label className="block text-[10px] font-extrabold text-slate-500 uppercase">{t('cust_delivery_addr_label')}</label>
            <span className="text-[10px] text-slate-400">{t('cust_delivery_addr_sync')}</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[10px] font-bold text-slate-500">{t('cust_addr_home_no')}</label>
              <input
                type="text"
                value={editingCustomer.addrHomeNo || ''}
                onChange={(e) => {
                  const val = e.target.value;
                  const full = buildComposedAddr({ home: val, street: editingCustomer.addrStreet, l1: editingCustomer.addrLine1, l2: editingCustomer.addrLine2, postal: editingCustomer.postalCode });
                  setEditingCustomer({ ...editingCustomer, addrHomeNo: val, address: full || editingCustomer.address });
                }}
                placeholder={t('cust_addr_home_ph')}
                className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-emerald-600 mt-1"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-500">{t('cust_addr_street')}</label>
              <input
                type="text"
                value={editingCustomer.addrStreet || ''}
                onChange={(e) => {
                  const val = e.target.value;
                  const full = buildComposedAddr({ home: editingCustomer.addrHomeNo, street: val, l1: editingCustomer.addrLine1, l2: editingCustomer.addrLine2, postal: editingCustomer.postalCode });
                  setEditingCustomer({ ...editingCustomer, addrStreet: val, address: full || editingCustomer.address });
                }}
                placeholder={t('cust_addr_street_ph')}
                className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-emerald-600 mt-1"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-500">{t('cust_addr_line1')}</label>
              <input
                type="text"
                value={editingCustomer.addrLine1 || ''}
                onChange={(e) => {
                  const val = e.target.value;
                  const full = buildComposedAddr({ home: editingCustomer.addrHomeNo, street: editingCustomer.addrStreet, l1: val, l2: editingCustomer.addrLine2, postal: editingCustomer.postalCode });
                  setEditingCustomer({ ...editingCustomer, addrLine1: val, address: full || editingCustomer.address });
                }}
                placeholder={t('cust_addr_line1_ph')}
                className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-emerald-600 mt-1"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-500">{t('cust_addr_line2')}</label>
              <input
                type="text"
                value={editingCustomer.addrLine2 || ''}
                onChange={(e) => {
                  const val = e.target.value;
                  const full = buildComposedAddr({ home: editingCustomer.addrHomeNo, street: editingCustomer.addrStreet, l1: editingCustomer.addrLine1, l2: val, postal: editingCustomer.postalCode });
                  setEditingCustomer({ ...editingCustomer, addrLine2: val, address: full || editingCustomer.address });
                }}
                placeholder={t('cust_addr_line2_ph')}
                className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-emerald-600 mt-1"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-500">{t('cust_postal_code')}</label>
              <input
                type="text"
                value={editingCustomer.postalCode || ''}
                onChange={(e) => {
                  const val = e.target.value;
                  const full = buildComposedAddr({ home: editingCustomer.addrHomeNo, street: editingCustomer.addrStreet, l1: editingCustomer.addrLine1, l2: editingCustomer.addrLine2, postal: val });
                  setEditingCustomer({ ...editingCustomer, postalCode: val, address: full || editingCustomer.address });
                }}
                placeholder={t('cust_postal_code_ph')}
                className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-emerald-600 mt-1"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-500">{t('cust_addr_summary')}</label>
              <input
                type="text"
                value={editingCustomer.address ? parseAndFormatAddress(editingCustomer.address).fullAddress : ''}
                onChange={(e) => setEditingCustomer({ ...editingCustomer, address: e.target.value })}
                placeholder={t('cust_addr_summary_ph')}
                className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-emerald-600 mt-1"
              />
            </div>
          </div>
        </div>
      </div>

      <div className="flex justify-end gap-2 pt-2">
        <button
          type="button"
          onClick={() => {
            setFormError(null);
            setEditingCustomer(null);
          }}
          className="px-4 py-2 border border-slate-200 text-slate-600 text-xs font-bold rounded-xl hover:bg-slate-100 transition cursor-pointer"
        >
          {t('cancel')}
        </button>
        <button
          type="button"
          onClick={() => {
            const fVal = validateCustomerName(currentFirstName || '', 'First Name');
            if (!fVal.isValid) { setFormError(fVal.error || t('cust_err_first_name')); return; }
            const sVal = validateCustomerName(currentSurname || '', 'Surname');
            if (!sVal.isValid) { setFormError(sVal.error || t('cust_err_surname')); return; }
            const emailVal = validateCustomerEmail(editingCustomer.email || '');
            if (!emailVal.isValid) { setFormError(emailVal.error || t('cust_err_email')); return; }
            if (editingCustomer.phone) {
              const phoneVal = validateCustomerPhone(editingCustomer.phone, 'Mobile');
              if (!phoneVal.isValid) { setFormError(phoneVal.error || t('cust_err_phone')); return; }
            }

            setFormError(null);
            const composedAddr = buildComposedAddr({
              home: editingCustomer.addrHomeNo,
              street: editingCustomer.addrStreet,
              l1: editingCustomer.addrLine1,
              l2: editingCustomer.addrLine2,
              postal: editingCustomer.postalCode
            });
            onSaveCustomer({
              ...editingCustomer,
              firstName: fVal.normalized,
              surname: sVal.normalized,
              name: `${fVal.normalized} ${sVal.normalized}`.trim(),
              email: emailVal.normalized,
              address: composedAddr || editingCustomer.address || ''
            });
          }}
          className="bg-emerald-700 hover:bg-emerald-800 text-white px-5 py-2 text-xs font-bold rounded-xl transition cursor-pointer border-0 shadow-xs"
        >
          {t('cust_save_profile_btn')}
        </button>
      </div>
    </div>
  );
};
