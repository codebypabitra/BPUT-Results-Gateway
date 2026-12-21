import type { Express, Request, Response } from 'express';

/**
 * Safely resolves the public origin (protocol + host) for canonical tags,
 * sitemap.xml, and robots.txt. Prefers APP_URL when set, otherwise falls
 * back to the validated request headers.
 */
export function resolvePublicOrigin(req: Request): string {
  const configured = process.env.APP_URL?.trim();
  if (configured) {
    try {
      const parsed = new URL(configured);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        return `${parsed.protocol}//${parsed.host}`;
      }
    } catch {
      // Ignore malformed APP_URL and fall back to request headers
    }
  }

  const forwardedProto = String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim();
  const proto = forwardedProto === 'https' || forwardedProto === 'http'
    ? forwardedProto
    : req.protocol || 'https';

  const rawHost = String(req.headers['x-forwarded-host'] || req.headers.host || '')
    .split(',')[0]
    .trim();
  // Allow only valid hostname/port characters to prevent header injection
  const safeHost = /^[a-zA-Z0-9.-]+(:\d{1,5})?$/.test(rawHost) ? rawHost : '';

  if (safeHost) {
    return `${proto}://${safeHost}`;
  }
  return '';
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function escapeHtmlAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export function injectCanonicalMeta(html: string, origin: string): string {
  if (!origin) return html;
  const safeOrigin = escapeHtmlAttr(origin);
  const canonicalUrl = `${safeOrigin}/`;
  const ogImageUrl = `${safeOrigin}/og-image.jpg`;

  let output = html;

  // Replace or inject canonical link
  if (/<link\s+rel=["']canonical["'][^>]*>/i.test(output)) {
    output = output.replace(
      /<link\s+rel=["']canonical["'][^>]*>/i,
      `<link rel="canonical" href="${canonicalUrl}" />`
    );
  } else {
    output = output.replace(
      '</head>',
      `    <link rel="canonical" href="${canonicalUrl}" />\n  </head>`
    );
  }

  // Update og:url
  if (/<meta\s+property=["']og:url["'][^>]*>/i.test(output)) {
    output = output.replace(
      /<meta\s+property=["']og:url["'][^>]*>/i,
      `<meta property="og:url" content="${canonicalUrl}" />`
    );
  } else {
    output = output.replace(
      '</head>',
      `    <meta property="og:url" content="${canonicalUrl}" />\n  </head>`
    );
  }

  // Upgrade relative og:image & twitter:image to absolute HTTPS URLs
  output = output.replace(
    /(<meta\s+property=["']og:image["']\s+content=["'])\/og-image\.jpg(["'])/i,
    `$1${ogImageUrl}$2`
  );
  output = output.replace(
    /(<meta\s+name=["']twitter:image["']\s+content=["'])\/og-image\.jpg(["'])/i,
    `$1${ogImageUrl}$2`
  );

  // Upgrade relative JSON-LD URLs to absolute URLs for Google Rich Results validation
  output = output
    .replace('"target": "/?regd={search_term_string}"', `"target": "${safeOrigin}/?regd={search_term_string}"`)
    .replace('"item": "/"', `"item": "${safeOrigin}/"`)
    .replace('"item": "/?mode=bulk"', `"item": "${safeOrigin}/?mode=bulk"`)
    .replace('"item": "/?mode=compare"', `"item": "${safeOrigin}/?mode=compare"`);

  return output;
}

export function setupSeoRoutes(app: Express): void {
  app.get('/robots.txt', (req: Request, res: Response) => {
    const origin = resolvePublicOrigin(req);
    const lines = [
      'User-agent: *',
      'Allow: /',
      'Disallow: /api/',
      '',
    ];
    if (origin) {
      lines.push(`Sitemap: ${origin}/sitemap.xml`);
    }
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.send(`${lines.join('\n')}\n`);
  });

  app.get('/sitemap.xml', (req: Request, res: Response) => {
    const origin = resolvePublicOrigin(req);
    const lastmod = new Date().toISOString().split('T')[0];

    const entries = [
      { path: '/', changefreq: 'daily', priority: '1.0' },
      { path: '/?mode=bulk', changefreq: 'weekly', priority: '0.8' },
      { path: '/?mode=compare', changefreq: 'weekly', priority: '0.8' },
    ];

    const urlTags = entries
      .map((entry) => {
        const loc = origin ? `${origin}${entry.path}` : entry.path;
        return [
          '  <url>',
          `    <loc>${escapeXml(loc)}</loc>`,
          `    <lastmod>${lastmod}</lastmod>`,
          `    <changefreq>${entry.changefreq}</changefreq>`,
          `    <priority>${entry.priority}</priority>`,
          '  </url>',
        ].join('\n');
      })
      .join('\n');

    const xml = [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
      urlTags,
      '</urlset>',
      '',
    ].join('\n');

    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.send(xml);
  });
}
