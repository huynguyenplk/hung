// Máy chủ API của website Doanh số TDV Sanofrance (Vercel Serverless Function)
// Cơ sở dữ liệu: PostgreSQL (Neon / Vercel Postgres / Supabase...), đọc từ biến môi trường DATABASE_URL
const crypto = require('crypto');
const {Pool} = require('pg');
const {DEF, SEED_ACT, SEED_WT} = require('../lib/seed');

let pool, ready;
function connStr() {
  return process.env.DATABASE_URL || process.env.POSTGRES_URL || process.env.POSTGRES_PRISMA_URL || '';
}
function q(text, params) {
  if (!pool) {
    const cs = connStr();
    if (!cs) throw new Error('Máy chủ chưa kết nối cơ sở dữ liệu (thiếu biến DATABASE_URL trên Vercel).');
    pool = new Pool({connectionString: cs, max: 3,
      ssl: /localhost|127\.0\.0\.1|sslmode=disable/.test(cs) ? false : {rejectUnauthorized: false}});
  }
  return pool.query(text, params).then(r => r.rows);
}

async function init() {
  if (!ready) ready = (async () => {
    await q(`CREATE TABLE IF NOT EXISTS sf_entries(
      id text PRIMARY KEY, date text NOT NULL, tdv text NOT NULL, area text NOT NULL DEFAULT '',
      amt double precision NOT NULL DEFAULT 0, kind text NOT NULL DEFAULT 'ngay', note text NOT NULL DEFAULT '',
      by_user text NOT NULL DEFAULT '', created_at timestamptz NOT NULL DEFAULT now())`);
    await q('CREATE INDEX IF NOT EXISTS sf_entries_k ON sf_entries(tdv, date, kind)');
    await q('CREATE TABLE IF NOT EXISTS sf_kv(k text PRIMARY KEY, v text NOT NULL)');
    await q('CREATE TABLE IF NOT EXISTS sf_avatar(tdv text PRIMARY KEY, data text NOT NULL)');
    await q('CREATE TABLE IF NOT EXISTS sf_pw(u text PRIMARY KEY, h text NOT NULL)');
    const ins = await q(`INSERT INTO sf_kv(k, v) VALUES('cfg', $1) ON CONFLICT (k) DO NOTHING RETURNING k`,
      [JSON.stringify({tdv: DEF, wt: SEED_WT})]);
    if (ins.length) { // lần chạy đầu tiên: nạp số liệu tuần T10–T11
      const rows = [];
      for (const d of Object.keys(SEED_ACT)) for (const t of Object.keys(SEED_ACT[d]))
        rows.push({date: d, tdv: t, area: '', amt: SEED_ACT[d][t], note: 'Tổng tuần theo file KPI'});
      await insertRows(rows, 'tuan', 'admin');
      await bump();
    }
    // bổ sung số liệu tuần 4 tháng 11 cho cơ sở dữ liệu đã tạo trước đó
    const sv = await q(`SELECT v FROM sf_kv WHERE k='seedv'`);
    if (!sv.length || Number(sv[0].v) < 2) {
      const d = '2026-11-28', add = [];
      for (const t of Object.keys(SEED_ACT[d])) {
        const ex = await q(`SELECT 1 FROM sf_entries WHERE tdv=$1 AND date=$2 AND kind='tuan'`, [t, d]);
        if (!ex.length) add.push({date: d, tdv: t, area: '', amt: SEED_ACT[d][t], note: 'Tổng tuần theo file KPI'});
      }
      await insertRows(add, 'tuan', 'admin');
      await q(`INSERT INTO sf_kv(k, v) VALUES('seedv', '2') ON CONFLICT (k) DO UPDATE SET v = EXCLUDED.v`);
      await bump();
    }
  })().catch(e => { ready = null; throw e; });
  return ready;
}

const newId = () => crypto.randomBytes(6).toString('hex');
async function insertRows(rows, kind, by) {
  for (let i = 0; i < rows.length; i += 200) {
    const part = rows.slice(i, i + 200), vals = [], ps = [];
    part.forEach((r, j) => {
      const b = j * 8;
      vals.push(`($${b + 1},$${b + 2},$${b + 3},$${b + 4},$${b + 5},$${b + 6},$${b + 7},$${b + 8})`);
      ps.push(newId(), r.date, r.tdv, r.area || '', Number(r.amt) || 0, r.kind || kind, String(r.note || '').slice(0, 300), by);
    });
    if (part.length) await q(`INSERT INTO sf_entries(id,date,tdv,area,amt,kind,note,by_user) VALUES ${vals.join(',')}`, ps);
  }
}
async function bump() {
  const v = Date.now().toString(36) + crypto.randomBytes(2).toString('hex');
  await q(`INSERT INTO sf_kv(k, v) VALUES('ver', $1) ON CONFLICT (k) DO UPDATE SET v = EXCLUDED.v`, [v]);
  return v;
}
async function getVer() { const r = await q(`SELECT v FROM sf_kv WHERE k='ver'`); return r.length ? r[0].v : ''; }
async function cfg() { const r = await q(`SELECT v FROM sf_kv WHERE k='cfg'`); return JSON.parse(r[0].v); }

// ---- mật khẩu & phiên đăng nhập
const digits = s => String(s || '').replace(/\D/g, '');
function hashPw(p) {
  const salt = crypto.randomBytes(16).toString('hex');
  return salt + ':' + crypto.scryptSync(String(p), salt, 32).toString('hex');
}
function checkPw(p, stored, def) {
  if (!stored) return String(p) === String(def);
  const [salt, h] = stored.split(':');
  const x = crypto.scryptSync(String(p), salt, 32);
  return crypto.timingSafeEqual(x, Buffer.from(h, 'hex'));
}
async function pwOf(u) { const r = await q('SELECT h FROM sf_pw WHERE u=$1', [u]); return r.length ? r[0].h : ''; }
function secret() { return process.env.AUTH_SECRET || crypto.createHash('sha256').update('sanofrance|' + connStr()).digest('hex'); }
const DAYS = 180; // phiên đăng nhập giữ 180 ngày trên thiết bị
const stamp = h => crypto.createHash('sha256').update('pv|' + (h || '')).digest('hex').slice(0, 12);
const uOf = s => s.role === 'admin' ? 'admin' : s.tdv;
// phiên hợp lệ + mật khẩu chưa bị đổi/đặt lại kể từ lúc đăng nhập
async function sessA(token) {
  const s = sess(token);
  if (s.pv !== stamp(await pwOf(uOf(s)))) throw new Error('Mật khẩu đã được đổi, vui lòng đăng nhập lại.');
  return s;
}
const COOKIE = 'sf_tok';
const cookieOf = req => { const m = String(req.headers.cookie || '').match(/(?:^|;\s*)sf_tok=([^;]+)/); return m ? decodeURIComponent(m[1]) : ''; };
function sign(s) {
  const p = Buffer.from(JSON.stringify({...s, exp: Date.now() + DAYS * 864e5})).toString('base64url');
  return p + '.' + crypto.createHmac('sha256', secret()).update(p).digest('base64url');
}
function sess(token) {
  const [p, sig] = String(token || '').split('.');
  const good = p && sig && crypto.createHmac('sha256', secret()).update(p).digest('base64url');
  if (!good || good.length !== sig.length || !crypto.timingSafeEqual(Buffer.from(good), Buffer.from(sig)))
    throw new Error('Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại.');
  const s = JSON.parse(Buffer.from(p, 'base64url').toString());
  if (s.exp < Date.now()) throw new Error('Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại.');
  return s;
}
const canEdit = (s, tdv) => { if (s.role !== 'admin' && s.tdv !== tdv) throw new Error('Bạn chỉ được nhập doanh số của chính mình.'); };
const admin = s => { if (s.role !== 'admin') throw new Error('Chỉ tài khoản quản trị được làm thao tác này.'); };

// chống dò mật khẩu: tối đa 10 lần sai / 10 phút cho mỗi tài khoản trên mỗi địa chỉ IP
const fails = new Map();
function guard(ip) {
  const f = fails.get(ip);
  if (f && f.n >= 10 && Date.now() - f.t < 600e3) throw new Error('Sai mật khẩu quá nhiều lần. Vui lòng thử lại sau 10 phút.');
}
function fail(ip) { const f = fails.get(ip); const n = f && Date.now() - f.t < 600e3 ? f.n + 1 : 1; fails.set(ip, {n, t: Date.now()}); }

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const FNS = {
  async login(role, user, pass, ctx) {
    const key = ctx.ip + '|' + role + '|' + digits(user);
    guard(key);
    let s;
    if (role === 'admin') {
      if (!checkPw(pass, await pwOf('admin'), '123')) { fail(key); throw new Error('Sai mật khẩu quản trị.'); }
      s = {role: 'admin', tdv: ''};
    } else {
      const ph = digits(user);
      const t = (await cfg()).tdv.find(x => ph && digits(x.phone) === ph);
      if (!t) { fail(key); throw new Error('Số điện thoại này chưa được quản trị đăng ký.'); }
      if (!checkPw(pass, await pwOf(t.id), ph)) { fail(key); throw new Error('Sai mật khẩu.'); }
      s = {role: 'tdv', tdv: t.id};
    }
    fails.delete(key);
    s.pv = stamp(await pwOf(uOf(s)));
    const token = sign(s);
    ctx.setCookie(token);
    return {role: s.role, tdv: s.tdv, token};
  },
  async resume(ctx) {
    const tok = ctx.cookie;
    if (!tok) return null;
    try { const s = await sessA(tok); return {role: s.role, tdv: s.tdv, token: tok}; }
    catch (_) { ctx.setCookie(''); return null; }
  },
  async logout(ctx) { ctx.setCookie(''); return true;
  },
  async ver(token) { (await sessA(token)); return getVer(); },
  async getAll(token) {
    const s = (await sessA(token));
    const c = await cfg();
    const [rows, av, ver] = await Promise.all([
      q('SELECT id,date,tdv,area,amt,kind,note,by_user FROM sf_entries ORDER BY date, created_at'),
      q('SELECT tdv,data FROM sf_avatar'), getVer()]);
    const am = Object.fromEntries(av.map(r => [r.tdv, r.data]));
    c.tdv.forEach(t => { t.avatar = am[t.id] || ''; if (s.role !== 'admin' && t.id !== s.tdv) t.phone = ''; });
    return JSON.stringify({tdv: c.tdv, wt: c.wt || {}, ver,
      entries: rows.map(r => ({id: r.id, date: r.date, tdv: r.tdv, area: r.area, amt: Number(r.amt), kind: r.kind, note: r.note, by: r.by_user}))});
  },
  async saveBatch(token, b) {
    const s = (await sessA(token)); canEdit(s, b && b.tdv);
    if (!DATE.test(b.date) || !['ngay', 'thang'].includes(b.kind)) throw new Error('Dữ liệu không hợp lệ.');
    const rows = (b.rows || []).filter(r => Number.isFinite(Number(r.amt)) && Number(r.amt) !== 0).map(r => ({...r, date: b.date, tdv: b.tdv}));
    await q('DELETE FROM sf_entries WHERE tdv=$1 AND date=$2 AND kind=$3', [b.tdv, b.date, b.kind]);
    await insertRows(rows, b.kind, s.role === 'admin' ? 'admin' : s.tdv);
    await bump(); return true;
  },
  async saveDay(token, date, rows) {
    const s = (await sessA(token));
    if (!DATE.test(date) || !Array.isArray(rows)) throw new Error('Dữ liệu không hợp lệ.');
    rows.forEach(r => canEdit(s, r && r.tdv));
    const by = s.role === 'admin' ? 'admin' : s.tdv;
    for (const r of rows) {
      await q("DELETE FROM sf_entries WHERE tdv=$1 AND date=$2 AND kind='ngay'", [r.tdv, date]);
      if (Number.isFinite(Number(r.amt)) && Number(r.amt) !== 0) await insertRows([{date, tdv: r.tdv, area: '', amt: r.amt, note: r.note}], 'ngay', by);
    }
    await bump(); return true;
  },
  async saveHt(token, date, rows) {
    const s = await sessA(token);
    if (!DATE.test(date) || !Array.isArray(rows)) throw new Error('Dữ liệu không hợp lệ.');
    rows.forEach(r => canEdit(s, r && r.tdv));
    const by = s.role === 'admin' ? 'admin' : s.tdv;
    for (const r of rows) {
      await q("DELETE FROM sf_entries WHERE tdv=$1 AND date=$2 AND kind='ht'", [r.tdv, date]);
      if (r.amt !== null && r.amt !== undefined && r.amt !== '' && Number.isFinite(Number(r.amt))) await insertRows([{date, tdv: r.tdv, area: '', amt: r.amt, note: ''}], 'ht', by);
    }
    await bump(); return true;
  },
  async saveWeek(token, from, to, date, rows) {
    const s = (await sessA(token));
    if (![from, to, date].every(d => DATE.test(d)) || !(from <= date && date <= to) || !Array.isArray(rows)) throw new Error('Dữ liệu không hợp lệ.');
    rows.forEach(r => canEdit(s, r && r.tdv));
    const by = s.role === 'admin' ? 'admin' : s.tdv;
    for (const r of rows) {
      await q("DELETE FROM sf_entries WHERE tdv=$1 AND date>=$2 AND date<=$3 AND kind='tuan'", [r.tdv, from, to]);
      if (Number.isFinite(Number(r.amt)) && Number(r.amt) !== 0) await insertRows([{date, tdv: r.tdv, area: '', amt: r.amt, note: r.note}], 'tuan', by);
    }
    await bump(); return true;
  },
  async deleteEntry(token, id) {
    const s = (await sessA(token));
    const r = await q('SELECT tdv FROM sf_entries WHERE id=$1', [id]);
    if (!r.length) return false;
    canEdit(s, r[0].tdv);
    await q('DELETE FROM sf_entries WHERE id=$1', [id]); await bump(); return true;
  },
  async importRows(token, rows) {
    admin((await sessA(token)));
    const ok = (rows || []).filter(r => DATE.test(r.date) && r.tdv);
    await insertRows(ok, 'ngay', 'admin'); await bump(); return ok.length;
  },
  async saveConfig(token, json) {
    admin((await sessA(token)));
    const c = JSON.parse(json);
    if (!Array.isArray(c.tdv)) throw new Error('Cấu hình không hợp lệ.');
    c.tdv.forEach(t => delete t.avatar);
    await q(`UPDATE sf_kv SET v=$1 WHERE k='cfg'`, [JSON.stringify({tdv: c.tdv, wt: c.wt || {}})]);
    await bump(); return true;
  },
  async saveAvatar(token, id, data) {
    const s = (await sessA(token)); canEdit(s, id);
    if (data && (data.length > 60000 || !/^data:image\/(jpeg|png|webp);base64,/.test(data))) throw new Error('Ảnh không hợp lệ hoặc quá lớn.');
    if (data) await q(`INSERT INTO sf_avatar(tdv,data) VALUES($1,$2) ON CONFLICT (tdv) DO UPDATE SET data=EXCLUDED.data`, [id, data]);
    else await q('DELETE FROM sf_avatar WHERE tdv=$1', [id]);
    await bump(); return true;
  },
  async changePass(token, oldP, newP, ctx) {
    const s = (await sessA(token));
    if (!newP || String(newP).length < 3) throw new Error('Mật khẩu mới cần ít nhất 3 ký tự.');
    const u = s.role === 'admin' ? 'admin' : s.tdv;
    const def = s.role === 'admin' ? '123' : digits((await cfg()).tdv.find(t => t.id === s.tdv).phone);
    if (!checkPw(oldP, await pwOf(u), def)) throw new Error('Mật khẩu hiện tại không đúng.');
    const h = hashPw(newP);
    await q(`INSERT INTO sf_pw(u,h) VALUES($1,$2) ON CONFLICT (u) DO UPDATE SET h=EXCLUDED.h`, [u, h]);
    // phiên mới cho chính thiết bị này; thiết bị khác phải đăng nhập lại
    const ns = {role: s.role, tdv: s.tdv, pv: stamp(h)}, nt = sign(ns);
    ctx.setCookie(nt);
    return {role: s.role, tdv: s.tdv, token: nt};
  },
  async resetPass(token, id) {
    admin((await sessA(token)));
    await q('DELETE FROM sf_pw WHERE u=$1', [id]); return true;
  }
};

async function readBody(req) {
  if (req.body !== undefined && req.body !== null && req.body !== '') {
    if (typeof req.body === 'string') return JSON.parse(req.body);
    if (Buffer.isBuffer(req.body)) return JSON.parse(req.body.toString('utf8'));
    return req.body;
  }
  const chunks = []; for await (const c of req) chunks.push(c);
  return JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
}

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  const send = (code, o) => { res.statusCode = code; res.end(JSON.stringify(o)); };
  if (req.method !== 'POST') return send(405, {ok: false, error: 'Chỉ nhận POST'});
  try {
    const body = await readBody(req);
    const f = Object.prototype.hasOwnProperty.call(FNS, body.fn) && FNS[body.fn];
    if (!f) throw new Error('Lệnh không hợp lệ.');
    await init();
    const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0] || 'x';
    const n = f.length - (f === FNS.login || f === FNS.resume || f === FNS.logout || f === FNS.changePass ? 1 : 0);
    const a = (Array.isArray(body.args) ? body.args : []).slice(0, n);
    while (a.length < n) a.push(undefined);
    const secure = String(req.headers['x-forwarded-proto'] || '').includes('https');
    const setCookie = v => res.setHeader('Set-Cookie', `${COOKIE}=${encodeURIComponent(v)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${v ? DAYS * 86400 : 0}${secure ? '; Secure' : ''}`);
    const data = await f(...a, {ip, cookie: cookieOf(req), setCookie});
    send(200, {ok: true, data});
  } catch (e) {
    send(200, {ok: false, error: e.message || String(e)});
  }
};
