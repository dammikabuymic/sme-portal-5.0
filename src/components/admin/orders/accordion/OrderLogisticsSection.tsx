import React from 'react';
import { Clock, ExternalLink } from 'lucide-react';
import { StoreDatabase, Order } from '../../../../types';
import { getBusinessName, getCourierTrackingUrl } from '../../../../utils/orderUtils';
import { generateAuditLogId } from '../../../../utils/idGenerator';
import { isWhatsappSlipEnabled } from '../../../../utils/adminViewMode';

interface OrderLogisticsSectionProps {
  db: StoreDatabase;
  o: Order;
  activeLanguage: 'en' | 'si' | 'ta';
  t: (key: string) => string;
  onSaveDb: (newDb: StoreDatabase) => void;
  triggerStatus: (text: string, type: 'success' | 'error') => void;
}

export const OrderLogisticsSection: React.FC<OrderLogisticsSectionProps> = ({
  db,
  o,
  activeLanguage,
  t,
  onSaveDb,
  triggerStatus
}) => {
  const fulfillStatus = o.fulfillment_status || 'pending_acceptance';
  const payStatus = o.payment_status || (o.paymentMethod === 'bank_transfer' ? 'pending' : 'verified');
  const whatsappSlipAllowed = isWhatsappSlipEnabled(db.config);

  const totalWeightKg = o.items.reduce((sum, item) => sum + (item.quantity * ((item as any).weight || 0.5)), 0);
  const baseRate = 350;
  const additionalKg = Math.max(0, Math.ceil(totalWeightKg - 1));
  const calculatedCourierCharge = baseRate + (additionalKg * 150);

  return (
    <div className="space-y-4 font-sans text-xs">
      {/* Customer Address Details & Bank / COD Widgets */}
      <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200/50 grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <h5 className="font-bold text-slate-800 uppercase text-[10px] tracking-wider mb-1">{t('shipping_logistics_route') || 'Shipping Route'}</h5>
          <p className="text-slate-700 font-medium leading-relaxed">{o.shippingAddress}</p>
          <p className="text-slate-500 mt-1 font-semibold">{o.district} District, Sri Lanka</p>
          {o.notes && (
            <div className="mt-2.5 bg-white border border-slate-100 p-2 rounded-lg text-slate-600 italic">
              <strong>{t('special_delivery_notes') || 'Special Notes'}:</strong> {o.notes}
            </div>
          )}
        </div>

        <div>
          {o.paymentMethod === 'bank_transfer' && (
            <div className="space-y-2 bg-indigo-50/50 border border-indigo-100 p-3 rounded-lg">
              <div className="flex justify-between items-center">
                <h6 className="font-bold text-indigo-950 flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-indigo-700" /> {t('bank_deposit_transfer_queue') || 'Bank Transfer Queue'}
                </h6>
                <span className="bg-indigo-100 text-indigo-800 text-[9px] font-bold px-1.5 py-0.5 rounded">
                  {t('hold_active_24h') || '24h Hold Active'}
                </span>
              </div>
              <p className="text-[11px] text-slate-600 leading-normal">
                {t('hold_timer_remaining') || 'Hold timer remaining:'} <strong className="text-indigo-800">18 Hours, 22 Mins</strong> {t('before_suspension') || 'before release.'}
              </p>
              
              <div className="flex flex-wrap items-center gap-2 pt-1">
                {whatsappSlipAllowed && (
                  <button
                    type="button"
                    onClick={() => {
                      const bankDetails = db.config.bankAccounts && db.config.bankAccounts[0] 
                        ? `\n🏦 Bank: ${db.config.bankAccounts[0].bankName}\nAccount: ${db.config.bankAccounts[0].accountNo}\nHolder: ${db.config.bankAccounts[0].holderName}`
                        : '\n🏦 Bank details on website config.';
                      const reminderMsg = `Hi ${o.customerName}, this is ${getBusinessName(db?.config?.title, activeLanguage)}. 🌿 We are holding your Order ${o.id} for Rs. ${o.total.toLocaleString()}. Please upload your payment slip here or reply with bank proof to verify. ${bankDetails}`;
                      navigator.clipboard.writeText(reminderMsg);
                      triggerStatus('WhatsApp Slip upload reminder copyable template copied to clipboard!', 'success');
                      alert(`Copyable Template Copied:\n\n${reminderMsg}`);
                    }}
                    className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-[10px] px-2.5 py-1.5 rounded transition cursor-pointer"
                  >
                    {t('copy_slip_reminder_draft') || 'WhatsApp Slip Reminder'}
                  </button>
                )}

                {payStatus === 'pending' && (
                  <button
                    type="button"
                    onClick={() => {
                      const updated = db.orders.map(ord => ord.id === o.id ? { 
                        ...ord, 
                        payment_status: 'verified' as const, 
                        fulfillment_status: 'accepted' as const 
                      } as Order : ord);
                      onSaveDb({ ...db, orders: updated });
                      triggerStatus(`Order ${o.id} Payment Verified. Moved to Accepted queue!`, 'success');
                    }}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[10px] px-2.5 py-1.5 rounded transition cursor-pointer"
                  >
                    {t('confirm_verification_receipt') || 'Verify Payment'}
                  </button>
                )}
              </div>
            </div>
          )}

          {o.paymentMethod === 'cod' && !(fulfillStatus === 'pending_acceptance' || fulfillStatus === 'pending') && (
            <div className="space-y-2 bg-zinc-50 border border-zinc-200 p-3 rounded-lg">
              <h6 className="font-bold text-zinc-800">{t('cash_on_delivery_verification') || 'COD Verification'}</h6>
              <p className="text-[11px] text-zinc-500 leading-normal">
                {t('cod_verification_description') || 'Verification needed before dispatching.'}
              </p>
              <div className="flex items-center gap-2 pt-1">
                {fulfillStatus !== 'cod_verified' && (
                  <button
                    type="button"
                    onClick={() => {
                      const updated = db.orders.map(ord => ord.id === o.id ? { ...ord, fulfillment_status: 'cod_verified' as const } as Order : ord);
                      onSaveDb({ ...db, orders: updated });
                      triggerStatus(`COD order ${o.id} flagged verified. Ready for Courier.`, 'success');
                    }}
                    className="bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-[10px] px-2.5 py-1.5 rounded transition cursor-pointer"
                  >
                    {t('flag_cod_verified') || 'Verify COD'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    const txt = `Hi ${o.customerName}, ${getBusinessName(db?.config?.title, activeLanguage)} here. 🌿 Confirm your Cash-on-Delivery order ${o.id} for Rs. ${o.total.toLocaleString()}? Just reply 'YES' to verify dispatch.`;
                    navigator.clipboard.writeText(txt);
                    triggerStatus('WhatsApp verification copied!', 'success');
                    alert(`Copied:\n\n${txt}`);
                  }}
                  className="border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-[10px] font-semibold px-2.5 py-1.5 rounded transition cursor-pointer"
                >
                  {t('copy_verification_sms_draft') || 'WhatsApp Verification SMS'}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Weight-based Shipping & Courier Rate Banner */}
      {!(fulfillStatus === 'pending_acceptance' || fulfillStatus === 'pending') && (
        <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-3 space-y-1.5 font-sans">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="font-bold text-slate-800 text-xs">🚚 Island-wide Courier Partner:</span>
              <span className="bg-emerald-100 text-emerald-900 text-[11px] font-bold px-2 py-0.5 rounded">
                Ceylon Island Express Courier
              </span>
            </div>
            <div className="flex items-center gap-2 text-xs font-mono">
              <span className="text-slate-500">Order Weight:</span>
              <strong className="text-slate-900 font-bold bg-white px-2 py-0.5 rounded border border-slate-200">
                {totalWeightKg.toFixed(2)} kg
              </strong>
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] text-slate-500 border-t border-slate-200/50 pt-1.5">
            <span>Standard Island-wide Fixed Rate: Base 1.0 kg = Rs. 350 | Addl. {additionalKg} kg @ Rs. 150/kg</span>
            <span className="font-bold text-slate-900 font-mono">
              Calculated Delivery Rate: Rs. {calculatedCourierCharge.toLocaleString()}
            </span>
          </div>
        </div>
      )}

      {/* Courier Assignment & Tracking Bar */}
      <div className="pt-2 border-t border-slate-100 grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <label className="block text-[10px] font-bold text-slate-400 uppercase">{t('courier_logistics_partner') || 'Courier Partner'}</label>
          <select
            value={o.courier || ''}
            onChange={(e) => {
              const updatedOrders = db.orders.map(order => order.id === o.id ? { ...order, courier: e.target.value } : order);
              const updatedDb = { ...db, orders: updatedOrders };
              if (!updatedDb.auditLogs) updatedDb.auditLogs = [];
              updatedDb.auditLogs.unshift({
                id: generateAuditLogId(),
                user: 'Admin Ceylon',
                action: 'Order Courier Assigned',
                details: `Assigned courier "${e.target.value || 'None'}" to Order ${o.id}`,
                timestamp: new Date().toISOString()
              });
              onSaveDb(updatedDb);
              triggerStatus(`Courier assigned for Order ${o.id}!`, 'success');
            }}
            className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs mt-1 focus:outline-none cursor-pointer"
          >
            <option value="">{t('no_courier_assigned') || 'No Courier Assigned'}</option>
            {(db.couriers || []).map(c => (
              <option key={c.id} value={c.name}>{c.name}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[10px] font-bold text-slate-400 uppercase">{t('live_tracking_number') || 'Tracking Number'}</label>
          <input
            type="text"
            defaultValue={o.trackingNumber || ''}
            placeholder="e.g. TRK-COL-77281"
            onBlur={(e) => {
              const val = e.target.value;
              if (val === o.trackingNumber) return;
              const updatedOrders = db.orders.map(order => order.id === o.id ? { ...order, trackingNumber: val } : order);
              const updatedDb = { ...db, orders: updatedOrders };
              if (!updatedDb.auditLogs) updatedDb.auditLogs = [];
              updatedDb.auditLogs.unshift({
                id: generateAuditLogId(),
                user: 'Admin Ceylon',
                action: 'Order Tracking Number Updated',
                details: `Updated tracking number to "${val}" for Order ${o.id}`,
                timestamp: new Date().toISOString()
              });
              onSaveDb(updatedDb);
              triggerStatus(`Tracking number updated for Order ${o.id}!`, 'success');
            }}
            className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs mt-1 focus:outline-none"
          />
          {o.trackingNumber && o.courier && (
            <div className="mt-1 text-right">
              <a
                href={getCourierTrackingUrl(o.courier, o.trackingNumber) || '#'}
                target="_blank"
                rel="noreferrer"
                className="text-[10px] text-emerald-700 hover:text-emerald-800 font-extrabold inline-flex items-center gap-1 hover:underline cursor-pointer"
              >
                <ExternalLink className="w-3 h-3" />
                <span>Track via {o.courier} portal</span>
              </a>
            </div>
          )}
        </div>

        <div>
          <label className="block text-[10px] font-bold text-slate-400 uppercase">{t('internal_notes_delivery') || 'Delivery Instructions'}</label>
          <input
            type="text"
            defaultValue={o.notes || ''}
            placeholder="e.g. Deliver after 5 PM"
            onBlur={(e) => {
              const val = e.target.value;
              if (val === o.notes) return;
              const updatedOrders = db.orders.map(order => order.id === o.id ? { ...order, notes: val } : order);
              const updatedDb = { ...db, orders: updatedOrders };
              if (!updatedDb.auditLogs) updatedDb.auditLogs = [];
              updatedDb.auditLogs.unshift({
                id: generateAuditLogId(),
                user: 'Admin Ceylon',
                action: 'Order Delivery Notes Updated',
                details: `Updated instructions for Order ${o.id}`,
                timestamp: new Date().toISOString()
              });
              onSaveDb(updatedDb);
              triggerStatus(`Delivery instructions updated for Order ${o.id}!`, 'success');
            }}
            className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs mt-1 focus:outline-none"
          />
        </div>
      </div>
    </div>
  );
};
