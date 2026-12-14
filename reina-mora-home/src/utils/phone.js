/**
 * Link de WhatsApp para escribirle al cliente.
 * Si el número no trae código de país (10 dígitos o menos), asume Argentina celular (+54 9).
 */
export function whatsappLink(phone) {
  if (!phone) return null
  let digits = String(phone).replace(/\D/g, '')
  if (!digits) return null
  if (digits.length <= 10) digits = `549${digits.replace(/^0/, '')}`
  return `https://wa.me/${digits}`
}
