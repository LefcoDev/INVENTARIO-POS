import { create } from 'zustand';

const useCartStore = create((set, get) => ({
  items: [],
  generalDiscount: { type: 'NONE', value: 0, amount: 0 },
  
  addItem: (product) => {
    const items = get().items;
    const existingItem = items.find(item => item.productId === product._id);

    if (existingItem) {
      // Incrementar cantidad si ya existe
      set({
        items: items.map(item =>
          item.productId === product._id
            ? { ...item, qty: Math.min(item.qty + 1, product.stock) }
            : item
        )
      });
    } else {
      // Agregar nuevo item
      set({
        items: [...items, {
          productId: product._id,
          name: product.name,
          sku: product.sku,
          price: product.price,
          qty: 1,
          stock: product.stock,
          discount: { type: 'NONE', value: 0, amount: 0 },
          subtotal: product.price
        }]
      });
    }
  },

  applyItemDiscount: (productId, discountType, discountValue) => {
    const items = get().items;
    set({
      items: items.map(item => {
        if (item.productId === productId) {
          const baseSubtotal = item.price * item.qty;
          let discountAmount = 0;
          
          if (discountType === 'PERCENT') {
            discountAmount = (baseSubtotal * discountValue) / 100;
          } else if (discountType === 'FIXED') {
            discountAmount = discountValue;
          }
          
          return {
            ...item,
            discount: { type: discountType, value: discountValue, amount: discountAmount },
            subtotal: baseSubtotal - discountAmount
          };
        }
        return item;
      })
    });
  },

  removeItemDiscount: (productId) => {
    const items = get().items;
    set({
      items: items.map(item => {
        if (item.productId === productId) {
          return {
            ...item,
            discount: { type: 'NONE', value: 0, amount: 0 },
            subtotal: item.price * item.qty
          };
        }
        return item;
      })
    });
  },

  applyGeneralDiscount: (discountType, discountValue) => {
    const subtotal = get().items.reduce((total, item) => total + item.subtotal, 0);
    let discountAmount = 0;
    
    if (discountType === 'PERCENT') {
      discountAmount = (subtotal * discountValue) / 100;
    } else if (discountType === 'FIXED') {
      discountAmount = discountValue;
    }
    
    set({
      generalDiscount: { type: discountType, value: discountValue, amount: discountAmount }
    });
  },

  removeGeneralDiscount: () => {
    set({ generalDiscount: { type: 'NONE', value: 0, amount: 0 } });
  },

  updateQuantity: (productId, qty) => {
    const items = get().items;
    const item = items.find(i => i.productId === productId);
    
    if (!item) return;
    
    const newQty = Math.max(1, Math.min(qty, item.stock));
    const baseSubtotal = item.price * newQty;
    let discountAmount = 0;
    
    if (item.discount.type === 'PERCENT') {
      discountAmount = (baseSubtotal * item.discount.value) / 100;
    } else if (item.discount.type === 'FIXED') {
      discountAmount = item.discount.amount; // El descuento fijo no cambia
    }
    
    set({
      items: items.map(i =>
        i.productId === productId
          ? { ...i, qty: newQty, subtotal: baseSubtotal - discountAmount }
          : i
      )
    });
  },

  removeItem: (productId) => {
    set({ items: get().items.filter(item => item.productId !== productId) });
  },

  clearCart: () => {
    set({ items: [], generalDiscount: { type: 'NONE', value: 0, amount: 0 } });
  },

  getSubtotal: () => {
    return get().items.reduce((total, item) => total + item.subtotal, 0);
  },

  getTotal: () => {
    const subtotal = get().items.reduce((total, item) => total + item.subtotal, 0);
    return subtotal - get().generalDiscount.amount;
  },

  getItemCount: () => {
    return get().items.reduce((count, item) => count + item.qty, 0);
  }
}));

export default useCartStore;
