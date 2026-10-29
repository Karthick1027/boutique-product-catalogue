/** Explains a disabled "Continue to WhatsApp" button, right where the customer sees it. */
export function NotConfiguredNote({ id }: { id: string }) {
  return (
    <p id={id} className="text-sm font-medium text-warning">
      Unavailable until the bakery adds its WhatsApp number. (Your own number above is only used so the bakery can reply.)
      {process.env.NODE_ENV !== "production" && (
        <span className="mt-1 block font-normal text-muted">
          Developer note: set <code>settings.whatsappNumber</code> in this bakery&apos;s file under <code>src/content/bakeries/</code> and
          rebuild.
        </span>
      )}
    </p>
  );
}
