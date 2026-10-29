/** "Chocolate Truffle Cake!" → "chocolate-truffle-cake". Keeps a trailing hyphen while typing. */
export function slugify(value: string, typing = false): string {
  const slug = value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+/, "")
    .slice(0, 80);
  return typing ? slug.replace(/-{2,}/g, "-") : slug.replace(/-+$/, "");
}

export function newOptionId(prefix: string): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 8)}`;
}
