import { LocalizedString } from './common.types';

export interface OrderItem {
  productId: string;
  name: LocalizedString | string;
  price: number;
  quantity: number;
  image?: string;
  imageUrl?: string;
  sku?: string;
  variantSku?: string;
  selectedVariantName?: string;
  selectedVariantSku?: string;
  unitPrice?: number;
}

export interface AddedToCartToastInfo {
  id: string;
  productId: string;
  name: LocalizedString | string;
  price: number;
  quantity: number;
  image?: string;
  variantName?: string;
  addedAt: number;
}

export interface OrderStatusHistory {
  status: string;
  fulfillment_status?: string;
  timestamp: string;
  note?: string;
}

export interface BankSlipDetails {
  depositDate: string;
  depositAmount: number;
  bankName: string;
  branchName?: string;
  lastFourDigits?: string;
  referenceNo: string;
  notes?: string;
  verifiedBy?: string;
  verifiedAt?: string;
  destinationAccount?: string;
  depositorName?: string;
  isStatementMatched?: boolean;
  statementMatchDate?: string;
  receiptNumber?: string;
  verificationNumber?: string;
  rejectionReason?: string;
  uploadId?: string;
  slipId?: string;
  cloudinaryPublicId?: string;
  fileHash?: string;
  resourceType?: 'image' | 'raw' | string;
  format?: string;
  originalFilename?: string;
  fileMimeType?: string;
  receiptDeletionStatus?: 'PENDING_RETENTION' | 'SCHEDULED' | 'DELETED' | string;
  receiptDeletionDueAt?: string;
  receiptDeletedAt?: string;
  retentionHold?: boolean;
  retentionHoldReason?: string;
}

export interface BankSlipHistoryItem {
  id: string;
  status: string;
  referenceNo?: string;
  amountLkr?: number;
  bankName?: string;
  branchName?: string;
  depositDate?: string;
  slipUrl?: string;
  fileMimeType?: string;
  originalFilename?: string;
  isStatementMatched?: boolean;
  statementMatchDate?: string;
  verifiedBy?: string;
  verifiedAt?: string;
  rejectionReason?: string;
  receiptDeletionStatus?: string;
  retentionHold?: boolean;
  uploadedAt?: string;
}

export interface Order {
  id: string;
  userId?: string;
  customerName: string;
  customerFirstName?: string;
  customerSurname?: string;
  customerEmail: string;
  customerPhone: string;
  items: OrderItem[];
  total: number;
  status: 'pending' | 'processing' | 'shipped' | 'delivered' | 'cancelled' | 'returned' | 'approved' | string;
  shippingAddress: string;
  addrHomeNo?: string;
  addrStreet?: string;
  addrLine1?: string;
  addrLine2?: string;
  postalCode?: string;
  district: string;
  courier?: string;
  trackingNumber?: string;
  notes?: string;
  createdAt: string;
  paymentMethod: 'cod' | 'card' | 'bank_transfer';
  shippingFee: number;
  couponCode?: string;
  payment_status?: 'pending' | 'verified' | 'rejected' | 'pending_verification' | 'delayed_reminder_sent' | 'SLIP_SUBMITTED' | 'PAID' | 'REJECTED' | string;
  bankSlipUrl?: string;
  bankSlipTiming?: 'now' | 'later';
  bankSlipUploadedAt?: string;
  bankSlipDetails?: BankSlipDetails;
  bankSlipHistory?: BankSlipHistoryItem[];
  paymentVerifiedAt?: string;
  deliveredAt?: string;
  fulfillment_status?: 'pending' | 'pending_acceptance' | 'accepted' | 'processing' | 'ready_for_pickup' | 'in_transit' | 'delivered' | 'cancelled' | 'returned' | 'amended' | 'cod_verified' | 'customer_received' | 'amendment_pending' | 'approved' | 'approved_order' | 'hold' | 'cod' | 'payment_verified' | 'on_delivery' | string;
  last_courier_update?: string;
  riskScore?: number;
  isBlacklisted?: boolean;
  statusHistory?: OrderStatusHistory[];
  originalTotal?: number;
  isQuantityAmended?: boolean;
  amendmentDelta?: number;
  fulfillmentType?: string;
}

export interface Customer {
  id: string;
  name: string;
  firstName?: string;
  surname?: string;
  email: string;
  phone?: string;
  whatsappNumber?: string;
  address?: string;
  addrHomeNo?: string;
  addrStreet?: string;
  addrLine1?: string;
  addrLine2?: string;
  postalCode?: string;
  wishlist?: string[];
  createdAt: string;
  isBlacklisted?: boolean;
  riskScore?: number;
  totalSpent?: number;
  mobileLocked?: boolean;
  mobileChangeStatus?: 'none' | 'pending' | 'approved' | 'rejected';
  requestedPhone?: string;
  mobileChangeReason?: string;
  mobileChangeRequestedAt?: string;
  mobileChangeReviewedBy?: string;
  mobileChangeReviewedAt?: string;
}

export type SupportPriority = 'low' | 'normal' | 'high' | 'urgent';

export interface SupportThreadMessage {
  id: string;
  senderRole: 'Customer' | 'MerchantAdmin' | 'Staff' | 'SuperAdmin' | string;
  senderName: string;
  senderEmail?: string;
  message: string;
  createdAt: string;
}

export interface ContactInquiry {
  id: string;
  name: string;
  email: string;
  phone?: string;
  subject: string;
  message: string;
  status: 'unread' | 'read' | 'in_progress' | 'replied' | 'archived';
  requestType?: 'inquiry' | 'support' | string;
  category?: string;
  priority?: SupportPriority | string;
  orderId?: string;
  userId?: string;
  channel?: 'email' | 'whatsapp' | 'portal' | string;
  externalRef?: string;
  adminNotes?: string;
  replyMessage?: string;
  repliedAt?: string;
  repliedBy?: string;
  isEmailDelivered?: boolean;
  messages?: SupportThreadMessage[];
  tenantId?: string;
  createdAt: string;
  updatedAt?: string;
}

export type AdminSupportTicketStatus =
  | 'open'
  | 'in_progress'
  | 'awaiting_merchant'
  | 'resolved'
  | 'closed';

export interface AdminSupportTicket {
  id: string;
  ticketNumber?: string;
  tenantId: string;
  tenantName?: string;
  adminUserId?: string;
  adminName: string;
  adminEmail: string;
  requestType?: 'inquiry' | 'support' | string;
  category: string;
  priority: SupportPriority | string;
  status: AdminSupportTicketStatus | string;
  subject: string;
  message: string;
  internalNotes?: string;
  replyMessage?: string;
  messages?: SupportThreadMessage[];
  lastRepliedAt?: string;
  lastRepliedBy?: string;
  resolvedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ReturnItemRequest {
  productId: string;
  variantSku?: string;
  name: string;
  quantity: number;
  unitPrice: number;
  reason: string;
}

export interface ReturnRequest {
  id: string;
  orderId: string;
  customerEmail: string;
  customerName?: string;
  items: ReturnItemRequest[];
  reason: string;
  requestedResolution?: 'refund' | 'replacement' | 'store_credit' | 'Full Refund' | 'Item Replacement' | 'Store Credit / Support Service' | string;
  communicationPreference?: 'dashboard' | 'email' | 'whatsapp' | 'Dashboard Thread' | 'Email' | 'WhatsApp Direct' | string;
  customerNotes?: string;
  adminNotes?: string;
  rejectionReason?: string;
  estimatedRefund: number;
  confirmedRefund?: number;
  status: 'requested' | 'under_review' | 'approved' | 'rejected' | 'goods_received' | 'refund_completed' | 
          'PENDING_APPROVAL' | 'APPROVED_AWAITING_SHIPMENT' | 'REJECTED' | 'RESOLVED_WITHOUT_RETURN' | 'IN_TRANSIT' | 'INSPECTED_RECEIVED' | 'COMPLETED' | string;
  refundStatus: 'pending' | 'manual_refund_pending' | 'manual_refund_recorded' | 'completed' | 'rejected';
  isRestocked?: boolean;
  evidenceImages?: string[];
  courierName?: string;
  trackingNumber?: string;
  shipmentDate?: string;
  logisticsCost?: number;
  logisticsCostBearer?: 'merchant' | 'customer';
  handlingFee?: number;
  inspectionStatus?: 'pending' | 'passed' | 'defective';
  inspectionNotes?: string;
  isDefective?: boolean;
  defectDetails?: string;
  replacementOrderId?: string;
  resolvedWithoutReturn?: boolean;
  tenantId?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface DefectiveStockLog {
  id: string;
  tenantId: string;
  returnId?: string;
  orderId?: string;
  productId: string;
  variantSku?: string;
  productName: string;
  quantity: number;
  defectDetails: string;
  inspector: string;
  createdAt: string;
}
