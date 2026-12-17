import crypto from 'node:crypto';
import { cookies } from 'next/headers';

export const SESSION_COOKIE_NAME = 'phutho_session';
const SESSION_TTL_SECONDS = 60 * 60 * 12; // 12 giờ

const SALT = 'phutho-smart-2026-salt';
const FALLBACK_USER_HASH =
  '9c236821971cc9db2eb0bbd4c2b9650463de6d030361453b961be5f9a2fbe5ea';
const FALLBACK_PASS_HASH =
  '6652ee9e92ec96cdab7357c771f10f5bb3b6ce96ea09ed29841bb492b534ea18';

function getSigningSecret(): string {
  return (
    process.env.AUTH_SECRET ||
    crypto
      .createHash('sha256')
      .update(`${SALT}:${FALLBACK_USER_HASH}:${FALLBACK_PASS_HASH}`)
      .digest('hex')
  );
}

function sha256Hex(input: string): string {
  return crypto.createHash('sha256').update(input).digest('hex');
}

function timingSafeEqualHex(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function verifyAdminCredentials(username: string, password: string): boolean {
  const envUser = process.env.ADMIN_USERNAME;
  const envPass = process.env.ADMIN_PASSWORD;

  const expectedUserHash = envUser
    ? sha256Hex(`${SALT}:${envUser}`)
    : FALLBACK_USER_HASH;
  const expectedPassHash = envPass
    ? sha256Hex(`${SALT}:${envPass}`)
    : FALLBACK_PASS_HASH;

  const actualUserHash = sha256Hex(`${SALT}:${username.trim()}`);
  const actualPassHash = sha256Hex(`${SALT}:${password}`);

  const userOk = timingSafeEqualHex(actualUserHash, expectedUserHash);
  const passOk = timingSafeEqualHex(actualPassHash, expectedPassHash);
  return userOk && passOk;
}

export function createSessionToken(): string {
  const exp = Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS;
  const nonce = crypto.randomBytes(16).toString('hex');
  const payload = `${exp}.${nonce}`;
  const sig = crypto
    .createHmac('sha256', getSigningSecret())
    .update(payload)
    .digest('hex');
  return `${payload}.${sig}`;
}

export function verifySessionToken(token: string | undefined): boolean {
  if (!token) return false;
  const parts = token.split('.');
  if (parts.length !== 3) return false;
  const [expStr, nonce, sig] = parts;
  const exp = Number(expStr);
  if (!Number.isFinite(exp) || exp < Math.floor(Date.now() / 1000)) {
    return false;
  }
  const payload = `${expStr}.${nonce}`;
  const expectedSig = crypto
    .createHmac('sha256', getSigningSecret())
    .update(payload)
    .digest('hex');
  return timingSafeEqualHex(sig, expectedSig);
}

export async function isServerAuthenticated(): Promise<boolean> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    return verifySessionToken(token);
  } catch {
    return false;
  }
}
