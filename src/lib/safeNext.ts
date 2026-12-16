/**
 * Girişten sonra dönülecek adres. Yalnızca uygulama içi yollara izin verilir;
 * "?next=https://baska-site.com" gibi bir bağlantı kullanıcıyı dışarı atamasın.
 */
export function safeNext(value: string | null): string {
  if (!value || !value.startsWith("/") || /^\/[/\\]/.test(value) || /[\t\r\n]/.test(value)) {
    return "/";
  }
  return value;
}
