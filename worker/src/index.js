const ALLOWED_ORIGINS = new Set([
  "https://thestonerpost.com",
  "https://snn.burnschronikstudios.com",
]);
const FROM = "snn@burnschronikstudios.com";
const TO = "burnschronik@gmail.com";
const MAX_BYTES = 8 * 1024 * 1024;

const TYPES = {
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/heic": "heic",
  "image/heif": "heic",
};

function corsHeaders(origin) {
  return {
    "Access-Control-Allow-Origin": ALLOWED_ORIGINS.has(origin) ? origin : "https://thestonerpost.com",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Vary": "Origin",
  };
}

function json(status, body, origin) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", ...corsHeaders(origin) },
  });
}

function allowedOrigin(request) {
  return ALLOWED_ORIGINS.has(request.headers.get("Origin"));
}

function extension(filename, type) {
  const fromType = TYPES[type];
  if (fromType) return fromType;
  const match = /\.(jpe?g|png|webp|heic|heif)$/i.exec(filename || "");
  return match ? match[1].toLowerCase().replace("jpeg", "jpg") : "";
}

function headerSafe(value) {
  return String(value || "").replace(/[\r\n]+/g, " ").trim();
}

function wrapBase64(input) {
  const lines = [];
  for (let i = 0; i < input.length; i += 76) lines.push(input.slice(i, i + 76));
  return lines.join("\r\n");
}

function bytesToBase64(bytes) {
  let binary = "";
  const chunk = 0x4000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

function submissionKind(value) {
  const kind = headerSafe(value);
  if (kind === "grow" || kind === "review") return kind;
  return "photo";
}

function buildRawMessage({ kind, credit, email, city, caption, strain, setting, medium, week, details, reviewType, product, brand, license, retailer, price, notes, filename, contentType, bytes }) {
  const boundary = "snn-" + crypto.randomUUID();
  const subject = kind === "grow" ? "The Stoner Post Submit Your Grow" : kind === "review" ? "The Stoner Post Review Submission" : "The Stoner Post Picture of the Week";
  const text = [
    "A submission arrived from thestonerpost.com.",
    "Kind: " + kind,
    "",
    "Name / credit: " + (credit || "(none)"),
    "Email: " + (email || "(none)"),
    "City: " + (city || "(none)"),
    "Type: " + (reviewType || "(none)"),
    "Product: " + (product || "(none)"),
    "Brand: " + (brand || "(none)"),
    "License: " + (license || "(none)"),
    "Retailer: " + (retailer || "(none)"),
    "Price and date: " + (price || "(none)"),
    "Notes: " + (notes || "(none)"),
    "Strain: " + (strain || "(none)"),
    "Indoor or outdoor: " + (setting || "(none)"),
    "Medium: " + (medium || "(none)"),
    "Week: " + (week || "(none)"),
    "Grow details: " + (details || "(none)"),
    "Caption: " + (caption || "(none)"),
    "",
    "The sender checked both boxes: they are 21 or older, and The Stoner Post may publish this with credit.",
    "",
  ].join("\r\n");
  const headers = [
    "MIME-Version: 1.0",
    "From: The Stoner Post <" + FROM + ">",
    "To: " + TO,
    "Subject: " + subject,
  ];
  if (!bytes) {
    return headers.concat([
      "Content-Type: text/plain; charset=utf-8",
      "",
      text,
    ]).join("\r\n");
  }
  const safeName = headerSafe(filename).replace(/"/g, "") || "shot";
  const encoded = wrapBase64(bytesToBase64(bytes));
  return headers.concat([
    "Content-Type: multipart/mixed; boundary=\"" + boundary + "\"",
    "",
    "--" + boundary,
    "Content-Type: text/plain; charset=utf-8",
    "Content-Transfer-Encoding: 8bit",
    "",
    text,
    "--" + boundary,
    "Content-Type: " + contentType + "; name=\"" + safeName + "\"",
    "Content-Transfer-Encoding: base64",
    "Content-Disposition: attachment; filename=\"" + safeName + "\"",
    "",
    encoded,
    "--" + boundary + "--",
    "",
  ]).join("\r\n");
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin");
    if (!allowedOrigin(request)) {
      return json(403, { ok: false, error: "origin" }, origin);
    }
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders(origin) });
    }
    if (request.method !== "POST") {
      return json(405, { ok: false, error: "method" }, origin);
    }

    let form;
    try {
      form = await request.formData();
    } catch {
      return json(400, { ok: false, error: "form" }, origin);
    }

    if ((form.get("company") || "").toString().trim()) {
      return json(200, { ok: true }, origin);
    }
    if (form.get("age21") !== "yes" || form.get("permission") !== "yes") {
      return json(400, { ok: false, error: "checks" }, origin);
    }

    const kind = submissionKind(form.get("kind"));
    const photo = form.get("photo");
    const hasPhoto = photo && typeof photo.arrayBuffer === "function" && photo.size > 0;
    if (!hasPhoto && kind !== "review") {
      return json(400, { ok: false, error: "photo" }, origin);
    }
    let filename = "";
    let contentType = "";
    let bytes = null;
    if (hasPhoto) {
      if (photo.size > MAX_BYTES) return json(400, { ok: false, error: "size" }, origin);
      const type = (photo.type || "").toLowerCase();
      const ext = extension(photo.name, type);
      if (!ext) return json(400, { ok: false, error: "type" }, origin);
      contentType = TYPES[type] ? type : "image/" + (ext === "jpg" ? "jpeg" : ext);
      bytes = new Uint8Array(await photo.arrayBuffer());
      filename = (headerSafe(photo.name) || "shot") + (/\.[a-z0-9]+$/i.test(photo.name || "") ? "" : "." + ext);
    }
    const raw = buildRawMessage({
      kind,
      credit: headerSafe(form.get("credit")),
      email: headerSafe(form.get("email")),
      city: headerSafe(form.get("city")),
      caption: headerSafe(form.get("caption")),
      strain: headerSafe(form.get("strain")),
      setting: headerSafe(form.get("setting")),
      medium: headerSafe(form.get("medium")),
      week: headerSafe(form.get("week")),
      details: headerSafe(form.get("details")),
      reviewType: headerSafe(form.get("type")),
      product: headerSafe(form.get("product")),
      brand: headerSafe(form.get("brand")),
      license: headerSafe(form.get("license")),
      retailer: headerSafe(form.get("retailer")),
      price: headerSafe(form.get("price")),
      notes: headerSafe(form.get("notes")),
      filename,
      contentType,
      bytes,
    });

    const { EmailMessage } = await import("cloudflare:email");
    await env.EMAIL.send(new EmailMessage(FROM, TO, raw));
    return json(200, { ok: true }, origin);
  },
};
