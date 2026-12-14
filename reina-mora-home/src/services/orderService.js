import { api } from './apiClient'

export const orderService = {
  /**
   * Encarga el pedido desde el carrito. La respuesta trae `whatsappUrl`.
   * @param {{cartToken, nombreApellido, telefono, direccion, email}} data
   */
  create: (data) => api.post('/pedidos', data),
}
