import http from 'node:http';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import url from 'node:url';

const SCOPES = ['https://www.googleapis.com/auth/business.manage'];
const AUTH_URL = 'https://accounts.google.com/o/oauth2/v2/auth';
const TOKEN_URL = 'https://oauth2.googleapis.com/token';
const API_BASE = 'https://mybusiness.googleapis.com/v4';

const clientId = process.env.GBP_OAUTH_CLIENT_ID || '';
const clientSecret = process.env.GBP_OAUTH_CLIENT_SECRET || '';
const preferredAccountName = String(process.env.GBP_ACCOUNT_NAME || '').trim();
const preferredLocationName = String(process.env.GBP_LOCATION_NAME || '').trim();
const locationMatch = String(process.env.GBP_LOCATION_MATCH || '').trim();

if (!clientId || !clientSecret) {
  process.stderr.write('Missing GBP_OAUTH_CLIENT_ID or GBP_OAUTH_CLIENT_SECRET.\n');
  process.exit(1);
}

const tokenPath = path.join(process.cwd(), 'tools', 'gbp_token.local.json');
const outputPath = path.join(process.cwd(), 'reviews.json');

function base64Url(buf) {
  return buf.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function nowMs() {
  return Date.now();
}

function parseTimeToEpochSeconds(value) {
  const ms = Date.parse(String(value || ''));
  if (!Number.isFinite(ms)) return 0;
  return Math.floor(ms / 1000);
}

function formatDateBRFromEpochSeconds(seconds) {
  if (!seconds) return '';
  try {
    return new Date(seconds * 1000).toLocaleDateString('pt-BR');
  } catch {
    return '';
  }
}

function starRatingToNumber(starRating) {
  const v = String(starRating || '').toUpperCase();
  if (v === 'ONE') return 1;
  if (v === 'TWO') return 2;
  if (v === 'THREE') return 3;
  if (v === 'FOUR') return 4;
  if (v === 'FIVE') return 5;
  return 0;
}

async function readJsonFile(filePath) {
  try {
    const raw = await fs.readFile(filePath, 'utf8');
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

async function writeJsonFile(filePath, data) {
  const json = JSON.stringify(data, null, 2) + '\n';
  await fs.writeFile(filePath, json, 'utf8');
}

async function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function fetchWithRetry(input, init, maxRetries = 5) {
  let attempt = 0;
  let lastErr = null;
  while (attempt <= maxRetries) {
    try {
      const res = await fetch(input, init);
      if (res.status === 429 || res.status >= 500) {
        const retryAfter = Number(res.headers.get('retry-after') || 0);
        const backoff = retryAfter > 0 ? retryAfter * 1000 : Math.min(1000 * 2 ** attempt, 8000);
        await delay(backoff + Math.floor(Math.random() * 250));
        attempt++;
        continue;
      }
      return res;
    } catch (e) {
      lastErr = e;
      await delay(Math.min(1000 * 2 ** attempt, 8000) + Math.floor(Math.random() * 250));
      attempt++;
    }
  }
  throw lastErr || new Error('fetch failed');
}

async function exchangeCodeForTokens(code, codeVerifier, redirectUri) {
  const body = new url.URLSearchParams({
    code,
    client_id: clientId,
    client_secret: clientSecret,
    redirect_uri: redirectUri,
    grant_type: 'authorization_code',
    code_verifier: codeVerifier
  });
  const res = await fetchWithRetry(TOKEN_URL, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body
  });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`token exchange failed: ${res.status} ${text}`);
  }
  return res.json();
}

async function refreshAccessToken(refreshToken) {
  const body = new url.URLSearchParams({
    client_id: clientId,
    client_secret: clientSecret,
    refresh_token: refreshToken,
    grant_type: 'refresh_token'
  });
  const res = await fetchWithRetry(TOKEN_URL, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body
  });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`refresh token failed: ${res.status} ${text}`);
  }
  return res.json();
}

async function ensureTokens() {
  const cached = await readJsonFile(tokenPath);
  const hasRefresh = cached && cached.refresh_token;
  const notExpired = cached && cached.access_token && cached.expires_at && Number(cached.expires_at) > nowMs() + 30_000;
  if (notExpired) return cached;

  if (hasRefresh) {
    const refreshed = await refreshAccessToken(String(cached.refresh_token));
    const merged = {
      refresh_token: String(cached.refresh_token),
      access_token: String(refreshed.access_token || ''),
      expires_at: nowMs() + Number(refreshed.expires_in || 0) * 1000
    };
    await writeJsonFile(tokenPath, merged);
    return merged;
  }

  const codeVerifier = base64Url(crypto.randomBytes(32));
  const challenge = base64Url(crypto.createHash('sha256').update(codeVerifier).digest());
  const state = base64Url(crypto.randomBytes(16));

  const server = http.createServer();
  const codePromise = new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('oauth timeout')), 5 * 60 * 1000);
    server.on('request', (req, res) => {
      try {
        const reqUrl = new URL(req.url || '/', 'http://127.0.0.1');
        if (reqUrl.pathname !== '/oauth2callback') {
          res.writeHead(404).end('Not found');
          return;
        }
        const code = reqUrl.searchParams.get('code') || '';
        const gotState = reqUrl.searchParams.get('state') || '';
        if (!code || gotState !== state) {
          res.writeHead(400).end('Invalid callback');
          return;
        }
        res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
        res.end('<p>Autorização concluída. Você pode fechar esta aba e voltar para o terminal.</p>');
        clearTimeout(timer);
        resolve(code);
      } catch (e) {
        clearTimeout(timer);
        reject(e);
      }
    });
  });

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  const port = typeof address === 'object' && address ? address.port : 0;
  const redirectUri = `http://127.0.0.1:${port}/oauth2callback`;

  const authParams = new url.URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: 'code',
    scope: SCOPES.join(' '),
    access_type: 'offline',
    prompt: 'consent',
    code_challenge: challenge,
    code_challenge_method: 'S256',
    state
  });

  process.stdout.write(`Open this URL in your browser:\n${AUTH_URL}?${authParams.toString()}\n\n`);
  const code = await codePromise.finally(() => server.close());
  const tokens = await exchangeCodeForTokens(code, codeVerifier, redirectUri);

  const out = {
    refresh_token: String(tokens.refresh_token || ''),
    access_token: String(tokens.access_token || ''),
    expires_at: nowMs() + Number(tokens.expires_in || 0) * 1000
  };
  if (!out.refresh_token) {
    throw new Error('no refresh_token returned (try again; ensure prompt=consent and access_type=offline)');
  }
  await writeJsonFile(tokenPath, out);
  return out;
}

async function apiGet(pathname, accessToken, query = {}) {
  const qs = new url.URLSearchParams(query);
  const full = `${API_BASE}${pathname}${qs.toString() ? `?${qs.toString()}` : ''}`;
  const res = await fetchWithRetry(full, {
    headers: {
      authorization: `Bearer ${accessToken}`,
      accept: 'application/json'
    }
  });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`API request failed: ${res.status} ${pathname} ${text}`);
  }
  return res.json();
}

async function listAllAccounts(accessToken) {
  const out = [];
  let pageToken = '';
  do {
    const data = await apiGet('/accounts', accessToken, { pageSize: 20, pageToken: pageToken || undefined });
    const accounts = Array.isArray(data.accounts) ? data.accounts : [];
    for (const a of accounts) out.push(a);
    pageToken = data.nextPageToken || '';
  } while (pageToken);
  return out;
}

async function listAllLocations(accountName, accessToken) {
  const out = [];
  let pageToken = '';
  do {
    const data = await apiGet(`/${accountName}/locations`, accessToken, { pageSize: 100, pageToken: pageToken || undefined });
    const locations = Array.isArray(data.locations) ? data.locations : [];
    for (const l of locations) out.push(l);
    pageToken = data.nextPageToken || '';
  } while (pageToken);
  return out;
}

async function listAllReviews(locationName, accessToken) {
  const out = [];
  let averageRating = 0;
  let totalReviewCount = 0;
  let pageToken = '';
  do {
    const data = await apiGet(`/${locationName}/reviews`, accessToken, {
      pageSize: 50,
      pageToken: pageToken || undefined,
      orderBy: 'updateTime desc'
    });
    if (!averageRating && Number.isFinite(Number(data.averageRating))) {
      averageRating = Number(data.averageRating);
    }
    if (!totalReviewCount && Number.isFinite(Number(data.totalReviewCount))) {
      totalReviewCount = Number(data.totalReviewCount);
    }
    const reviews = Array.isArray(data.reviews) ? data.reviews : [];
    for (const r of reviews) out.push(r);
    pageToken = data.nextPageToken || '';
  } while (pageToken);
  return { reviews: out, averageRating, totalReviewCount };
}

function normalizeGbpReview(r) {
  const reviewer = r && r.reviewer ? r.reviewer : {};
  const authorName = String(reviewer.displayName || '').trim();
  const profilePhotoUrl = String(reviewer.profilePhotoUrl || '').trim();
  const rating = starRatingToNumber(r.starRating);
  const text = String(r.comment || '').trim();
  const time = parseTimeToEpochSeconds(r.createTime || r.updateTime || '');
  const relative = formatDateBRFromEpochSeconds(time);
  const reviewId = String(r.reviewId || (r.name ? String(r.name).split('/').pop() : '')).trim();

  return {
    reviewId,
    author_name: authorName,
    profile_photo_url: profilePhotoUrl,
    rating,
    text,
    relative_time_description: relative,
    time
  };
}

function mergeReviews(existing, fresh) {
  const byId = new Map();
  const merged = [];

  for (const item of existing) {
    const id = String(item.reviewId || '').trim();
    if (!id) continue;
    byId.set(id, item);
  }

  for (const item of fresh) {
    const id = String(item.reviewId || '').trim();
    if (!id) continue;
    const prev = byId.get(id);
    const next = { ...(prev || {}), ...item };
    byId.set(id, next);
  }

  for (const v of byId.values()) merged.push(v);
  merged.sort((a, b) => Number(b.time || 0) - Number(a.time || 0));
  return merged;
}

const tokens = await ensureTokens();
const accessToken = String(tokens.access_token || '');
if (!accessToken) {
  process.stderr.write('No access token available.\n');
  process.exit(1);
}

const accounts = await listAllAccounts(accessToken);
if (!accounts.length) {
  process.stderr.write('No GBP accounts found for this user.\n');
  process.exit(1);
}

const selectedAccount =
  (preferredAccountName ? accounts.find((a) => a && a.name === preferredAccountName) : null) ||
  accounts[0];
const accountName = String(selectedAccount.name || '').trim();
if (!accountName) {
  process.stderr.write('Could not determine account name.\n');
  process.exit(1);
}

const locations = await listAllLocations(accountName, accessToken);
if (!locations.length) {
  process.stderr.write('No locations found for this account.\n');
  process.exit(1);
}

const selectedLocation =
  (preferredLocationName ? locations.find((l) => l && l.name === preferredLocationName) : null) ||
  (locationMatch
    ? locations.find((l) => String(l.locationName || '').toLowerCase().includes(locationMatch.toLowerCase()))
    : null) ||
  locations[0];

const locationName = String(selectedLocation.name || '').trim();
const placeName = String(selectedLocation.locationName || selectedLocation.title || 'Táxi do Léo').trim();

if (!locationName) {
  process.stderr.write('Could not determine location resource name.\n');
  process.exit(1);
}

const reviewsPayload = await listAllReviews(locationName, accessToken);
const normalizedFresh = reviewsPayload.reviews.map(normalizeGbpReview).filter((r) => r.reviewId && r.author_name);

const existingJson = (await readJsonFile(outputPath)) || {};
const existingReviews = Array.isArray(existingJson.reviews) ? existingJson.reviews : [];
const merged = mergeReviews(existingReviews, normalizedFresh);

const averageRating = Number.isFinite(Number(reviewsPayload.averageRating)) && Number(reviewsPayload.averageRating) > 0
  ? Number(reviewsPayload.averageRating)
  : Number(existingJson.rating || 0);
const totalReviewCount = Number.isFinite(Number(reviewsPayload.totalReviewCount)) && Number(reviewsPayload.totalReviewCount) > 0
  ? Number(reviewsPayload.totalReviewCount)
  : Number(existingJson.totalReviews || 0);

const output = {
  placeName,
  placeUrl: String(existingJson.placeUrl || '').trim(),
  rating: Number.isFinite(averageRating) ? averageRating : 0,
  totalReviews: Number.isFinite(totalReviewCount) ? totalReviewCount : 0,
  reviews: merged,
  syncedAt: new Date().toISOString()
};

await writeJsonFile(outputPath, output);
process.stdout.write(`Wrote ${merged.length} reviews to ${outputPath}\n`);
