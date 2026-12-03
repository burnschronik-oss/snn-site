const ALLOWED_ORIGIN = "https://snn.burnschronikstudios.com";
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

function corsHeaders() {
  return {
    "Access-Control-Allow-Origin": ALLOWED_ORIGIN,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Vary": "Origin",
  };
}

function json(status, body) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", ...corsHeaders() },
  });
}

function allowedOrigin(request) {
  return request.headers.get("Origin") === ALLOWED_ORIGIN;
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

function buildRawMessage({ kind, credit, city, caption, strain, setting, medium, week, details, filename, contentType, bytes }) {
  const boundary = "snn-" + crypto.randomUUID();
  const subject = kind === "grow" ? "SNN Submit Your Grow" : "SNN Picture of the Week";
  const text = [
    "A submission arrived from snn.burnschronikstudios.com.",
    "Kind: " + kind,
    "",
    "Name / credit: " + (credit || "(none)"),
    "City: " + (city || "(none)"),
    "Strain: " + (strain || "(none)"),
    "Indoor or outdoor: " + (setting || "(none)"),
    "Medium: " + (medium || "(none)"),
    "Week: " + (week || "(none)"),
    "Grow details: " + (details || "(none)"),
    "Caption: " + (caption || "(none)"),
    "",
    "The sender checked both boxes: they are 21 or older, they took the photo, and SNN may publish it with credit.",
    "",
  ].join("\r\n");
  const safeName = headerSafe(filename).replace(/"/g, "") || "shot";
  const encoded = wrapBase64(bytesToBase64(bytes));
  const raw = [
    "MIME-Version: 1.0",
    "From: Stoner News Network <" + FROM + ">",
    "To: " + TO,
    "Subject: " + subject,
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
  ].join("\r\n");
  return raw;
}

export default {
  async fetch(request, env) {
    if (!allowedOrigin(request)) {
      return json(403, { ok: false, error: "origin" });
    }
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders() });
    }
    if (request.method !== "POST") {
      return json(405, { ok: false, error: "method" });
    }

    let form;
    try {
      form = await request.formData();
    } catch {
      return json(400, { ok: false, error: "form" });
    }

    if ((form.get("company") || "").toString().trim()) {
      return json(200, { ok: true });
    }
    if (form.get("age21") !== "yes" || form.get("permission") !== "yes") {
      return json(400, { ok: false, error: "checks" });
    }

    const photo = form.get("photo");
    if (!photo || typeof photo.arrayBuffer !== "function") {
      return json(400, { ok: false, error: "photo" });
    }
    if (photo.size > MAX_BYTES) {
      return json(400, { ok: false, error: "size" });
    }
    const type = (photo.type || "").toLowerCase();
    const ext = extension(photo.name, type);
    if (!ext) return json(400, { ok: false, error: "type" });
    const contentType = TYPES[type] ? type : "image/" + (ext === "jpg" ? "jpeg" : ext);

    const bytes = new Uint8Array(await photo.arrayBuffer());
    const filename = (headerSafe(photo.name) || "shot") + (/\.[a-z0-9]+$/i.test(photo.name || "") ? "" : "." + ext);
    const kind = headerSafe(form.get("kind")) === "grow" ? "grow" : "photo";
    const raw = buildRawMessage({
      kind,
      credit: headerSafe(form.get("credit")),
      city: headerSafe(form.get("city")),
      caption: headerSafe(form.get("caption")),
      strain: headerSafe(form.get("strain")),
      setting: headerSafe(form.get("setting")),
      medium: headerSafe(form.get("medium")),
      week: headerSafe(form.get("week")),
      details: headerSafe(form.get("details")),
      filename,
      contentType,
      bytes,
    });

    const { EmailMessage } = await import("cloudflare:email");
    await env.EMAIL.send(new EmailMessage(FROM, TO, raw));
    return json(200, { ok: true });
  },
};
