import { StoreDatabase, LocalizedString, Order, Product } from '../../../types';
import { ReportSubCategory } from './reportsUtils';

export const exportReportCSV = (
  subCategory: ReportSubCategory,
  filteredProducts: Product[],
  filteredOrders: Order[],
  db: StoreDatabase,
  renderLocal: (str: string | LocalizedString | undefined) => string,
  totalGrossRevenue: number,
  triggerStatus: (text: string, type: 'success' | 'error') => void,
  t?: (key: string) => string
) => {
  let headers: string[] = [];
  let rows: (string | number)[][] = [];

  if (subCategory === 'ops_stock_levels') {
    headers = ['SKU Code', 'Product Name', 'Category', 'Unit Price (LKR)', 'Stock Quantity', 'Total Valuation (LKR)', 'Status'];
    rows = filteredProducts.map(p => {
      const cat = (db.categories || []).find(c => c.id === p.categoryId);
      const stock = p.stock ?? 0;
      return [
        p.sku || 'N/A',
        `"${renderLocal(p.name).replace(/"/g, '""')}"`,
        `"${(cat ? renderLocal(cat.name) : 'General').replace(/"/g, '""')}"`,
        p.price,
        stock,
        p.price * stock,
        stock === 0 ? 'OUT OF STOCK' : stock < 10 ? 'LOW STOCK' : 'AVAILABLE'
      ];
    });
  } else if (subCategory === 'ops_quantity_amendments') {
    headers = ['SKU Code', 'Item Name', 'Current Stock', 'Target Threshold', 'Reorder Deficit', 'Action Status'];
    rows = filteredProducts.filter(p => (p.stock ?? 0) < 15).map(p => {
      const current = p.stock ?? 0;
      const threshold = 20;
      return [
        p.sku || 'N/A',
        `"${renderLocal(p.name).replace(/"/g, '""')}"`,
        current,
        threshold,
        Math.max(0, threshold - current),
        'RESTOCK PO'
      ];
    });
  } else if (subCategory === 'ops_fulfillment_cycle') {
    headers = ['Order Ref', 'Customer Name', 'Placed Date', 'Fulfillment Status', 'Courier', 'Tracking Number', 'SLA Status'];
    rows = filteredOrders.map(o => [
      o.id,
      `"${(o.customerName || '').replace(/"/g, '""')}"`,
      new Date(o.createdAt).toLocaleDateString(),
      (o.fulfillment_status || 'pending').toUpperCase(),
      o.courier || 'PromptX',
      o.trackingNumber || 'PENDING',
      o.fulfillment_status === 'delivered' ? 'COMPLETED' : 'IN_PROGRESS'
    ]);
  } else if (subCategory === 'ops_cod_collection') {
    headers = ['Order Ref', 'Customer Name', 'Phone', 'District', 'Courier Carrier', 'COD Amount (LKR)', 'Remittance Status'];
    rows = filteredOrders.filter(o => (o.paymentMethod || 'cod').toLowerCase() === 'cod').map(o => [
      o.id,
      `"${(o.customerName || '').replace(/"/g, '""')}"`,
      `"${(o.customerPhone || '').replace(/"/g, '""')}"`,
      o.district || 'Colombo',
      o.courier || 'PromptX',
      o.total,
      o.payment_status === 'paid' ? 'REMITTED_TO_BANK' : 'PENDING_COURIER_SETTLEMENT'
    ]);
  } else if (subCategory === 'mgmt_sales_category') {
    headers = ['Category Name', 'Active Products', 'Units Sold', 'Gross Sales (LKR)', 'Sales Share (%)'];
    rows = (db.categories || []).map(cat => {
      const catProds = (db.products || []).filter(p => p.categoryId === cat.id);
      const catProdIds = catProds.map(p => p.id);
      let unitsSold = 0;
      let rev = 0;
      filteredOrders.forEach(o => {
        (o.items || []).forEach(it => {
          if (catProdIds.includes(it.productId)) {
            unitsSold += it.quantity;
            rev += (it.price * it.quantity);
          }
        });
      });
      const share = totalGrossRevenue > 0 ? Math.round((rev / totalGrossRevenue) * 100) : 0;
      return [
        `"${renderLocal(cat.name).replace(/"/g, '""')}"`,
        catProds.length,
        unitsSold,
        rev,
        `${share}%`
      ];
    });
  } else if (subCategory === 'mgmt_top_products') {
    headers = ['Product Name', 'SKU', 'Unit Price (LKR)', 'Units Sold', 'Total Revenue (LKR)', 'Available Stock'];
    rows = (db.products || []).map(p => {
      let unitsSold = 0;
      let rev = 0;
      filteredOrders.forEach(o => {
        (o.items || []).forEach(it => {
          if (it.productId === p.id) {
            unitsSold += it.quantity;
            rev += (it.price * it.quantity);
          }
        });
      });
      return [
        `"${renderLocal(p.name).replace(/"/g, '""')}"`,
        p.sku || 'N/A',
        p.price,
        unitsSold,
        rev,
        p.stock ?? 0
      ];
    }).sort((a, b) => (b[4] as number) - (a[4] as number));
  } else if (subCategory === 'mgmt_promotions') {
    headers = ['Order Ref', 'Customer Name', 'Coupon Code Applied', 'Order Total (LKR)', 'Payment Method', 'Date'];
    rows = filteredOrders.filter(o => !!o.couponCode).map(o => [
      o.id,
      `"${(o.customerName || '').replace(/"/g, '""')}"`,
      o.couponCode || 'N/A',
      o.total,
      (o.paymentMethod || 'cod').toUpperCase(),
      new Date(o.createdAt).toLocaleDateString()
    ]);
  } else if (subCategory === 'fin_tax_ledger') {
    headers = ['Transaction ID', 'Date', 'Gross Receipts (LKR)', 'Shipping Component (LKR)', 'Taxable Net (LKR)', 'Output Tax (0%)'];
    rows = filteredOrders.map(o => {
      const shipping = o.shippingFee ?? 350;
      return [
        o.id,
        new Date(o.createdAt).toLocaleDateString(),
        o.total,
        shipping,
        Math.max(0, o.total - shipping),
        0
      ];
    });
  } else {
    headers = ['Order Ref ID', 'Customer Name', 'Phone', 'District', 'Payment Method', 'Fulfillment Status', 'Grand Total (LKR)', 'Date'];
    rows = filteredOrders.map(o => [
      o.id,
      `"${(o.customerName || '').replace(/"/g, '""')}"`,
      `"${(o.customerPhone || '').replace(/"/g, '""')}"`,
      o.district || 'Colombo',
      (o.paymentMethod || 'COD').toUpperCase().replace('_', ' '),
      (o.fulfillment_status || 'pending').toUpperCase().replace('_', ' '),
      o.total,
      new Date(o.createdAt).toLocaleDateString()
    ]);
  }

  const csvContent = '\uFEFF' + [headers.join(','), ...rows.map(e => e.join(',')).join('\n')].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', `${subCategory}_management_report_${Date.now()}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  triggerStatus(t ? t('reports_csv_exported_toast') : `Management report exported to CSV successfully!`, 'success');
};
