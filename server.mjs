import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const port = Number(process.env.PORT || 10000);
const supabaseUrl = (process.env.SUPABASE_URL || '').replace(/\/$/, '');
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
const configured = Boolean(supabaseUrl && serviceKey);
const rate = new Map();
const mime = { '.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.ico':'image/x-icon' };

function send(res, status, data) {
  res.writeHead(status, { 'content-type':'application/json; charset=utf-8', 'cache-control':'no-store', 'x-content-type-options':'nosniff' });
  res.end(JSON.stringify(data));
}
async function body(req) {
  let raw = ''; for await (const chunk of req) { raw += chunk; if (raw.length > 12000) throw new Error('payload_too_large'); }
  return raw ? JSON.parse(raw) : {};
}
async function sb(pathname, options = {}) {
  const response = await fetch(`${supabaseUrl}${pathname}`, { ...options, headers: { apikey: serviceKey, authorization: `Bearer ${serviceKey}`, 'content-type':'application/json', ...(options.headers || {}) } });
  const text = await response.text();
  if (!response.ok) throw new Error(`database_${response.status}`);
  return text ? JSON.parse(text) : null;
}
async function authUser(req) {
  const token = (req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  if (!token) return null;
  const r = await fetch(`${supabaseUrl}/auth/v1/user`, { headers: { apikey: serviceKey, authorization: `Bearer ${token}` } });
  if (!r.ok) return null;
  return r.json();
}
const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
    if (req.method === 'GET' && url.pathname === '/api/health') return send(res, 200, { ok:true, database_configured:configured });
    if (url.pathname.startsWith('/api/')) {
      if (!configured) return send(res, 503, { error:'backend_not_configured', message:'خدمة الحسابات والترتيب لم تُربط بقاعدة البيانات بعد.' });
      if (req.method === 'GET' && url.pathname === '/api/leaderboard') {
        const rows = await sb('/rest/v1/leaderboard_public?select=display_name,avatar_url,best_level,total_score&order=best_level.desc,total_score.desc&limit=50');
        return send(res, 200, { players: rows || [] });
      }
      const user = await authUser(req);
      if (!user?.id) return send(res, 401, { error:'unauthorized' });
      const now = Date.now();
      const previous = rate.get(user.id) || 0;
      if (now - previous < 900) return send(res, 429, { error:'rate_limited' });
      rate.set(user.id, now);
      if (req.method === 'PUT' && url.pathname === '/api/profile') {
        const data = await body(req);
        const displayName = String(data.display_name || '').trim();
        const avatarUrl = data.avatar_url == null ? null : String(data.avatar_url);
        if (displayName.length < 2 || displayName.length > 24 || (avatarUrl && avatarUrl.length > 500)) return send(res, 400, { error:'invalid_profile' });
        await sb('/rest/v1/player_profiles?on_conflict=user_id', { method:'POST', headers:{ Prefer:'resolution=merge-duplicates,return=minimal' }, body:JSON.stringify({ user_id:user.id, display_name:displayName, avatar_url:avatarUrl, updated_at:new Date().toISOString() }) });
        return send(res, 200, { ok:true });
      }
      if (req.method === 'POST' && url.pathname === '/api/scores') {
        if (!user?.id) return send(res, 401, { error:'unauthorized' });
        const data = await body(req);
        const level = Number(data.level), score = Number(data.score);
        if (!Number.isInteger(level) || level < 1 || level > 100 || !Number.isInteger(score) || score < 0 || score > 1000000) return send(res, 400, { error:'invalid_score' });
        const rows = await sb('/rest/v1/rpc/save_player_score', { method:'POST', body:JSON.stringify({ p_user_id:user.id, p_level:level, p_score:score }) });
        return send(res, 200, { ok:true, result:rows || null });
      }
      return send(res, 404, { error:'not_found' });
    }
    const requested = url.pathname === '/' ? '/index.html' : decodeURIComponent(url.pathname);
    const file = path.resolve(root, 'dist', `.${requested}`);
    if (!file.startsWith(path.resolve(root, 'dist') + path.sep) && file !== path.resolve(root, 'dist', 'index.html')) return send(res, 403, { error:'forbidden' });
    let target = file;
    try { await stat(target); } catch { target = path.join(root, 'dist', 'index.html'); }
    const content = await readFile(target);
    res.writeHead(200, { 'content-type':mime[path.extname(target)] || 'application/octet-stream', 'x-content-type-options':'nosniff' });
    res.end(content);
  } catch (error) {
    const status = error?.message === 'payload_too_large' ? 413 : 500;
    send(res, status, { error: status === 413 ? 'payload_too_large' : 'server_error' });
  }
});
server.listen(port, '0.0.0.0', () => console.log(`Kingdom of Gems server listening on ${port}`));
