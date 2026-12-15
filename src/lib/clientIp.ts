/**
 * IP de quem fez a requisição, para rate limit e Turnstile.
 *
 * Em produção vem do CF-Connecting-IP, que a Cloudflare sempre sobrescreve.
 * Não use o primeiro valor do X-Forwarded-For: Cloudflare e NPM só acrescentam
 * IPs ao fim dele, então o primeiro é o que o próprio cliente mandou, e dava
 * para trocar a cada requisição e escapar do limite. X-Real-IP (posto pelo
 * NPM) só vale como reserva para acesso sem Cloudflare; essa reserva só é
 * confiável se a origem aceitar conexões apenas da Cloudflare.
 */
export function clientIp(headers: Headers): string {
  return headers.get("cf-connecting-ip")?.trim() || headers.get("x-real-ip")?.trim() || "";
}
