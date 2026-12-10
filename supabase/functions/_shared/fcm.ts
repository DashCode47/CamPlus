// @ts-nocheck
// Firebase Cloud Messaging (HTTP v1) with the service account in the
// FCM_SERVICE_ACCOUNT secret. Shared by send-push and reengage.

export function getServiceAccount() {
  const raw = Deno.env.get('FCM_SERVICE_ACCOUNT');
  if (!raw) throw new Error('FCM_SERVICE_ACCOUNT secret is not set');
  try {
    return JSON.parse(raw);
  } catch (e) {
    throw new Error(`FCM_SERVICE_ACCOUNT is not valid JSON: ${e.message}. Raw length: ${raw.length}`);
  }
}

export async function getFCMAccessToken(account: any): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  const header = { alg: 'RS256', typ: 'JWT' };
  const payload = {
    iss: account.client_email,
    sub: account.client_email,
    aud: 'https://oauth2.googleapis.com/token',
    iat: now,
    exp: now + 3600,
    scope: 'https://www.googleapis.com/auth/firebase.messaging',
  };

  const encode = (obj: object) =>
    btoa(JSON.stringify(obj)).replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');

  const signingInput = `${encode(header)}.${encode(payload)}`;

  // The private key in the JSON has literal \n — restore them as actual newlines
  const privateKeyPem = account.private_key.replace(/\\n/g, '\n');
  const pemBody = privateKeyPem
    .replace('-----BEGIN PRIVATE KEY-----', '')
    .replace('-----END PRIVATE KEY-----', '')
    .replace(/\s/g, '');

  const keyData = Uint8Array.from(atob(pemBody), (c) => c.charCodeAt(0));
  const privateKey = await crypto.subtle.importKey(
    'pkcs8',
    keyData,
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['sign'],
  );

  const signature = await crypto.subtle.sign(
    'RSASSA-PKCS1-v1_5',
    privateKey,
    new TextEncoder().encode(signingInput),
  );

  const jwt = `${signingInput}.${btoa(String.fromCharCode(...new Uint8Array(signature)))
    .replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_')}`;

  const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: `grant_type=urn%3Aietf%3Aparams%3Aoauth%3Agrant-type%3Ajwt-bearer&assertion=${jwt}`,
  });
  const tokenData = await tokenRes.json();
  if (!tokenData.access_token) {
    throw new Error(`Failed to get FCM access token: ${JSON.stringify(tokenData)}`);
  }
  return tokenData.access_token;
}

export interface FcmMessage {
  title: string;
  body: string;
  /** String values only (FCM rule). `link` opens a CamPlus link, `route` a tab. */
  data?: Record<string, string>;
}

/** Sends one notification to every token. Returns how many FCM accepted. */
export async function sendToTokens(tokens: string[], msg: FcmMessage) {
  if (tokens.length === 0) return { sent: 0, ok: 0 };
  const account = getServiceAccount();
  const accessToken = await getFCMAccessToken(account);
  const fcmUrl = `https://fcm.googleapis.com/v1/projects/${account.project_id}/messages:send`;
  const results = await Promise.allSettled(
    tokens.map(token =>
      fetch(fcmUrl, {
        method: 'POST',
        headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: {
            token,
            notification: { title: msg.title, body: msg.body },
            data: msg.data,
            android: { priority: 'HIGH' },
            apns: { payload: { aps: { sound: 'default' } } },
          },
        }),
      }).then(res => res.ok),
    ),
  );
  const ok = results.filter(r => r.status === 'fulfilled' && r.value).length;
  return { sent: tokens.length, ok };
}
