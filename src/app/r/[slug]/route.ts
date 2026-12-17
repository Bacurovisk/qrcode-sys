import { createHash } from "crypto";
import { type NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isBotUserAgent } from "@/lib/bot";
import { buildWhatsappLink } from "@/lib/whatsapp";
import { clientIp, rateLimitIp } from "@/lib/clientIp";
import { PREVIEW_SLUG } from "@/lib/site";
import { checkRateLimit } from "@/lib/rateLimit";
import {
  bypassCookieName,
  bypassCookieValue,
  isBypassCookieValid,
  verifyTurnstileToken,
} from "@/lib/turnstile";
import {
  buildMailto,
  buildMapsUrl,
  buildPix,
  buildSmsRedirect,
  buildTel,
  buildVCard,
  type AppPayload,
  type ContactPayload,
  type EmailPayload,
  type LocationPayload,
  type PhonePayload,
  type PixPayload,
  type QrKind,
  type SmsPayload,
  type SocialPayload,
  type TextPayload,
  type UrlPayload,
  type WhatsappPayload,
  type WifiPayload,
} from "@/lib/qrContent";

function hashIp(ip: string): string {
  const salt = process.env.SCAN_IP_SALT ?? "qrcode-sys";
  return createHash("sha256").update(`${salt}:${ip}`).digest("hex").slice(0, 32);
}

// All of the HTML below interpolates user-supplied values (QR name, wifi
// password, pix payer name, free text, etc.) into a page served to whoever
// scans someone else's QR code — every such value MUST go through this
// before landing in the markup, or it's a stored XSS vector.
function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

// Mesmo desenho do LogoMark / src/app/icon.svg. Texto fixo, sem dado de usuário.
const LOGO_SVG = `<svg width="24" height="24" viewBox="0 0 48 48" aria-hidden="true"><rect width="48" height="48" rx="9" fill="#171717"/><rect x="6" y="6" width="14" height="14" fill="#fff"/><rect x="8" y="8" width="10" height="10" fill="#171717"/><rect x="10" y="10" width="6" height="6" fill="#fff"/><rect x="28" y="6" width="14" height="14" fill="#fff"/><rect x="30" y="8" width="10" height="10" fill="#171717"/><rect x="32" y="10" width="6" height="6" fill="#fff"/><rect x="6" y="28" width="14" height="14" fill="#fff"/><rect x="8" y="30" width="10" height="10" fill="#171717"/><rect x="10" y="32" width="6" height="6" fill="#fff"/><rect x="30" y="30" width="6" height="6" fill="#fff"/></svg>`;

function page(title: string, bodyHtml: string, status = 200): NextResponse {
  const html = `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${escapeHtml(title)}</title>
<style>
  * { box-sizing: border-box; }
  body { margin: 0; min-height: 100vh; background: #fafafa; color: #171717; font-family: -apple-system, system-ui, "Segoe UI", Roboto, sans-serif; -webkit-font-smoothing: antialiased; }
  /* Grade esmaecida do topo, a mesma do site (GridBackdrop). */
  body::before { content: ""; position: fixed; inset: 0; z-index: -1; pointer-events: none; background-image: linear-gradient(to right, #e5e5e5 1px, transparent 1px), linear-gradient(to bottom, #e5e5e5 1px, transparent 1px); background-size: 32px 32px; -webkit-mask-image: radial-gradient(ellipse at top, black 15%, transparent 65%); mask-image: radial-gradient(ellipse at top, black 15%, transparent 65%); }
  main { max-width: 420px; margin: 0 auto; padding: 32px 20px 48px; text-align: center; }
  .brand { display: inline-flex; align-items: center; gap: 8px; margin-bottom: 32px; color: #171717; font-size: 15px; font-weight: 600; letter-spacing: -0.01em; text-decoration: none; }
  h1 { font-size: 24px; letter-spacing: -0.02em; margin: 0 0 12px; }
  p { color: #525252; font-size: 15px; line-height: 1.55; }
  .card { background: #fff; border: 1px solid #e5e5e5; border-radius: 16px; padding: 6px 20px; margin-top: 20px; text-align: left; box-shadow: 0 1px 2px rgba(0, 0, 0, 0.05); }
  .row { display: flex; justify-content: space-between; align-items: baseline; gap: 12px; padding: 12px 0; border-bottom: 1px solid #f0f0f0; }
  .row:last-child { border-bottom: none; }
  .label { color: #737373; font-size: 13px; }
  .value { font-weight: 600; word-break: break-word; text-align: right; }
  button, a.btn { display: flex; align-items: center; justify-content: center; width: 100%; min-height: 44px; margin-top: 16px; padding: 10px 20px; background: #171717; color: #fff; border: none; border-radius: 12px; font: inherit; font-size: 14px; font-weight: 500; text-decoration: none; cursor: pointer; box-shadow: 0 1px 2px rgba(0, 0, 0, 0.08); transition: background 0.15s, transform 0.15s, box-shadow 0.15s; }
  button:hover, a.btn:hover { background: #262626; transform: translateY(-1px); box-shadow: 0 4px 12px rgba(0, 0, 0, 0.12); }
  button:focus-visible, a.btn:focus-visible { outline: 2px solid #171717; outline-offset: 2px; }
  button + button, a.btn + a.btn { margin-top: 8px; }
  textarea { width: 100%; margin-top: 16px; padding: 12px; border: 1px solid #e5e5e5; border-radius: 12px; background: #f5f5f5; color: #404040; font-family: ui-monospace, monospace; font-size: 12px; resize: none; }
  .cf-turnstile { display: flex; justify-content: center; margin-top: 16px; }
</style>
</head>
<body><main><a class="brand" href="/">${LOGO_SVG}qrcode-sys</a>${bodyHtml}</main></body>
</html>`;
  return new NextResponse(html, {
    status,
    headers: { "Content-Type": "text/html; charset=utf-8" },
  });
}

const SCAN_LIMIT = 30;
// Quem resolveu o desafio ganha um limite maior por 10 min, não acesso ilimitado.
const SCAN_BYPASS_LIMIT = 300;
const SCAN_WINDOW_MS = 60_000;

function turnstileChallengePage(slug: string, errorMsg?: string): NextResponse {
  const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
  if (!siteKey) {
    // Sem Turnstile configurado neste ambiente não há como oferecer o
    // desafio — bloqueia direto em vez de servir uma página sem saída.
    return NextResponse.json(
      { error: "Muitas requisições, tente novamente mais tarde" },
      { status: 429 }
    );
  }

  const body = `
    <h1>Confirme que você não é um robô</h1>
    ${errorMsg ? `<p style="color:#b91c1c">${escapeHtml(errorMsg)}</p>` : ""}
    <p>Detectamos muitos acessos seguidos vindos do seu endereço. Resolva o desafio abaixo para continuar.</p>
    <form id="ts-form" method="POST" action="/r/${encodeURIComponent(slug)}">
      <div class="cf-turnstile" data-sitekey="${escapeHtml(siteKey)}" data-callback="onTurnstileOk"></div>
      <p id="ts-status" role="status">Assim que a verificação terminar, você segue automaticamente.</p>
    </form>
    <script>
      // Envia sozinho, uma vez só: o token vale para um único uso, e um segundo envio
      // (botão apertado de novo enquanto o destino carrega) era recusado.
      var sent = false;
      var failures = 0;
      var key = 'ts-auto:' + location.pathname;
      var statusEl = document.getElementById('ts-status'); // não "status": é propriedade do window e vira texto
      // Se o desafio voltou logo depois de um envio, o cookie de liberação não foi
      // aceito (navegador bloqueando cookies): parar em vez de reenviar em loop.
      function recentlySent() {
        try { return Date.now() - Number(sessionStorage.getItem(key) || 0) < 30000; }
        catch (e) { return true; }
      }
      function onTurnstileOk(token) {
        if (sent) return;
        if (recentlySent()) {
          statusEl.textContent = 'Não conseguimos liberar seu acesso. Verifique se o navegador aceita cookies deste site e tente de novo em 1 minuto.';
          statusEl.style.color = '#b91c1c';
          return;
        }
        sent = true;
        try { sessionStorage.setItem(key, String(Date.now())); } catch (e) {}
        statusEl.textContent = 'Verificado! Abrindo…';
        var target = document.getElementById('ts-form').action;
        // fetch em vez de form.submit(): a CSP (form-action 'self') barra o redirecionamento
        // para o destino do QR quando ele nasce de um formulário. Aqui o POST só grava o
        // cookie de liberação; depois o QR abre como navegação comum.
        fetch(target, {
          method: 'POST',
          body: new URLSearchParams({ 'cf-turnstile-response': token }),
          redirect: 'manual',
          credentials: 'same-origin'
        }).then(function (res) {
          if (res.type === 'opaqueredirect') location.replace(target);
          else failed();
        }, failed);
      }
      function failed() {
        sent = false;
        try { sessionStorage.removeItem(key); } catch (e) {}
        statusEl.textContent = 'Não foi possível confirmar o desafio. Tente novamente.';
        statusEl.style.color = '#b91c1c';
        // Uma nova tentativa automática só: falhas seguidas não viram loop.
        failures++;
        if (failures < 2 && window.turnstile) window.turnstile.reset();
      }
      // Voltar pelo histórico até aqui: o acesso já foi liberado, não há o que reenviar.
      window.addEventListener('pageshow', function (e) {
        if (e.persisted && sent) statusEl.textContent = 'Acesso liberado. Escaneie o QR code de novo se precisar.';
      });
    </script>
    <script src="https://challenges.cloudflare.com/turnstile/v0/api.js" async defer></script>`;

  return page("Verificação de segurança", body, 429);
}

function copyButtonScript(elementId: string, source: "text" | "value" = "text") {
  const read = source === "value" ? `.value` : `.textContent`;
  return `<script>
    document.getElementById('${elementId}-btn').addEventListener('click', function () {
      const text = document.getElementById('${elementId}')${read};
      navigator.clipboard.writeText(text).then(function () {
        var btn = document.getElementById('${elementId}-btn');
        btn.textContent = 'Copiado!';
        setTimeout(function () { btn.textContent = 'Copiar'; }, 1500);
      });
    });
  </script>`;
}

function detectOS(userAgent: string): "android" | "ios" | "other" {
  if (/android/i.test(userAgent)) return "android";
  if (/iphone|ipad|ipod/i.test(userAgent)) return "ios";
  return "other";
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;

  if (slug === PREVIEW_SLUG) {
    return page(
      "Prévia de QR code",
      `<h1>Isto é só uma prévia</h1>
       <p>Este QR code é uma prévia ou um modelo de visual do qrcode-sys e não leva a lugar nenhum. Para ter o seu QR code de verdade, volte ao site e termine a criação.</p>
       <a class="btn" href="/">Ir para o qrcode-sys</a>`,
      404
    );
  }

  const qrCode = await prisma.qrCode.findUnique({ where: { slug } });
  if (!qrCode || qrCode.type !== "DYNAMIC") {
    return NextResponse.json({ error: "QR code não encontrado" }, { status: 404 });
  }

  const ip = clientIp(request.headers);
  const userAgent = request.headers.get("user-agent") ?? "";

  const ipKey = hashIp(rateLimitIp(ip));
  const bypassed = isBypassCookieValid(request.cookies.get(bypassCookieName("scan"))?.value, ip, "scan");
  if (bypassed) {
    if (!checkRateLimit(`scan-ok:${ipKey}`, { limit: SCAN_BYPASS_LIMIT, windowMs: SCAN_WINDOW_MS })) {
      // Já resolveu o desafio; outro não adiantaria, então só espera a janela.
      return NextResponse.json(
        { error: "Muitos acessos seguidos. Tente de novo em 1 minuto." },
        { status: 429, headers: { "Retry-After": "60" } }
      );
    }
  } else if (!checkRateLimit(`scan:${ipKey}`, { limit: SCAN_LIMIT, windowMs: SCAN_WINDOW_MS })) {
    return turnstileChallengePage(slug);
  }

  // Robôs (buscadores, prévia de link do WhatsApp etc.) e HEAD de verificadores
  // de link seguem o redirecionamento normalmente, mas não contam como scan.
  // O Next responde HEAD com este mesmo handler, por isso o teste do método.
  if (request.method === "GET" && !isBotUserAgent(userAgent)) {
    await prisma.scanEvent.create({
      data: {
        qrCodeId: qrCode.id,
        userAgent: userAgent || undefined,
        referrer: request.headers.get("referer") ?? undefined,
        ipHash: ip ? hashIp(ip) : undefined,
      },
    });
  }

  const kind = qrCode.kind as QrKind;
  const payload = qrCode.payload as Record<string, unknown>;

  switch (kind) {
    case "URL":
    case "SOCIAL": {
      const url = (payload as UrlPayload | SocialPayload).url;
      return NextResponse.redirect(url, { status: 302 });
    }

    case "WHATSAPP": {
      const link = buildWhatsappLink(payload as WhatsappPayload);
      if (!link) return NextResponse.json({ error: "Número de WhatsApp inválido" }, { status: 500 });
      return NextResponse.redirect(link, { status: 302 });
    }

    case "PHONE":
      return NextResponse.redirect(buildTel(payload as PhonePayload), { status: 302 });

    case "EMAIL":
      return NextResponse.redirect(buildMailto(payload as EmailPayload), { status: 302 });

    case "SMS":
      return NextResponse.redirect(buildSmsRedirect(payload as SmsPayload), { status: 302 });

    case "LOCATION":
      return NextResponse.redirect(buildMapsUrl(payload as LocationPayload), { status: 302 });

    case "APP": {
      const p = payload as AppPayload;
      const os = detectOS(userAgent);
      const target = os === "android" ? p.androidUrl : os === "ios" ? p.iosUrl : undefined;
      if (target) return NextResponse.redirect(target, { status: 302 });
      if (p.fallbackUrl) return NextResponse.redirect(p.fallbackUrl, { status: 302 });

      const buttons = [
        p.androidUrl
          ? `<a class="btn" href="${escapeHtml(p.androidUrl)}">Baixar para Android</a>`
          : "",
        p.iosUrl ? `<a class="btn" href="${escapeHtml(p.iosUrl)}">Baixar para iPhone</a>` : "",
      ].join("");
      const name = escapeHtml(qrCode.name);
      return page(qrCode.name, `<h1>${name}</h1><p>Escolha sua plataforma:</p>${buttons}`);
    }

    case "TEXT": {
      const p = payload as TextPayload;
      const text = escapeHtml(p.text).replace(/\n/g, "<br/>");
      return page(
        qrCode.name,
        `<h1>${escapeHtml(qrCode.name)}</h1><div class="card"><p style="color:#171717">${text}</p></div>`
      );
    }

    case "CONTACT": {
      const vcard = buildVCard(payload as ContactPayload);
      return new NextResponse(vcard, {
        headers: {
          "Content-Type": "text/vcard; charset=utf-8",
          "Content-Disposition": 'attachment; filename="contato.vcf"',
        },
      });
    }

    case "WIFI": {
      const p = payload as WifiPayload;
      const ssid = escapeHtml(p.ssid);
      const password = p.password ? escapeHtml(p.password) : "";
      return page(
        qrCode.name,
        `<h1>Conectar ao Wifi</h1>
         <div class="card">
           <div class="row"><span class="label">Rede</span><span class="value">${ssid}</span></div>
           ${password ? `<div class="row"><span class="label">Senha</span><span class="value" id="wifi-pass">${password}</span></div>` : ""}
         </div>
         ${password ? `<button id="wifi-pass-btn">Copiar senha</button>` : ""}
         <p>Seu navegador não consegue entrar na rede automaticamente — copie a senha e conecte pelas configurações de Wifi do aparelho.</p>
         ${password ? copyButtonScript("wifi-pass") : ""}`
      );
    }

    case "PIX": {
      const p = payload as PixPayload;
      const code = buildPix(p);
      const name = escapeHtml(p.name);
      const description = p.description ? escapeHtml(p.description) : "";
      return page(
        qrCode.name,
        `<h1>Pagar com Pix</h1>
         <div class="card">
           <div class="row"><span class="label">Recebedor</span><span class="value">${name}</span></div>
           ${p.amount ? `<div class="row"><span class="label">Valor</span><span class="value">${p.amount.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}</span></div>` : `<div class="row"><span class="label">Valor</span><span class="value">A definir</span></div>`}
           ${description ? `<div class="row"><span class="label">Descrição</span><span class="value">${description}</span></div>` : ""}
         </div>
         <textarea id="pix-code" readonly rows="4">${escapeHtml(code)}</textarea>
         <button id="pix-code-btn">Copiar código Pix</button>
         <p>Copie o código e cole em "Pix Copia e Cola" no app do seu banco.</p>
         ${copyButtonScript("pix-code", "value")}`
      );
    }

    default:
      return NextResponse.json({ error: "Tipo de QR não suportado" }, { status: 500 });
  }
}

// Recebe o submit do form da página de desafio (turnstileChallengePage) e,
// se o token for válido, libera esse IP do rate limit por um tempo.
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;

  const ip = clientIp(request.headers);

  const form = await request.formData().catch(() => null);
  const token = form?.get("cf-turnstile-response");

  if (typeof token !== "string" || token.length === 0) {
    console.warn(`turnstile: POST do desafio sem token (form ${form ? "lido" : "ilegível"}, content-type ${request.headers.get("content-type")})`);
  }
  const valid = typeof token === "string" && token.length > 0 && (await verifyTurnstileToken(token, ip));
  if (!valid) {
    return turnstileChallengePage(slug, "Não foi possível confirmar o desafio. Tente novamente.");
  }

  // Location relativo: atrás do proxy o request.url é o endereço interno (https://0.0.0.0:3000).
  const response = new NextResponse(null, {
    status: 303,
    headers: { Location: `/r/${encodeURIComponent(slug)}` },
  });
  response.cookies.set(bypassCookieName("scan"), bypassCookieValue(ip, "scan"), {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/",
    maxAge: 600,
  });
  return response;
}
