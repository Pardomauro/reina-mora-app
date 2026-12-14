// Acceso a localStorage tolerante a errores (modo privado, cuota, etc.)

const KEYS = {
  cartToken: 'rm_cart_token',
  adminToken: 'rm_admin_token',
}

function read(key) {
  try {
    return window.localStorage.getItem(key)
  } catch {
    return null
  }
}

function write(key, value) {
  try {
    window.localStorage.setItem(key, value)
  } catch {
    // sin persistencia: la app sigue funcionando en memoria
  }
}

function remove(key) {
  try {
    window.localStorage.removeItem(key)
  } catch {
    // ignorar
  }
}

export const storage = {
  getCartToken: () => read(KEYS.cartToken),
  setCartToken: (token) => write(KEYS.cartToken, token),
  removeCartToken: () => remove(KEYS.cartToken),

  getAdminToken: () => read(KEYS.adminToken),
  setAdminToken: (token) => write(KEYS.adminToken, token),
  removeAdminToken: () => remove(KEYS.adminToken),
}
