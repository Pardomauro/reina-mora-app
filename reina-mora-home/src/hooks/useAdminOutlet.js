import { useOutletContext } from 'react-router-dom'

const noop = () => {}

/** Vuelve a contar los pedidos pendientes del menú lateral (tras cambiar un estado). */
export function useRefreshPending() {
  return useOutletContext()?.refreshPending ?? noop
}
