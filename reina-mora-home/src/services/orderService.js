import { api } from './apiClient'

export const orderService = {
  /**
   * Formas de entrega con su precio (README backend 4.2).
   * → [{ metodo, nombre, detalle, costo }]
   */
  getShippingOptions: (options) => api.get('/envios', options),

  /**
   * Encarga el pedido desde el carrito. La respuesta trae `whatsappUrl`.
   * `direccion` no se envía si `metodoEnvio` es RETIRO.
   * @param {{cartToken, nombreApellido, telefono, metodoEnvio, direccion?}} data
   */
  create: (data) => api.post('/pedidos', data),
}
