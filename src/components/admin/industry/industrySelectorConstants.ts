import React from 'react';
import { 
  Building2, Sprout, Shirt, Utensils, Palette, 
  HeartHandshake, Smartphone, Wrench, Briefcase, Printer, 
  ShoppingCart, Calendar, Clock, FileText, Factory, Cog
} from 'lucide-react';

export const ICON_MAP: Record<string, React.ElementType> = {
  Sprout,
  Shirt,
  Utensils,
  Palette,
  HeartHandshake,
  Smartphone,
  Wrench,
  Briefcase,
  Printer,
  Building2,
  Factory,
  Cog
};

export const WORKFLOW_BADGES: Record<string, { label: string; icon: React.ElementType; color: string; desc: string }> = {
  ecommerce: {
    label: 'Standard E-Commerce',
    icon: ShoppingCart,
    color: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    desc: 'Instant cart checkout, online inventory decrement, and physical delivery.'
  },
  b2b_wholesale: {
    label: 'B2B Wholesale / Bulk RFQ',
    icon: Building2,
    color: 'bg-blue-50 text-blue-700 border-blue-200',
    desc: 'Tiered wholesale volume pricing, MOQ controls, and commercial invoicing.'
  },
  rental_booking: {
    label: 'Equipment Hire & Stay Booking',
    icon: Calendar,
    color: 'bg-teal-50 text-teal-700 border-teal-200',
    desc: 'Date-based equipment reservation, security deposit, and inspection workflow.'
  },
  quote: {
    label: 'Quotation / RFQ Workflow',
    icon: FileText,
    color: 'bg-amber-50 text-amber-700 border-amber-200',
    desc: 'Bulk quotation requests, custom pricing negotiation, and enterprise invoicing.'
  },
  booking: {
    label: 'Appointment & Booking',
    icon: Calendar,
    color: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    desc: 'Date & time slot scheduling, service appointments, and calendar reservation.'
  },
  subscription: {
    label: 'Recurring & Enrollment',
    icon: Clock,
    color: 'bg-purple-50 text-purple-700 border-purple-200',
    desc: 'Recurring billing cycles, course cohort enrollments, and membership passes.'
  }
};
