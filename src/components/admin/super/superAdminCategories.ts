import React from 'react';
import { 
  Upload, Globe, Server, Radio, Users, Activity, Lock, Sliders, CreditCard, Cloud, Key, ShieldCheck, Database, Link2, LifeBuoy, ArrowUpRight, Mail
} from 'lucide-react';

export interface MenuItemDef {
  id: string;
  label: string;
  shortDesc: string;
  icon: React.ElementType;
  badge?: {
    text: string;
    type: 'emerald' | 'indigo' | 'amber' | 'slate';
  };
}

export interface MenuCategoryDef {
  id: string;
  title: string;
  description: string;
  icon: React.ElementType;
  items: MenuItemDef[];
}

export function getSuperAdminCategories(dbStaffLength: number, currentTier: string): MenuCategoryDef[] {
  return [
    {
      id: 'central-ops',
      title: 'Central Server & Sync',
      description: 'Remote management link, heartbeat, and schema enhancement',
      icon: Radio,
      items: [
        {
          id: 'central_mgmt',
          label: 'Central Management Bridge',
          shortDesc: 'TLS 1.3 server handshake, heartbeat & schema sync',
          icon: Radio,
          badge: { text: 'Connected', type: 'emerald' }
        },
        {
          id: 'central_import',
          label: 'Central CMS Bulk Import',
          shortDesc: 'JSON & CSV catalog definition importer',
          icon: Upload,
          badge: { text: 'Ready', type: 'indigo' }
        }
      ]
    },
    {
      id: 'platform-licensing',
      title: 'Features & Tier Controls',
      description: 'System capability tiers, limit overrides & flag matrix',
      icon: Sliders,
      items: [
        {
          id: 'merchant_onboarding',
          label: 'Merchant Onboarding & URLs',
          shortDesc: 'Provision vendors, predefine Admin username & generate shareable onboarding URLs',
          icon: Link2,
          badge: { text: 'Invite URL', type: 'emerald' }
        },
        {
          id: 'support_desk',
          label: 'Admin Support & Inquiries Desk',
          shortDesc: 'Respond to Store Admin technical, billing & platform tickets across tenants',
          icon: LifeBuoy,
          badge: { text: 'Live Desk', type: 'indigo' }
        },
        {
          id: 'direct_communications',
          label: 'Direct Email & Broadcasts',
          shortDesc: 'Send Resend emails to Merchant Admins, customers & verified recipients',
          icon: Mail,
          badge: { text: 'Resend API', type: 'emerald' }
        },
        {
          id: 'tenant_entitlements',
          label: 'Merchant Websites & Industry Governance',
          shortDesc: 'Control merchant websites, 31 industry profiles & seed data',
          icon: ShieldCheck,
          badge: { text: '31 Industries', type: 'emerald' }
        },
        {
          id: 'feature_engine',
          label: 'Feature Engine & Tier Matrix',
          shortDesc: 'Retail to Enterprise tiers & core feature toggles',
          icon: Sliders,
          badge: { text: currentTier, type: 'indigo' }
        },
        {
          id: 'upgrade_requests',
          label: 'Plan & Quota Upgrade Requests',
          shortDesc: 'Approve or reject merchant plan, variant, banner & admin seat requests',
          icon: ArrowUpRight,
          badge: { text: 'Approvals', type: 'amber' }
        }
      ]
    },
    {
      id: 'gateways-adapters',
      title: 'Provider Adapters & Keys',
      description: 'Payment, SMS, courier & email API credentials',
      icon: CreditCard,
      items: [
        {
          id: 'provider_adapters',
          label: 'Provider Adapters & Webhooks',
          shortDesc: 'Stripe, PayHere, Twilio & Dialog API keys',
          icon: CreditCard,
          badge: { text: 'Active', type: 'emerald' }
        }
      ]
    },
    {
      id: 'database-governance',
      title: 'Database & Central Control',
      description: 'Migrations, restructuring, backups & multi-tenant replication',
      icon: Database,
      items: [
        {
          id: 'database_mgmt',
          label: 'Database Migrations & Restructuring',
          shortDesc: 'Version 010 migrations, schema repair & backups',
          icon: Database,
          badge: { text: 'Neon Active', type: 'emerald' }
        }
      ]
    },
    {
      id: 'user-allocation',
      title: 'IAM & Administrator Control',
      description: 'Super Admin authority over Store Admin accounts & passwords',
      icon: Users,
      items: [
        {
          id: 'admin_profiles',
          label: 'Store Admin Accounts & Passwords',
          shortDesc: 'Provision, modify & reset Store Admin credentials',
          icon: ShieldCheck,
          badge: { text: 'IAM Auth', type: 'indigo' }
        },
        {
          id: 'staff_allocation',
          label: 'Staff Registry & Personnel Keys',
          shortDesc: 'Operational personnel roles & emergency break-glass',
          icon: Users,
          badge: { text: `${dbStaffLength} Users`, type: 'slate' }
        }
      ]
    },
    {
      id: 'security-privacy',
      title: 'Security & Observability',
      description: 'System telemetry, audit trails & merchant privacy guard',
      icon: Lock,
      items: [
        {
          id: 'telemetry',
          label: 'Security & Telemetry Audit',
          shortDesc: 'Prometheus metrics, latency & error tracing',
          icon: Activity,
          badge: { text: 'Telemetry ON', type: 'emerald' }
        },
        {
          id: 'privacy_guard',
          label: 'Merchant Privacy Guard',
          shortDesc: 'PII redactions & encrypted zero-knowledge mode',
          icon: Lock,
          badge: { text: 'Redacted', type: 'emerald' }
        }
      ]
    },
    {
      id: 'infrastructure-env',
      title: 'Infrastructure & Environment',
      description: 'Cloudflare Edge, domains, Git deploy & runtime env',
      icon: Server,
      items: [
        {
          id: 'hosting_domains',
          label: 'Website Custom Domains',
          shortDesc: 'Cloudflare Pages DNS & SSL certificate binding',
          icon: Globe,
          badge: { text: 'TLS Active', type: 'emerald' }
        },
        {
          id: 'cloudflare_edge',
          label: 'Cloudflare Edge Check',
          shortDesc: 'Workers latency, KV state & WAF status',
          icon: Server,
          badge: { text: 'Pass', type: 'emerald' }
        },
        {
          id: 'git_deploy',
          label: 'Git Deploy Pipeline',
          shortDesc: 'Main branch commits & Cloudflare Workers build',
          icon: Cloud,
          badge: { text: 'Build OK', type: 'indigo' }
        },
        {
          id: 'env_config',
          label: 'Runtime Env Config',
          shortDesc: 'Wrangler variables & production secret inject',
          icon: Key,
          badge: { text: 'Encrypted', type: 'indigo' }
        }
      ]
    }
  ];
}
