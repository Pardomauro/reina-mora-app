// Validaciones del front que replican las reglas del backend

import { COLOR_MAX, COLOR_NAME_MAX, DISCOUNT_MAX, DISCOUNT_MAX_IDS, DISCOUNT_MIN, STOCK_MAX } from './constants'
import { moneyError } from './forms'

const PHONE_RE = /^\+?[\d\s()-]+$/ // igual que TELEFONO_REGEX del backend (+ solo al inicio)
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function lengthError(value, min, max, label) {
  if (value.length < min) return `${label} debe tener al menos ${min} caracteres.`
  if (value.length > max) return `${label} puede tener hasta ${max} caracteres.`
  return null
}

/**
 * @param {{nombreApellido, telefono, direccion, email}} values
 * @returns {Record<string, string>} errores por campo (vacío si es válido)
 */
export function validateCheckout(values) {
  const errors = {}
  const nombre = values.nombreApellido.trim()
  const telefono = values.telefono.trim()
  const direccion = values.direccion.trim()
  const email = values.email.trim()

  if (!nombre) errors.nombreApellido = 'Ingresá tu nombre y apellido.'
  else {
    const error = lengthError(nombre, 3, 150, 'El nombre')
    if (error) errors.nombreApellido = error
  }

  if (!telefono) errors.telefono = 'Ingresá un teléfono de contacto.'
  else if (!PHONE_RE.test(telefono)) errors.telefono = 'Usá solo números, espacios, guiones o paréntesis (el + solo al inicio).'
  else {
    const error = lengthError(telefono, 6, 30, 'El teléfono')
    if (error) errors.telefono = error
  }

  if (!direccion) errors.direccion = 'Ingresá la dirección de entrega.'
  else {
    const error = lengthError(direccion, 5, 255, 'La dirección')
    if (error) errors.direccion = error
  }

  if (!email) errors.email = 'Ingresá tu email.'
  else if (!EMAIL_RE.test(email)) errors.email = 'El email no es válido.'

  return errors
}

// ─── Admin ──────────────────────────────────────────────────

/** Login: email válido y contraseña de 8 a 72 caracteres (README 6). */
export function validateLogin({ email, password }) {
  const errors = {}
  if (!email.trim()) errors.email = 'Ingresá tu email.'
  else if (!EMAIL_RE.test(email.trim())) errors.email = 'El email no es válido.'

  if (!password) errors.password = 'Ingresá tu contraseña.'
  else if (password.length < 8 || password.length > 72) errors.password = 'La contraseña tiene entre 8 y 72 caracteres.'
  return errors
}

/** Categoría: nombre 2–100, descripción hasta 1000 (README 7.1). */
export function validateCategory({ nombre, descripcion }) {
  const errors = {}
  const name = nombre.trim()
  if (!name) errors.nombre = 'El nombre es obligatorio.'
  else {
    const error = lengthError(name, 2, 100, 'El nombre')
    if (error) errors.nombre = error
  }
  if (descripcion.trim().length > 1000) errors.descripcion = 'La descripción puede tener hasta 1000 caracteres.'
  return errors
}

/** Producto (README 7.2). Los valores llegan como texto desde el formulario. */
export function validateProduct({ categoriaId, nombre, descripcion, precio, costo, stock }) {
  const errors = {}
  if (!categoriaId) errors.categoriaId = 'Elegí una categoría.'

  const name = nombre.trim()
  if (!name) errors.nombre = 'El nombre es obligatorio.'
  else {
    const error = lengthError(name, 2, 150, 'El nombre')
    if (error) errors.nombre = error
  }

  if (descripcion.trim().length > 5000) errors.descripcion = 'La descripción puede tener hasta 5000 caracteres.'

  const precioError = moneyError(precio, { label: 'El precio' })
  if (precioError) errors.precio = precioError

  const costoError = moneyError(costo, { label: 'El costo', required: false })
  if (costoError) errors.costo = costoError

  if (String(stock).trim() !== '' && !/^\d+$/.test(String(stock).trim())) {
    errors.stock = 'El stock debe ser un número entero mayor o igual a 0.'
  } else if (Number(stock) > STOCK_MAX) {
    errors.stock = `El stock puede ser hasta ${STOCK_MAX.toLocaleString('es-AR')}.`
  }
  return errors
}

/** Clave para comparar nombres de color como el backend (sin mayúsculas ni tildes). */
export const colorKey = (name) =>
  name.normalize('NFD').replace(/\p{Diacritic}/gu, '').trim().toLowerCase()

/**
 * Colores del producto: [{ key, nombre, stock (texto) }].
 * @returns {{ _list?: string } & Record<string, string>} errores por `key` de fila (y `_list` general)
 */
export function validateColors(colors) {
  const errors = {}
  if (colors.length === 0) errors._list = 'Agregá al menos un color, o desmarcá "Se vende por color".'
  if (colors.length > COLOR_MAX) errors._list = `Podés cargar hasta ${COLOR_MAX} colores.`

  const seen = new Set()
  for (const color of colors) {
    const rowErrors = []
    const name = color.nombre.trim()
    if (!name) rowErrors.push('Poné el nombre del color.')
    else if (name.length > COLOR_NAME_MAX) rowErrors.push(`El nombre puede tener hasta ${COLOR_NAME_MAX} caracteres.`)
    else if (seen.has(colorKey(name))) rowErrors.push(`"${name}" está repetido.`)
    if (name) seen.add(colorKey(name))

    const stock = String(color.stock).trim()
    if (!/^\d+$/.test(stock)) rowErrors.push('El stock debe ser un número entero mayor o igual a 0.')
    else if (Number(stock) > STOCK_MAX) rowErrors.push(`El stock puede ser hasta ${STOCK_MAX.toLocaleString('es-AR')}.`)

    if (rowErrors.length) errors[color.key] = rowErrors.join(' ')
  }
  return errors
}

// ─── Pedidos (admin) ────────────────────────────────────────

/**
 * Datos del cliente en venta manual / corrección de pedido (README 7.3).
 * Solo el nombre es obligatorio; el resto se valida si viene.
 */
export function validateOrderCustomer({ clienteNombre, clienteTelefono, clienteDireccion, clienteEmail }) {
  const errors = {}
  const name = clienteNombre.trim()
  if (!name) errors.clienteNombre = 'El nombre es obligatorio.'
  else {
    const error = lengthError(name, 2, 150, 'El nombre')
    if (error) errors.clienteNombre = error
  }

  const phone = clienteTelefono.trim()
  if (phone && (!PHONE_RE.test(phone) || phone.length < 6 || phone.length > 30)) {
    errors.clienteTelefono = 'Teléfono inválido: de 6 a 30 caracteres, números, espacios, guiones o paréntesis.'
  }

  if (clienteDireccion.trim().length > 255) errors.clienteDireccion = 'La dirección puede tener hasta 255 caracteres.'

  const email = clienteEmail.trim()
  if (email && (!EMAIL_RE.test(email) || email.length > 150)) errors.clienteEmail = 'El email no es válido.'

  return errors
}

/**
 * Ítems de la venta manual: [{ key, productoId, colores, colorId, cantidad, precioUnitario (texto), stock }]
 * `stock` es el del color elegido si el producto se vende por color. Errores por `key`.
 */
export function validateSaleItems(items) {
  const errors = {}
  if (items.length === 0) errors._items = 'Agregá al menos un producto.'
  if (items.length > 50) errors._items = 'La venta puede tener hasta 50 productos.'

  const seen = new Set()
  for (const item of items) {
    const itemErrors = []
    const byColor = item.colores?.length > 0
    if (byColor && !item.colorId) itemErrors.push('Elegí el color.')

    const line = `${item.productoId}:${item.colorId ?? ''}`
    if (seen.has(line)) itemErrors.push('Ya está en la venta: sumá la cantidad en un solo renglón.')
    seen.add(line)

    const qty = String(item.cantidad).trim()
    if (!/^\d+$/.test(qty) || Number(qty) < 1 || Number(qty) > 999) itemErrors.push('Cantidad entre 1 y 999.')
    else if ((!byColor || item.colorId) && Number(qty) > item.stock) itemErrors.push(`Solo hay ${item.stock} en stock.`)

    const priceError = moneyError(item.precioUnitario, { label: 'El precio', required: false })
    if (priceError) itemErrors.push(priceError)

    if (itemErrors.length) errors[item.key] = itemErrors.join(' ')
  }
  return errors
}

// ─── Descuentos ─────────────────────────────────────────────

/**
 * Formulario de descuento. `hasta` es "YYYY-MM-DD" o vacío; `today` en el mismo formato.
 * @returns {Record<string, string>}
 */
export function validateDiscount({ porcentaje, hasta, alcance, seleccionados }, today) {
  const errors = {}
  const pct = String(porcentaje).trim()
  if (!pct) errors.porcentaje = 'Ingresá el porcentaje.'
  else if (!/^\d+$/.test(pct) || Number(pct) < DISCOUNT_MIN || Number(pct) > DISCOUNT_MAX) {
    errors.porcentaje = `Tiene que ser un número entero entre ${DISCOUNT_MIN} y ${DISCOUNT_MAX}.`
  }

  if (hasta && hasta < today) errors.hasta = 'La fecha no puede ser anterior a hoy.'

  if (alcance === 'seleccion') {
    if (seleccionados === 0) errors.alcance = 'Elegí al menos un producto de la lista.'
    else if (seleccionados > DISCOUNT_MAX_IDS) errors.alcance = `Podés elegir hasta ${DISCOUNT_MAX_IDS} productos por vez.`
  }
  return errors
}

// ─── Pérdidas ───────────────────────────────────────────────

/**
 * Pérdida nueva según las reglas del tipo (README 4.4).
 * @param values { tipo, productoId, colorId, colorRequired, cantidad, monto, descripcion }
 * @param rules  LOSS_TYPES[tipo]
 */
export function validateLoss(values, rules) {
  const errors = {}
  if (!values.tipo) {
    errors.tipo = 'Elegí el tipo de pérdida.'
    return errors
  }

  if (rules.product === 'required' && !values.productoId) errors.productoId = 'Elegí el producto.'
  // Producto que se vende por color y la pérdida mueve stock
  if (values.productoId && values.colorRequired && !values.colorId) errors.colorId = 'Elegí el color.'

  if (values.productoId && rules.product !== 'none') {
    const qty = String(values.cantidad).trim()
    if (!/^\d+$/.test(qty) || Number(qty) < 1 || Number(qty) > 9999) errors.cantidad = 'Cantidad entre 1 y 9999.'
  }

  const montoError = moneyError(values.monto, { label: 'El monto', required: rules.monto === 'required', min: 0.01 })
  if (montoError) errors.monto = montoError

  const description = values.descripcion.trim()
  if (rules.descripcionRequired && !description) errors.descripcion = 'Contá brevemente de qué se trata.'
  if (description.length > 1000) errors.descripcion = 'La descripción puede tener hasta 1000 caracteres.'

  return errors
}

/** Edición de pérdida: solo monto, descripción y fecha. */
export function validateLossEdit({ monto, descripcion }) {
  const errors = {}
  const montoError = moneyError(monto, { label: 'El monto', min: 0.01 })
  if (montoError) errors.monto = montoError
  if (descripcion.trim().length > 1000) errors.descripcion = 'La descripción puede tener hasta 1000 caracteres.'
  return errors
}
