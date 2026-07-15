import { Liquid } from "liquidjs";

export function createShopifyLiquidEngine() {
  const engine = new Liquid();

  // 1. Shopify Asset & HTML Tags
  engine.registerFilter('asset_url', (v) => v || '');
  engine.registerFilter('stylesheet_tag', (v) => `<link rel="stylesheet" href="${v}">`);
  engine.registerFilter('script_tag', (v) => `<script src="${v}"></script>`);
  engine.registerFilter('image_tag', (v, args) => {
    const classAttr = args && args.class ? `class="${args.class}"` : '';
    const altAttr = args && args.alt ? `alt="${args.alt}"` : '';
    return `<img src="${v}" ${classAttr} ${altAttr} />`;
  });

  // 2. Shopify Image Helpers
  engine.registerFilter('image_url', (v, args) => {
    if (!v) return "https://images.unsplash.com/photo-1523275335684-37898b6baf30";
    // If it's already an image URL, just return it
    if (typeof v === 'string' && v.startsWith('http')) return v;
    return "https://images.unsplash.com/photo-1523275335684-37898b6baf30";
  });
  engine.registerFilter('img_url', (v, size) => {
    if (!v) return "https://images.unsplash.com/photo-1523275335684-37898b6baf30";
    if (typeof v === 'string' && v.startsWith('http')) return v;
    return "https://images.unsplash.com/photo-1523275335684-37898b6baf30";
  });

  // 3. Shopify SVGs & Placeholders
  engine.registerFilter('placeholder_svg_tag', (v) => {
    return `<div style="background:#e3e5e7; color:#8c9196; border:1px dashed #ccc; width:100%; height:100%; min-height:150px; display:flex; align-items:center; justify-content:center; font-family:sans-serif;">Placeholder SVG: ${v}</div>`;
  });

  // 4. Money & Pricing Filters
  engine.registerFilter('money', (v) => {
    const price = parseFloat(v || 0);
    return `$${(price / 100).toFixed(2)}`;
  });
  engine.registerFilter('money_with_currency', (v) => {
    const price = parseFloat(v || 0);
    return `$${(price / 100).toFixed(2)} USD`;
  });

  // 5. Localization & String manipulation
  engine.registerFilter('t', (v) => v || '');
  engine.registerFilter('escape', (v) => v || '');
  engine.registerFilter('newline_to_br', (v) => v ? v.replace(/\n/g, '<br>') : '');
  engine.registerFilter('link_to', (v, url) => `<a href="${url}">${v}</a>`);

  // 6. Color modifiers (Shopify theme variables support)
  engine.registerFilter('color_modify', (v) => v || '');
  engine.registerFilter('color_to_rgb', (v) => v || '');
  engine.registerFilter('color_darken', (v) => v || '');
  engine.registerFilter('color_lighten', (v) => v || '');

  return engine;
}

export function parseSchema(liquidCode) {
  if (!liquidCode) return null;
  try {
    const match = liquidCode.match(/{%\s*schema\s*%}([\s\S]*?){%\s*endschema\s*%}/);
    if (match && match[1]) {
      return JSON.parse(match[1].trim());
    }
  } catch (e) {
    console.error("Failed to parse section schema:", e);
  }
  return null;
}
