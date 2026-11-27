/**
 * GET /api/instagram  →  { posts: [{ image, url, caption, date }], fetched_at }
 * The 6 most recent posts from @_misterw_, for the Journal window.
 *
 * Netlify Function. Needs the environment variable IG_TOKEN (Site configuration →
 * Environment variables): a long-lived Instagram User access token
 * (Instagram API with Instagram Login, permission instagram_business_basic).
 * Once instagram-refresh.mjs has renewed the token, the renewed one is read
 * from Netlify Blobs instead.
 *
 * The response is cached on Netlify's CDN for an hour ("durable" shares it across
 * all edge locations), so the function runs about once an hour, not once per visitor.
 */
import { getStore } from '@netlify/blobs';

const GRAPH = 'https://graph.instagram.com';
const FIELDS = 'id,caption,media_type,media_url,thumbnail_url,permalink,timestamp';
const COUNT = 6;
const CACHE_SECONDS = 3600;

export default async () => {
  const token = (await getStore('instagram').get('token')) || Netlify.env.get('IG_TOKEN');
  if (!token) return json({ posts: [], error: 'IG_TOKEN is not set' }, 0);

  let data;
  try {
    const r = await fetch(`${GRAPH}/me/media?fields=${FIELDS}&limit=${COUNT}&access_token=${encodeURIComponent(token)}`);
    data = await r.json();
    if (!r.ok || data.error) {
      // Typical causes: expired/revoked token (code 190) or a missing permission.
      return json({ posts: [], error: (data.error && data.error.message) || `Instagram responded ${r.status}` }, 0);
    }
  } catch (e) {
    return json({ posts: [], error: 'Could not reach Instagram' }, 0);
  }

  const posts = (data.data || []).slice(0, COUNT).map(p => ({
    image: p.media_type === 'VIDEO' ? (p.thumbnail_url || p.media_url) : p.media_url,
    url: p.permalink,
    caption: (p.caption || '').replace(/\s+/g, ' ').trim().slice(0, 220),
    date: p.timestamp
  })).filter(p => p.image && p.url);

  return json({ posts, fetched_at: new Date().toISOString() }, CACHE_SECONDS);
};

export const config = { path: '/api/instagram' };

// cacheSeconds = 0 → errors are never cached, so a fixed token takes effect immediately.
function json(body, cacheSeconds) {
  const headers = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'public, max-age=0, must-revalidate' };
  if (cacheSeconds > 0) headers['netlify-cdn-cache-control'] = `public, durable, s-maxage=${cacheSeconds}, stale-while-revalidate=600`;
  return new Response(JSON.stringify(body), { headers });
}
