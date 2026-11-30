/** Converts a Zimbabwean number like "077 255 0123" to "263772550123" for wa.me links. */
export function whatsappNumber(phone) {
  let n = String(phone || '').replace(/\D/g, '');
  if (n.startsWith('00')) n = n.slice(2);
  else if (n.startsWith('0')) n = `263${n.slice(1)}`;
  return n.length >= 9 ? n : null;
}

export function whatsappLink(phone, message = '') {
  const n = whatsappNumber(phone);
  return n ? `https://wa.me/${n}${message ? `?text=${encodeURIComponent(message)}` : ''}` : null;
}
