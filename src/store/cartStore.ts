import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { CartItem, Product } from '@/types'

interface CartState {
  items: CartItem[]
  restaurantId: string | null
  restaurantName: string | null

  // Computed
  totalItems: () => number
  subtotal: () => number

  // Actions
  addItem: (product: Product, restaurantId: string, restaurantName: string) => 'added' | 'different_restaurant'
  removeItem: (productId: string) => void
  updateQuantity: (productId: string, quantity: number) => void
  clearCart: () => void
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      restaurantId: null,
      restaurantName: null,

      totalItems: () => get().items.reduce((sum, item) => sum + item.quantity, 0),
      subtotal: () => get().items.reduce((sum, item) => sum + item.product.price * item.quantity, 0),

      addItem: (product, restaurantId, restaurantName) => {
        const { restaurantId: currentRestaurantId, items } = get()

        // Check if adding from a different restaurant
        if (currentRestaurantId && currentRestaurantId !== restaurantId) {
          return 'different_restaurant'
        }

        const existingItem = items.find(item => item.product.id === product.id)

        if (existingItem) {
          set({
            items: items.map(item =>
              item.product.id === product.id
                ? { ...item, quantity: item.quantity + 1 }
                : item
            )
          })
        } else {
          set({
            items: [...items, { product, quantity: 1 }],
            restaurantId,
            restaurantName
          })
        }

        return 'added'
      },

      removeItem: (productId) => {
        const { items } = get()
        const newItems = items.filter(item => item.product.id !== productId)
        set({
          items: newItems,
          restaurantId: newItems.length === 0 ? null : get().restaurantId,
          restaurantName: newItems.length === 0 ? null : get().restaurantName,
        })
      },

      updateQuantity: (productId, quantity) => {
        if (quantity <= 0) {
          get().removeItem(productId)
          return
        }
        set({
          items: get().items.map(item =>
            item.product.id === productId ? { ...item, quantity } : item
          )
        })
      },

      clearCart: () => set({ items: [], restaurantId: null, restaurantName: null }),
    }),
    {
      name: 'firas-delivery-cart',
      partialize: (state) => ({
        items: state.items,
        restaurantId: state.restaurantId,
        restaurantName: state.restaurantName,
      })
    }
  )
)
