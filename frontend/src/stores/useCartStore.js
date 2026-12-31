import { create } from 'zustand'
import { persist } from 'zustand/middleware'

const useCartStore = create(
  persist(
    (set, get) => ({
      cartItems: [],

      addToCart: (item) => {
        const stockQuantity = Number(item.stockQuantity)
        if (
          !Number.isSafeInteger(stockQuantity) ||
          stockQuantity <= 0 ||
          !Number.isSafeInteger(Number(item.quantity)) ||
          Number(item.quantity) <= 0
        ) {
          return false
        }

        const cart = get().cartItems
        const existingItem = cart.find(
          (cartItem) =>
            cartItem.id === item.id && cartItem.variantId === item.variantId,
        )
        const quantityToAdd = existingItem ? 1 : Number(item.quantity)
        const nextQuantity = (existingItem?.quantity || 0) + quantityToAdd

        if (nextQuantity > stockQuantity) return false

        if (existingItem) {
          set({
            cartItems: cart.map((cartItem) =>
              cartItem.id === item.id && cartItem.variantId === item.variantId
                ? {
                    ...cartItem,
                    ...item,
                    quantity: nextQuantity,
                    stockQuantity,
                  }
                : cartItem,
            ),
          })
        } else {
          set({
            cartItems: [
              ...cart,
              { ...item, quantity: quantityToAdd, stockQuantity },
            ],
          })
        }
        return true
      },

      decreaseQuantity: (productId, variantId) => {
        const cart = get().cartItems
        set({
          cartItems: cart
            .map((item) =>
              item.id === productId && item.variantId === variantId
                ? { ...item, quantity: item.quantity - 1 }
                : item,
            )
            .filter((item) => item.quantity > 0),
        })
      },

      removeFromCart: (productId, variantId) => {
        set({
          cartItems: get().cartItems.filter(
            (item) => !(item.id === productId && item.variantId === variantId),
          ),
        })
      },

      clearCart: () => set({ cartItems: [] }),

      getTotalCartAmount: () =>
        get().cartItems.reduce(
          (total, item) => total + item.newPrice * item.quantity,
          0,
        ),

      getTotalCartItems: () =>
        get().cartItems.reduce((total, item) => total + item.quantity, 0),
    }),
    { name: 'cart-storage' },
  ),
)

export default useCartStore
