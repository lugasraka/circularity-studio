/**
 * Locale-pinned number formatting for anything rendered on the server.
 * A bare toLocaleString() differs between Node (en-US: 4,469) and the
 * browser (e.g. de-CH: 4'469), which fails hydration. en-IE matches
 * the site locale in app/layout.tsx and the exporters' fmt helper.
 */
export function formatNumber(value: number): string {
  return value.toLocaleString("en-IE");
}
