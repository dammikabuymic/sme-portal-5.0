import { IndustryTemplate, ReasonCode } from './types';

export const INDUSTRY_TEMPLATES: IndustryTemplate[] = [
  {
    id: 'spices',
    name: '🌶️ Spices & Condiments',
    defaultAttributes: [
      { name: 'Grade', values: ['Alba Premium', 'Continental C5', 'Standard H1', 'Whole Pods', 'Fine Powder'] },
      { name: 'Packaging Size', values: ['100g Pouch', '250g Glass Jar', '500g Bulk Zip', '1kg Commercial'] }
    ]
  },
  {
    id: 'teas',
    name: '🍃 Artisanal Teas & Infusions',
    defaultAttributes: [
      { name: 'Leaf Grade', values: ['BOP (Broken Orange Pekoe)', 'OP (Orange Pekoe)', 'Fannings', 'Silver Tips'] },
      { name: 'Packaging Type', values: ['Paper Carton Box', 'Aesthetic Tin Canister', 'Bulk Loose Bag'] }
    ]
  },
  {
    id: 'coconuts',
    name: '🥥 Coconut & Kernel Products',
    defaultAttributes: [
      { name: 'Extraction', values: ['Cold-Pressed Virgin', 'Refined Deodorized', 'Toasted Desiccated'] },
      { name: 'Volume/Weight', values: ['250ml Jar', '500ml Bottle', '1L Family Tub', '5kg Commercial Bucket'] }
    ]
  },
  {
    id: 'herbal',
    name: '💊 Wellness & Herbal Supplements',
    defaultAttributes: [
      { name: 'Delivery Format', values: ['Vegan Capsules', 'Concentrated Oil', 'Fine Herbal Powder', 'Liquid Elixir'] },
      { name: 'Strength/Dose', values: ['Standard Strength', 'Double Concentrate', 'Extra Strength'] }
    ]
  }
];

export const REASON_CODES: Record<string, ReasonCode> = {
  CYCLE_COUNT: {
    id: 'CYCLE_COUNT',
    name: 'Cycle Count / Physical Audit',
    direction: 'both',
    financialTag: 'Inventory Variance Offset',
    requiresApprovalMsg: 'Requires approval if absolute delta is >= 20 units or value exceeds Rs. 50,000'
  },
  DAMAGED_EXPIRED: {
    id: 'DAMAGED_EXPIRED',
    name: 'Damaged / Expired Stock',
    direction: 'out',
    financialTag: 'Inventory Write-off & Loss',
    requiresApprovalMsg: 'Requires approval if absolute write-off is >= 10 units'
  },
  SUPPLIER_INTAKE: {
    id: 'SUPPLIER_INTAKE',
    name: 'Supplier Intake (Purchase Order)',
    direction: 'in',
    financialTag: 'Accounts Payable / COGS Addition',
    requiresApprovalMsg: 'Auto-approved upon submission (verified against Purchase Order reference)'
  },
  CUSTOMER_RETURN: {
    id: 'CUSTOMER_RETURN',
    name: 'Customer Return Restock',
    direction: 'in',
    financialTag: 'RMA Offset / Revenue Recovery',
    requiresApprovalMsg: 'Auto-approved for standard returns'
  },
  THEFT_SHRINKAGE: {
    id: 'THEFT_SHRINKAGE',
    name: 'Theft / Shrinkage Incident',
    direction: 'out',
    financialTag: 'Unaccounted Loss Write-off',
    requiresApprovalMsg: 'Always requires Supervisor approval regardless of value'
  },
  SAMPLE_MARKETING: {
    id: 'SAMPLE_MARKETING',
    name: 'Sample / Marketing Giveaway',
    direction: 'out',
    financialTag: 'Marketing & Promotional Expense',
    requiresApprovalMsg: 'Requires approval if value exceeds Rs. 10,000'
  }
};
