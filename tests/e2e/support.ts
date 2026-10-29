import { expect, type Page } from "@playwright/test";
import { activeBakery } from "../../src/content/bakeries";

/** The default bakery's configured WhatsApp number (src/content/bakeries/little-oven). */
export const BAKERY_WHATSAPP_NUMBER = activeBakery.settings.whatsappNumber;

export const viewports = [
  { name: "small-mobile-360x800", width: 360, height: 800, mobile: true },
  { name: "mobile-390x844", width: 390, height: 844, mobile: true },
  { name: "large-mobile-430x932", width: 430, height: 932, mobile: true },
  { name: "tablet-portrait-768x1024", width: 768, height: 1024, mobile: true },
  { name: "tablet-landscape-1024x768", width: 1024, height: 768, mobile: true },
  { name: "laptop-1366x768", width: 1366, height: 768, mobile: false },
  { name: "desktop-1920x1080", width: 1920, height: 1080, mobile: false },
  // 1366×768 at 200% browser zoom leaves a 683×384 CSS-pixel viewport.
  { name: "laptop-200pct-zoom-683x384", width: 683, height: 384, mobile: false },
] as const;

export type Viewport = (typeof viewports)[number];

export function contextOptions(viewport: Viewport) {
  return {
    viewport: { width: viewport.width, height: viewport.height },
    isMobile: viewport.mobile && viewport.width < 1024,
    hasTouch: viewport.mobile,
  };
}

/** Fails if anything makes the page scroll sideways. */
export async function expectNoHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(() => {
    const width = document.documentElement.clientWidth;
    const offenders = Array.from(document.querySelectorAll<HTMLElement>("body *"))
      .filter((element) => {
        const rect = element.getBoundingClientRect();
        if (rect.width === 0 || rect.height === 0) return false;
        // Entirely off-screen to the left (e.g. the spam honeypot) can't cause sideways scrolling.
        if (rect.right <= 0) return false;
        // Ignore content inside horizontally scrollable strips (e.g. category chips).
        for (let parent = element.parentElement; parent; parent = parent.parentElement) {
          const style = getComputedStyle(parent);
          if (style.overflowX === "auto" || style.overflowX === "scroll" || style.overflowX === "hidden" || style.overflowX === "clip") return false;
        }
        return rect.right > width + 1 || rect.left < -1;
      })
      .slice(0, 5)
      .map((element) => `${element.tagName.toLowerCase()}.${element.className.toString().slice(0, 60)}`);
    return { scrollWidth: document.documentElement.scrollWidth, width, offenders };
  });
  expect(overflow.offenders, `elements overflowing a ${overflow.width}px viewport`).toEqual([]);
  expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.width + 1);
}

/** Interactive controls should be comfortably tappable (~44px; 40px minimum). */
export async function expectTouchFriendlyControls(page: Page, scope = "body") {
  const small = await page.evaluate((selector) => {
    const root = document.querySelector(selector);
    if (!root) return [];
    return Array.from(root.querySelectorAll<HTMLElement>("button, input:not([type=checkbox]):not([type=radio]), select, textarea, [role=button]"))
      .filter((element) => {
        const rect = element.getBoundingClientRect();
        const style = getComputedStyle(element);
        const hidden = rect.width === 0 || rect.height === 0 || style.visibility === "hidden" || element.closest("[aria-hidden=true], .sr-only");
        return !hidden && rect.height < 40;
      })
      .map((element) => `${element.tagName.toLowerCase()} "${(element.getAttribute("aria-label") ?? element.textContent ?? "").trim().slice(0, 30)}" ${Math.round(element.getBoundingClientRect().height)}px`);
  }, scope);
  expect(small, "controls shorter than 40px").toEqual([]);
}

export const BASKET_KEY = "little-oven:basket:v1";

export function sampleBasket() {
  return JSON.stringify([
    {
      lineId: "e2e-line-1",
      productId: "chocolate-truffle-cake",
      variantId: "1kg",
      addOnIds: ["candles"],
      quantity: 2,
      inscription: "Happy Birthday",
      snapshot: {
        name: "Chocolate Truffle Cake",
        slug: "chocolate-truffle-cake",
        variantLabel: "1 kg",
        addOnLabels: ["Birthday candles"],
        unitPricePaise: 125000,
        imageUrl: null,
      },
      addedAt: 1,
    },
  ]);
}

/** Seeds the basket once (not on every navigation). */
export async function seedBasket(page: Page) {
  await page.addInitScript(
    ([key, value]) => {
      if (!window.sessionStorage.getItem("e2e-seeded")) {
        window.localStorage.setItem(key, value);
        window.sessionStorage.setItem("e2e-seeded", "1");
      }
    },
    [BASKET_KEY, sampleBasket()] as const,
  );
}
