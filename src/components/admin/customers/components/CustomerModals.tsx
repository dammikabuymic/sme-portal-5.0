import React from 'react';
import { X, MessageSquare, Send, Receipt, Key, Lock, RefreshCw } from 'lucide-react';
import { Customer, Order } from '../../../../types';
import { CustomerEditPanel } from './CustomerEditPanel';

interface CustomerModalsProps {
  editingCustomer: Partial<Customer> | null;
  setEditingCustomer: (c: Partial<Customer> | null) => void;
  onSaveCustomer: (c: Partial<Customer>) => void;
  passwordModalCustomer: Customer | null;
  setPasswordModalCustomer: (c: Customer | null) => void;
  newPasswordInput: string;
  setNewPasswordInput: (p: string) => void;
  onSavePassword: () => void;
  whatsappModalCustomer: Customer | null;
  setWhatsappModalCustomer: (c: Customer | null) => void;
  whatsappPreset: 'greeting' | 'bank_slip' | 'shipping' | 'promo' | 'custom';
  setWhatsappPreset: (p: 'greeting' | 'bank_slip' | 'shipping' | 'promo' | 'custom') => void;
  activeInvoiceOrder: Order | null;
  setActiveInvoiceOrder: (o: Order | null) => void;
  getCleanPhone: (phone?: string) => string;
  getWhatsAppLink: (phone?: string, text?: string) => string;
  storeTitle?: string;
  t: (key: string) => string;
}

export function CustomerModals({
  editingCustomer,
  setEditingCustomer,
  onSaveCustomer,
  passwordModalCustomer,
  setPasswordModalCustomer,
  newPasswordInput,
  setNewPasswordInput,
  onSavePassword,
  whatsappModalCustomer,
  setWhatsappModalCustomer,
  whatsappPreset,
  setWhatsappPreset,
  activeInvoiceOrder,
  setActiveInvoiceOrder,
  getWhatsAppLink,
  storeTitle = 'our store',
  t
}: CustomerModalsProps) {
  return (
    <>
      {editingCustomer && (
        <CustomerEditPanel
          editingCustomer={editingCustomer}
          setEditingCustomer={setEditingCustomer}
          onSaveCustomer={onSaveCustomer}
          t={t}
        />
      )}

      {whatsappModalCustomer && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in text-left">
          <div className="bg-white rounded-2xl max-w-lg w-full border border-slate-200 shadow-2xl p-6 space-y-4">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <MessageSquare className="w-5 h-5 text-emerald-600" />
                <div>
                  <h3 className="text-sm font-bold text-slate-900">{t('cust_wa_communicator')}</h3>
                  <p className="text-[11px] text-slate-500">{whatsappModalCustomer.name} ({whatsappModalCustomer.phone})</p>
                </div>
              </div>
              <button onClick={() => setWhatsappModalCustomer(null)} className="text-slate-400 hover:text-slate-600 border-0 bg-transparent cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 pt-1">
              <label className="text-xs font-bold text-slate-700 block">{t('cust_wa_select_preset')}</label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {(['greeting', 'bank_slip', 'shipping', 'promo'] as const).map(p => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setWhatsappPreset(p)}
                    className={`p-2.5 rounded-xl text-xs font-bold transition border cursor-pointer ${whatsappPreset === p ? 'bg-emerald-50 border-emerald-500 text-emerald-900' : 'bg-slate-50 border-slate-200 text-slate-700'}`}
                  >
                    {p === 'greeting' ? t('cust_wa_greeting') : p === 'bank_slip' ? t('cust_wa_bank_slip') : p === 'shipping' ? t('cust_wa_shipping') : t('cust_wa_promo')}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setWhatsappModalCustomer(null)}
                className="px-4 py-2 bg-slate-100 text-slate-700 text-xs font-bold rounded-xl cursor-pointer border-0"
              >
                {t('cancel')}
              </button>
              <a
                href={getWhatsAppLink(whatsappModalCustomer.phone, `${t('cust_greeting_hello')} ${whatsappModalCustomer.name || t('customer_fallback')}! ${t('cust_greeting_from')} ${storeTitle}.`)}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setWhatsappModalCustomer(null)}
                className="px-4 py-2 bg-emerald-700 text-white text-xs font-bold rounded-xl cursor-pointer border-0 shadow-xs flex items-center gap-1.5"
              >
                <Send className="w-3.5 h-3.5" /> {t('cust_wa_launch_btn')}
              </a>
            </div>
          </div>
        </div>
      )}

      {activeInvoiceOrder && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in text-left">
          <div className="bg-white rounded-2xl max-w-2xl w-full border border-slate-200 shadow-2xl p-6 space-y-4">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <Receipt className="w-5 h-5 text-emerald-600" />
                <h3 className="text-base font-bold text-slate-900">{t('cust_invoice_title')} #{activeInvoiceOrder.id}</h3>
              </div>
              <button onClick={() => setActiveInvoiceOrder(null)} className="text-slate-400 hover:text-slate-600 border-0 bg-transparent cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-50 p-3 rounded-xl border border-slate-200">
                <div>
                  <span className="text-slate-400 font-bold block">{t('cust_billing_client')}</span>
                  <span className="font-bold text-slate-800 break-words">{activeInvoiceOrder.customerName}</span>
                </div>
                <div className="sm:text-right">
                  <span className="text-slate-400 font-bold block">{t('cust_order_date')}</span>
                  <span className="font-mono text-slate-800">{new Date(activeInvoiceOrder.createdAt).toLocaleString()}</span>
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setActiveInvoiceOrder(null)}
                className="px-5 py-2 bg-slate-900 text-white text-xs font-bold rounded-xl border-0 cursor-pointer"
              >
                {t('cust_close_invoice')}
              </button>
            </div>
          </div>
        </div>
      )}

      {passwordModalCustomer && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in text-left">
          <div className="bg-white rounded-2xl max-w-md w-full border border-slate-200 shadow-2xl p-6 space-y-4">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <Key className="w-4 h-4 text-indigo-600" />
                <h3 className="text-sm font-bold text-slate-900">{t('change_password')}</h3>
              </div>
              <button onClick={() => setPasswordModalCustomer(null)} className="text-slate-400 hover:text-slate-600 border-0 bg-transparent cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 pt-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-slate-600">Temporary Password (min. 8 characters)</span>
                <button
                  type="button"
                  onClick={() => {
                    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$%';
                    let pwd = 'Cust#';
                    for (let i = 0; i < 8; i++) pwd += chars.charAt(Math.floor(Math.random() * chars.length));
                    setNewPasswordInput(pwd + '!');
                  }}
                  className="text-[11px] font-bold text-indigo-600 hover:text-indigo-700 flex items-center gap-1 bg-transparent border-0 cursor-pointer"
                >
                  <RefreshCw className="w-3 h-3" /> Generate
                </button>
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="text"
                  placeholder={t('cust_pwd_ph')}
                  value={newPasswordInput}
                  onChange={(e) => setNewPasswordInput(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-2 text-xs font-mono focus:outline-none"
                />
              </div>
              <p className="text-[11px] text-slate-500">Customer will be required to set a personal password on next login.</p>
            </div>

            <div className="flex flex-wrap justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setPasswordModalCustomer(null)}
                className="px-4 py-2 bg-slate-100 text-slate-700 text-xs font-bold rounded-xl border-0 cursor-pointer"
              >
                {t('cancel')}
              </button>
              <button
                type="button"
                onClick={onSavePassword}
                className="px-4 py-2 bg-indigo-600 text-white text-xs font-bold rounded-xl border-0 shadow-xs flex items-center gap-1.5 cursor-pointer"
              >
                <Key className="w-3.5 h-3.5" /> {t('cust_save_pwd_btn')}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
