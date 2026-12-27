import { mutation } from "./_generated/server";
import { v } from "convex/values";

const encoder = new TextEncoder();

function base64urlEncode(a: ArrayBuffer): string {
  const bytes = new Uint8Array(a);
  let binary = "";
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

function base64urlDecode(s: string): Uint8Array {
  const base64 = s.replace(/-/g, "+").replace(/_/g, "/");
  const padding = (4 - (base64.length % 4)) % 4;
  const padded = base64 + "=".repeat(padding);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function getCryptoKey(secret: string): Promise<CryptoKey> {
  const keyData = encoder.encode(secret);
  return crypto.subtle.importKey(
    "raw",
    keyData,
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"]
  );
}

export async function signJWT(payload: object, secret: string): Promise<string> {
  const header = { alg: "HS256", typ: "JWT" };
  const headerStr = base64urlEncode(encoder.encode(JSON.stringify(header)));
  const payloadStr = base64urlEncode(encoder.encode(JSON.stringify(payload)));
  const data = encoder.encode(`${headerStr}.${payloadStr}`);
  
  const key = await getCryptoKey(secret);
  const signatureBuffer = await crypto.subtle.sign("HMAC", key, data);
  const signatureStr = base64urlEncode(signatureBuffer);
  
  return `${headerStr}.${payloadStr}.${signatureStr}`;
}

export async function verifyJWT(token: string, secret: string): Promise<any> {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return null;
    const [headerStr, payloadStr, signatureStr] = parts;
    
    const data = encoder.encode(`${headerStr}.${payloadStr}`);
    const signature = base64urlDecode(signatureStr);
    
    const key = await getCryptoKey(secret);
    const isValid = await crypto.subtle.verify("HMAC", key, signature, data);
    if (!isValid) return null;
    
    const payload = JSON.parse(new TextDecoder().decode(base64urlDecode(payloadStr)));
    if (payload.exp && Date.now() / 1000 > payload.exp) {
      return null;
    }
    return payload;
  } catch (err) {
    return null;
  }
}

const JWT_SECRET = process.env.JWT_SECRET || "ocularis-pro-default-secret-key-2026";
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "admin123";

export const login = mutation({
  args: { password: v.string() },
  handler: async (ctx, args) => {
    if (args.password !== ADMIN_PASSWORD) {
      throw new Error("Invalid password");
    }
    const token = await signJWT(
      { sub: "admin", exp: Math.floor(Date.now() / 1000) + 7 * 24 * 60 * 60 },
      JWT_SECRET
    );
    return { token };
  },
});

export async function verifyAdminToken(token: string): Promise<boolean> {
  const payload = await verifyJWT(token, JWT_SECRET);
  if (!payload || payload.sub !== "admin") {
    throw new Error("Unauthorized: Invalid or expired admin token");
  }
  return true;
}
