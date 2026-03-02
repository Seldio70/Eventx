const encoder = new TextEncoder();
const decoder = new TextDecoder();
const TOKEN_VERSION = "fg1";

const bytesToBase64Url = (bytes: Uint8Array) =>
  btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");

const base64UrlToBytes = (value: string) => {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded = normalized + "=".repeat((4 - (normalized.length % 4)) % 4);
  const binary = atob(padded);
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
};

const importHmacKey = async (secret: string) =>
  crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"],
  );

const sign = async (input: string, secret: string) => {
  const key = await importHmacKey(secret);
  const signature = await crypto.subtle.sign("HMAC", key, encoder.encode(input));
  return bytesToBase64Url(new Uint8Array(signature));
};

export const createQrToken = async (ticketId: string, eventId: string, secret: string) => {
  const payload = bytesToBase64Url(
    encoder.encode(
      JSON.stringify({
        t: ticketId,
        e: eventId,
      }),
    ),
  );

  const unsigned = `${TOKEN_VERSION}.${payload}`;
  const signature = await sign(unsigned, secret);
  return `${unsigned}.${signature}`;
};

export const verifyQrToken = async (token: string, secret: string) => {
  if (!token || typeof token !== "string") {
    return null;
  }

  const [version, payload, providedSignature] = token.split(".");
  if (version !== TOKEN_VERSION || !payload || !providedSignature) {
    return null;
  }

  const unsigned = `${version}.${payload}`;
  const expectedSignature = await sign(unsigned, secret);
  if (expectedSignature !== providedSignature) {
    return null;
  }

  try {
    const decoded = JSON.parse(decoder.decode(base64UrlToBytes(payload)));
    const ticketId = String(decoded?.t || "");
    const eventId = String(decoded?.e || "");

    if (!ticketId || !eventId) {
      return null;
    }

    return { ticketId, eventId };
  } catch {
    return null;
  }
};
