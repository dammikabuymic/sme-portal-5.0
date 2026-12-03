import { Product, OrderItem } from '../types';

/**
 * Adjusts stock of products or variants.
 * @param products Current list of products in the database
 * @param items Items in the order
 * @param factor -1 to decrement stock (order placed), +1 to increment stock (order cancelled/returned)
 */
export function adjustInventoryStock(products: Product[], items: OrderItem[], factor: number): Product[] {
  return products.map(prod => {
    const orderedItemsForProd = items.filter(item => item.productId === prod.id);
    if (orderedItemsForProd.length === 0) return prod;

    // Create a shadow copy of the product
    const updatedProd = { ...prod };
    
    if (updatedProd.variants && updatedProd.variants.length > 0) {
      updatedProd.variants = updatedProd.variants.map(v => {
        const matchingItem = orderedItemsForProd.find(item => item.variantSku === v.sku);
        if (matchingItem) {
          return {
            ...v,
            stock: Math.max(0, v.stock + (matchingItem.quantity * factor))
          };
        }
        return v;
      });
    } else {
      // Non-variant main stock
      const totalQuantity = orderedItemsForProd.reduce((sum, item) => sum + item.quantity, 0);
      updatedProd.stock = Math.max(0, updatedProd.stock + (totalQuantity * factor));
    }
    
    return updatedProd;
  });
}
