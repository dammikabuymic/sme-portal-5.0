import { StoreDatabase, LocalizedString, Order, Product } from '../../../types';

export type ReportMainCategory = 'operational' | 'management' | 'financial';

export type ReportSubCategory = 
  | 'ops_courier_manifest' 
  | 'ops_stock_levels' 
  | 'ops_fulfillment_cycle' 
  | 'ops_quantity_amendments' 
  | 'ops_cod_collection'
  | 'mgmt_top_products'
  | 'mgmt_demand_areas'
  | 'mgmt_demand_periods'
  | 'mgmt_sales_category'
  | 'mgmt_customer_ltv'
  | 'mgmt_promotions'
  | 'fin_commerce_ledgers'
  | 'fin_reconciliation_upload'
  | 'fin_bank_settlement'
  | 'fin_shipping_reconcile'
  | 'fin_tax_ledger';

export const sriLankanDistricts = [
  'Ampara', 'Anuradhapura', 'Badulla', 'Batticaloa', 'Colombo', 'Galle', 'Gampaha',
  'Hambantota', 'Jaffna', 'Kalutara', 'Kandy', 'Kegalle', 'Kilinochchi', 'Kurunegala',
  'Mannar', 'Matale', 'Matara', 'Moneragala', 'Mullaitivu', 'Nuwara Eliya', 'Polonnaruwa',
  'Puttalam', 'Ratnapura', 'Trincomalee', 'Vavuniya'
];

export const getSubCategoryLabel = (key: ReportSubCategory, activeLanguage: string): string => {
  const mapEn: Record<ReportSubCategory, string> = {
    ops_courier_manifest: 'Courier Delivery Manifest',
    ops_stock_levels: 'Inventory Valuation & Stock',
    ops_fulfillment_cycle: 'Order Fulfillment Timeline',
    ops_quantity_amendments: 'Inventory Audit Amendments',
    ops_cod_collection: 'COD Cash Collection Ledger',
    mgmt_top_products: 'Top Performing Products',
    mgmt_demand_areas: 'District Demand Distribution',
    mgmt_demand_periods: 'Sales Trend & Peak Periods',
    mgmt_sales_category: 'Category Revenue Share',
    mgmt_customer_ltv: 'Customer Lifetime Value (LTV)',
    mgmt_promotions: 'Promotional Campaign Revenue',
    fin_commerce_ledgers: 'Commerce Financial Ledger',
    fin_reconciliation_upload: 'Bank Slip Reconciliation',
    fin_bank_settlement: 'Bank Settlement Register',
    fin_shipping_reconcile: 'Courier Logistics Reconciliation',
    fin_tax_ledger: 'Sales Turnover & Tax Register'
  };
  const mapSi: Record<ReportSubCategory, string> = {
    ops_courier_manifest: 'කුරියර් මාරු ලැයිස්තුව (Courier Delivery Manifest)',
    ops_stock_levels: 'තොග මට්ටම් සහ තක්සේරුව (Inventory Valuation & Stock)',
    ops_fulfillment_cycle: 'ඇණවුම් ඉටුකිරීමේ පථය (Order Fulfillment Timeline)',
    ops_quantity_amendments: 'තොග සංශෝධන සටහන් (Inventory Audit Amendments)',
    ops_cod_collection: 'COD මුදල් එකතු කිරීමේ වාර්තාව (COD Cash Collection Ledger)',
    mgmt_top_products: 'ඉහළම අලෙවිය සහිත නිෂ්පාදන (Top Performing Products)',
    mgmt_demand_areas: 'දිස්ත්‍රික්ක අනුව ඉල්ලුම් විශ්ලේෂණය (District Demand Distribution)',
    mgmt_demand_periods: 'කාලසීමා අනුව අලෙවි ප්‍රවණතා (Sales Trend & Peak Periods)',
    mgmt_sales_category: 'කාණ්ඩ අනුව අලෙවි බෙදීම (Category Revenue Share)',
    mgmt_customer_ltv: 'පාරිභෝගික සමස්ත ආදායම් වටිනාකම (Customer Lifetime Value - LTV)',
    mgmt_promotions: 'ප්‍රවර්ධන සහ කූපන් බලපෑම (Promotional Campaign Revenue)',
    fin_commerce_ledgers: 'වාණිජ මුදල් ලෙජරය (Commerce Financial Ledger)',
    fin_reconciliation_upload: 'තැන්පතු ස්ලිප් සත්‍යාපන ලොගය (Bank Slip Reconciliation)',
    fin_bank_settlement: 'බැංකු තැන්පතු පියවීම් වාර්තාව (Bank Settlement Register)',
    fin_shipping_reconcile: 'ලොජිස්ටික්ස් පිරිවැය සසඳනය (Courier Logistics Reconciliation)',
    fin_tax_ledger: 'අලෙවි පිරිවැටුම් සහ බදු ලෙජරය (Sales Turnover & Tax Register)'
  };
  const mapTa: Record<ReportSubCategory, string> = {
    ops_courier_manifest: 'கூரியர் விநியோக பட்டியல் (Courier Delivery Manifest)',
    ops_stock_levels: 'சரக்கு மதிப்பு & கையிருப்பு (Inventory Valuation & Stock)',
    ops_fulfillment_cycle: 'ஆர்டர் நிறைவேற்ற காலவரிசை (Order Fulfillment Timeline)',
    ops_quantity_amendments: 'சரக்கு தணிக்கை திருத்தங்கள் (Inventory Audit Amendments)',
    ops_cod_collection: 'COD ரொக்க சேகரிப்பு பதிவு (COD Cash Collection Ledger)',
    mgmt_top_products: 'அதிக விற்பனையான தயாரிப்புகள் (Top Performing Products)',
    mgmt_demand_areas: 'மாவட்ட தேவை விநியோகம் (District Demand Distribution)',
    mgmt_demand_periods: 'விற்பனை போக்குகள் & உச்ச காலங்கள் (Sales Trend & Peak Periods)',
    mgmt_sales_category: 'பிரிவு வருவாய் பங்களிப்பு (Category Revenue Share)',
    mgmt_customer_ltv: 'வாடிக்கையாளர் வாழ்நாள் மதிப்பு (Customer Lifetime Value - LTV)',
    mgmt_promotions: 'ப்ரோமோஷன் & கூப்பன் தாக்கம் (Promotional Campaign Revenue)',
    fin_commerce_ledgers: 'வர்த்தக நிதி லெட்ஜர் (Commerce Financial Ledger)',
    fin_reconciliation_upload: 'வங்கி ரசீது சரிபார்ப்பு (Bank Slip Reconciliation)',
    fin_bank_settlement: 'வங்கி வைப்பு தீர்வு பதிவு (Bank Settlement Register)',
    fin_shipping_reconcile: 'கூரியர் தளவாடங்கள் சரிபார்ப்பு (Courier Logistics Reconciliation)',
    fin_tax_ledger: 'விற்பனை வருவாய் & வரி பதிவு (Sales Turnover & Tax Register)'
  };

  if (activeLanguage === 'si') return mapSi[key] || mapEn[key];
  if (activeLanguage === 'ta') return mapTa[key] || mapEn[key];
  return mapEn[key] || key;
};

export { exportReportCSV } from './reportsCsvExport';

export const exportReportExcel = (
  subCategory: ReportSubCategory,
  triggerStatus: (text: string, type: 'success' | 'error') => void,
  t?: (key: string) => string
) => {
  const tableHtml = document.getElementById('report_printable_area')?.innerHTML;
  if (!tableHtml) return;

  const template = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
    <head><meta charset="utf-8"/><style>table { border-collapse: collapse; width: 100%; } th, td { border: 1px solid #ccc; padding: 6px; text-align: left; }</style></head>
    <body>${tableHtml}</body>
    </html>
  `;

  const blob = new Blob([template], { type: 'application/vnd.ms-excel' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${subCategory}_management_report_${Date.now()}.xls`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  triggerStatus(t ? t('reports_excel_exported_toast') : `Management report exported to Excel format successfully!`, 'success');
};
