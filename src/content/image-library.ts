/**
 * Images bundled with the site in public/images. Admins can choose these for
 * products, categories and the logo, which is the only option while photo
 * uploads are turned off (no Firebase Storage; see isStorageEnabled).
 *
 * To add one: put the file in public/images (JPEG, PNG, WebP or AVIF, ideally
 * under 500 KB), list it below and redeploy. These files are public.
 */
export const imageLibrary: { src: string; label: string }[] = [
  { src: "/images/hero-cake.png", label: "Two-tier celebration cake with berries" },
];

export function isLibraryImage(url: string): boolean {
  return imageLibrary.some((image) => image.src === url);
}
