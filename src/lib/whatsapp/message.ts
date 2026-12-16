export function buildWhatsAppUrl(configuredNumber: string, message: string): string | null {
  const value = configuredNumber.trim();
  if (!/^\+?[1-9][\d ()-]*$/.test(value)) return null;

  const digits = value.replace(/\D/g, "");
  if (!/^[1-9]\d{7,14}$/.test(digits)) return null;

  return "https://wa.me/" + digits + "?text=" + encodeURIComponent(message);
}

export function buildProductQuestionMessage(
  boutiqueName: string,
  productName: string,
  productUrl: string,
  { id, size, colour }: { id?: string; size?: string; colour?: string } = {},
) {
  return [
    `Hello ${boutiqueName}! I’m interested in this piece.`,
    `Product: ${productName}`,
    id && `Product ID: ${id}`,
    size && `Size: ${size}`,
    colour && `Colour: ${colour}`,
    `Product link: ${productUrl}`,
    "Please share more details.",
  ].filter(Boolean).join("\n");
}
