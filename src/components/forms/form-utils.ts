/** Moves focus to the first field with an error so keyboard and screen-reader users land on it. */
export function focusFirstError(fieldErrors: Record<string, string>, idPrefix: string) {
  const first = Object.keys(fieldErrors)[0];
  if (!first) return;
  window.requestAnimationFrame(() => {
    const element = document.getElementById(`${idPrefix}-${first}`) ?? document.querySelector<HTMLElement>(`[name="${first}"]`);
    element?.focus();
    element?.scrollIntoView?.({ block: "center", behavior: "smooth" });
  });
}

/** Hidden field bots tend to fill in. Real visitors never see or reach it. */
export const honeypotProps = {
  name: "website",
  type: "text",
  tabIndex: -1,
  autoComplete: "off",
  "aria-hidden": true,
} as const;
