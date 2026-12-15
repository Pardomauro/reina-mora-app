import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { cartService } from '../services/cartService'
import { storage } from '../utils/storage'
import { CartContext } from './CartContext'

/**
 * Carrito anónimo (README 4.1):
 * - El carrito se crea recién al primer "agregar" y su token queda en localStorage.
 * - Si el token ya no existe en la API (404), se crea uno nuevo.
 * - Los `avisos` de la API (productos quitados) se acumulan en `notices`.
 */
export function CartProvider({ children }) {
  const [cart, setCart] = useState(null)
  const [loading, setLoading] = useState(() => Boolean(storage.getCartToken()))
  const [isOpen, setIsOpen] = useState(false)
  const [notices, setNotices] = useState([])
  const creatingRef = useRef(null)

  const applyCart = useCallback((next) => {
    setCart(next)
    if (next?.avisos?.length) {
      setNotices((prev) => [...new Set([...prev, ...next.avisos])])
    }
  }, [])

  const resetCart = useCallback(() => {
    storage.removeCartToken()
    setCart(null)
  }, [])

  // Recupera el carrito guardado al entrar al sitio
  useEffect(() => {
    const token = storage.getCartToken()
    if (!token) return
    const controller = new AbortController()

    cartService
      .get(token, { signal: controller.signal })
      .then(applyCart)
      .catch((error) => {
        if (error.name === 'AbortError') return
        // 404: vencido o borrado · 400: token mal formado
        if (error.status === 404 || error.status === 400) resetCart()
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })

    return () => controller.abort()
  }, [applyCart, resetCart])

  /** Devuelve el token existente o crea un carrito (una sola vez aunque haya clics simultáneos). */
  const ensureToken = useCallback(async () => {
    const existing = storage.getCartToken()
    if (existing) return existing

    if (!creatingRef.current) {
      creatingRef.current = cartService
        .create()
        .then((created) => {
          storage.setCartToken(created.token)
          applyCart(created)
          return created.token
        })
        .finally(() => {
          creatingRef.current = null
        })
    }
    return creatingRef.current
  }, [applyCart])

  /**
   * Agrega un producto (con `colorId` si se vende por color).
   * Los errores (sin stock, etc.) se propagan para mostrarlos.
   */
  const addItem = useCallback(
    async (productoId, cantidad = 1, colorId = null) => {
      let token = await ensureToken()
      let next
      try {
        next = await cartService.addItem(token, productoId, cantidad, colorId)
      } catch (error) {
        if (error.status !== 404) throw error
        storage.removeCartToken()
        token = await ensureToken()
        next = await cartService.addItem(token, productoId, cantidad, colorId)
      }
      applyCart(next)
      return next
    },
    [ensureToken, applyCart],
  )

  /** Ejecuta una operación sobre un carrito existente. */
  const mutate = useCallback(
    async (operation) => {
      const token = storage.getCartToken()
      if (!token) return null
      try {
        const next = await operation(token)
        applyCart(next)
        return next
      } catch (error) {
        if (error.status === 404) {
          resetCart()
          return null
        }
        throw error
      }
    },
    [applyCart, resetCart],
  )

  /** `item` es el renglón del carrito (usa su productoId y colorId). */
  const updateItem = useCallback(
    (item, cantidad) =>
      mutate((token) => cartService.updateItem(token, item.productoId, item.colorId, cantidad)),
    [mutate],
  )
  const removeItem = useCallback(
    (item) => mutate((token) => cartService.removeItem(token, item.productoId, item.colorId)),
    [mutate],
  )
  const clear = useCallback(() => mutate((token) => cartService.clear(token)), [mutate])
  const refresh = useCallback(() => mutate((token) => cartService.get(token)), [mutate])

  /** Tras encargar, la API vacía el carrito (el token sigue sirviendo). */
  const markOrdered = useCallback(() => {
    setCart((prev) => (prev ? { ...prev, items: [], cantidadTotal: 0, total: 0, avisos: [] } : prev))
  }, [])

  const dismissNotices = useCallback(() => setNotices([]), [])
  const open = useCallback(() => setIsOpen(true), [])
  const close = useCallback(() => setIsOpen(false), [])

  const value = useMemo(() => {
    const items = cart?.items ?? []
    return {
      cart,
      token: cart?.token ?? null,
      items,
      itemCount: cart?.cantidadTotal ?? 0,
      total: cart?.total ?? 0,
      hasStockIssues: items.some((item) => !item.stockSuficiente),
      loading,
      notices,
      isOpen,
      addItem,
      updateItem,
      removeItem,
      clear,
      refresh,
      markOrdered,
      dismissNotices,
      open,
      close,
    }
  }, [cart, loading, notices, isOpen, addItem, updateItem, removeItem, clear, refresh, markOrdered, dismissNotices, open, close])

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}
