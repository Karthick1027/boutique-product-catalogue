/** Explains a disabled "Continue to WhatsApp" button, right where the customer sees it. */
export function NotConfiguredNote({ id }: { id: string }) {
  return (
    <p id={id} className="text-sm font-medium text-warning">
      Unavailable until the bakery adds its WhatsApp number. (Your own number above is only used so the bakery can reply.)
      {process.env.NODE_ENV !== "production" && (
        <span className="mt-1 block font-normal text-muted">
          Developer note: save the number in Admin → Settings → Contact → “WhatsApp number for orders” (the app must be connected to Firebase
          or started with <code>npm run dev:emulators</code>), or set <code>NEXT_PUBLIC_BAKERY_WHATSAPP_NUMBER</code> in <code>.env.local</code>{" "}
          and restart the dev server.
        </span>
      )}
    </p>
  );
}
