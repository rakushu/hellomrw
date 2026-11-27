/**
 * Scheduled Netlify Function: keeps the Instagram token alive.
 * Runs daily; renews the long-lived token once a week and saves it in Netlify Blobs
 * (store "instagram", key "token"), where instagram.mjs picks it up.
 *
 * Instagram only renews tokens that are at least 24 hours old and not yet expired;
 * each renewal is valid for 60 days, so a weekly renewal leaves plenty of margin.
 * Scheduled functions run on published (production) deploys only.
 */
import { getStore } from '@netlify/blobs';

const DAY = 24 * 60 * 60 * 1000;
const REFRESH_EVERY = 7 * DAY;

export default async () => {
  const store = getStore('instagram');
  const token = (await store.get('token')) || Netlify.env.get('IG_TOKEN');
  if (!token) { console.log('IG_TOKEN is not set; nothing to refresh'); return; }

  const last = Number((await store.get('refreshed_at')) || 0);
  if (Date.now() - last < REFRESH_EVERY) return;

  const r = await fetch(`https://graph.instagram.com/refresh_access_token?grant_type=ig_refresh_token&access_token=${encodeURIComponent(token)}`);
  const j = await r.json().catch(() => ({}));
  if (r.ok && j.access_token) {
    await store.set('token', j.access_token);
    await store.set('refreshed_at', String(Date.now()));
    console.log('Instagram token renewed; valid for', Math.round((j.expires_in || 0) / 86400), 'days');
  } else {
    console.log('Instagram token not renewed (will retry tomorrow):', (j.error && j.error.message) || r.status);
  }
};

export const config = { schedule: '@daily' };
