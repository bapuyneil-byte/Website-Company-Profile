'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const db = require('./db');

const PORT = process.env.PORT || 3000;
const PUBLIC_DIR = path.join(__dirname, '..', 'public');

// ---------------- Session store ----------------
const sessions = new Map(); // token -> { id_user, username, role, nama, created_at }
const SESSION_TTL = 8 * 60 * 60 * 1000; // 8 jam

function createSession(user) {
  const token = crypto.randomBytes(32).toString('hex');
  sessions.set(token, { id_user: user.id_user, username: user.username, role: user.role, nama: user.nama, created_at: Date.now() });
  return token;
}

function getSession(req) {
  const cookies = parseCookies(req.headers.cookie || '');
  const token = cookies.session_token;
  if (!token || !sessions.has(token)) return null;
  const s = sessions.get(token);
  if (Date.now() - s.created_at > SESSION_TTL) {
    sessions.delete(token);
    return null;
  }
  return s;
}

function parseCookies(str) {
  const out = {};
  str.split(';').forEach((part) => {
    const idx = part.indexOf('=');
    if (idx > -1) out[part.slice(0, idx).trim()] = decodeURIComponent(part.slice(idx + 1).trim());
  });
  return out;
}

function addLog(username, aktivitas) {
  const data = db.get();
  data.log_aktivitas.unshift({ id_log: crypto.randomUUID(), username, aktivitas, waktu: new Date().toISOString() });
  if (data.log_aktivitas.length > 500) data.log_aktivitas.length = 500;
  db.save();
}

// ---------------- Helpers ----------------
function sendJSON(res, status, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  });
  res.end(body);
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2'
};

function serveStatic(req, res, pathname) {
  let rel = pathname === '/' ? '/index.html' : pathname;
  const filePath = path.join(PUBLIC_DIR, rel);
  if (!filePath.startsWith(PUBLIC_DIR)) {
    res.writeHead(403); res.end('Forbidden'); return;
  }
  fs.readFile(filePath, (err, buf) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('404 - Halaman tidak ditemukan');
      return;
    }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(filePath).toLowerCase()] || 'application/octet-stream' });
    res.end(buf);
  });
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 1e6) { reject(new Error('Body terlalu besar')); req.destroy(); }
    });
    req.on('end', () => {
      if (!raw) return resolve({});
      try { resolve(JSON.parse(raw)); } catch { reject(new Error('JSON tidak valid')); }
    });
    req.on('error', reject);
  });
}

const MAX_KONSUMEN = 50;
function validateKonsumen(body) {
  const errors = [];
  const nama = String(body.nama || '').trim();
  const nomor_hp = String(body.nomor_hp || '').trim();
  const email = String(body.email || '').trim();
  const kantor = String(body.kantor || '').trim();
  const catatan = String(body.catatan || '').trim();
  if (!nama) errors.push('Nama wajib diisi.');
  if (!nomor_hp) errors.push('Nomor HP wajib diisi.');
  if (!/^[0-9+\-\s()]{6,20}$/.test(nomor_hp)) errors.push('Format nomor HP tidak valid.');
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.push('Format email tidak valid.');
  return { errors, values: { nama, nomor_hp, email, alamat: String(body.alamat || '').trim(), kantor, catatan } };
}

// ---------------- API router ----------------
async function handleAPI(req, res, pathname) {
  const data = db.get();
  const method = req.method;
  const session = getSession(req);

  // ---- Auth ----
  if (pathname === '/api/login' && method === 'POST') {
    const body = await readBody(req);
    const username = String(body.username || '').trim();
    const password = String(body.password || '');
    const user = data.users.find((u) => u.username === username);
    if (!user || !db.verifyPassword(password, user.password_salt, user.password_hash)) {
      return sendJSON(res, 401, { ok: false, message: 'Username atau password salah.' });
    }
    const token = createSession(user);
    addLog(user.username, 'Login berhasil');
    res.setHeader('Set-Cookie', `session_token=${token}; HttpOnly; Path=/; SameSite=Lax; Max-Age=28800`);
    return sendJSON(res, 200, { ok: true, user: { username: user.username, nama: user.nama, role: user.role } });
  }

  if (pathname === '/api/logout' && method === 'POST') {
    if (session) {
      addLog(session.username, 'Logout');
      const cookies = parseCookies(req.headers.cookie || '');
      sessions.delete(cookies.session_token);
    }
    res.setHeader('Set-Cookie', 'session_token=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0');
    return sendJSON(res, 200, { ok: true });
  }

  if (pathname === '/api/me' && method === 'GET') {
    if (!session) return sendJSON(res, 401, { ok: false, message: 'Belum login.' });
    return sendJSON(res, 200, { ok: true, user: { username: session.username, nama: session.nama, role: session.role } });
  }

  // ---- Public: company profile ----
  if (pathname === '/api/company-profile' && method === 'GET') {
    return sendJSON(res, 200, { ok: true, profile: data.company_profile });
  }

  // ---- Internal: data konsumen (butuh login) ----
  if (pathname.startsWith('/api/konsumen')) {
    if (!session) return sendJSON(res, 401, { ok: false, message: 'Akses ditolak. Silakan login terlebih dahulu.' });
    // Admin dan User Internal boleh mengelola data konsumen; marketing tidak
    if (session.role === 'marketing') {
      return sendJSON(res, 403, { ok: false, message: 'Akses ditolak. Role Marketing hanya berhak mengelola konten company profile.' });
    }

    let m = pathname.match(/^\/api\/konsumen\/([\w-]+)$/);
    if (method === 'GET' && pathname === '/api/konsumen') {
      const q = String(new URL(req.url, 'http://x').searchParams.get('q') || '').trim();
      let list = data.konsumen;
      if (q) {
        const lower = q.toLowerCase();
        list = list.filter((k) => k.nama.toLowerCase().includes(lower) || k.nomor_hp.includes(q));
      }
      return sendJSON(res, 200, { ok: true, total: data.konsumen.length, filtered: list.length, data: list });
    }

    if (method === 'POST' && pathname === '/api/konsumen') {
      if (data.konsumen.length >= MAX_KONSUMEN) {
        return sendJSON(res, 400, { ok: false, message: `Data konsumen mencapai batas ruang lingkup KKP (maksimal ${MAX_KONSUMEN} data).` });
      }
      const { errors, values } = validateKonsumen(await readBody(req));
      if (errors.length) return sendJSON(res, 400, { ok: false, message: errors.join(' ') });
      const item = { id_konsumen: crypto.randomUUID(), ...values, created_at: new Date().toISOString(), updated_at: new Date().toISOString() };
      data.counter_konsumen += 1;
      item.no_urut = data.counter_konsumen;
      data.konsumen.push(item);
      db.save();
      addLog(session.username, `Menambah data konsumen: ${values.nama}`);
      return sendJSON(res, 201, { ok: true, data: item });
    }

    if (m) {
      const idx = data.konsumen.findIndex((k) => k.id_konsumen === m[1]);
      if (idx === -1) return sendJSON(res, 404, { ok: false, message: 'Data konsumen tidak ditemukan.' });

      if (method === 'PUT') {
        const { errors, values } = validateKonsumen(await readBody(req));
        if (errors.length) return sendJSON(res, 400, { ok: false, message: errors.join(' ') });
        data.konsumen[idx] = { ...data.konsumen[idx], ...values, updated_at: new Date().toISOString() };
        db.save();
        addLog(session.username, `Memperbarui data konsumen: ${values.nama}`);
        return sendJSON(res, 200, { ok: true, data: data.konsumen[idx] });
      }
      if (method === 'DELETE') {
        const removed = data.konsumen.splice(idx, 1)[0];
        db.save();
        addLog(session.username, `Menghapus data konsumen: ${removed.nama}`);
        return sendJSON(res, 200, { ok: true });
      }
      if (method === 'GET') {
        return sendJSON(res, 200, { ok: true, data: data.konsumen[idx] });
      }
    }
  }

  // ---- Internal: dashboard ringkasan ----
  if (pathname === '/api/dashboard' && method === 'GET') {
    if (!session) return sendJSON(res, 401, { ok: false, message: 'Belum login.' });
    const total = data.konsumen.length;
    const mingguLalu = Date.now() - 7 * 24 * 60 * 60 * 1000;
    const baru7hari = data.konsumen.filter((k) => new Date(k.created_at).getTime() >= mingguLalu).length;
    const diperbarui7hari = data.konsumen.filter((k) => new Date(k.updated_at).getTime() >= mingguLalu && new Date(k.updated_at).getTime() > new Date(k.created_at).getTime()).length;
    return sendJSON(res, 200, {
      ok: true, user: { username: session.username, nama: session.nama, role: session.role },
      statistik: { total, maksimal: MAX_KONSUMEN, baru7hari, diperbarui7hari }
    });
  }

  // ---- Internal: log aktivitas (admin saja) ----
  if (pathname === '/api/log' && method === 'GET') {
    if (!session) return sendJSON(res, 401, { ok: false, message: 'Belum login.' });
    if (session.role !== 'admin') return sendJSON(res, 403, { ok: false, message: 'Hanya Admin yang dapat melihat log aktivitas.' });
    return sendJSON(res, 200, { ok: true, data: data.log_aktivitas.slice(0, 50) });
  }

  return sendJSON(res, 404, { ok: false, message: 'Endpoint tidak ditemukan.' });
}

// ---------------- Server ----------------
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const pathname = decodeURIComponent(url.pathname);

  try {
    if (pathname.startsWith('/api/')) {
      return await handleAPI(req, res, pathname);
    }
    // Pelindungan halaman internal: cukup dilakukan di frontend + API;
    // file html internal tetap dilayani karena halaman itu sendiri memvalidasi sesi via /api/me.
    const htmlPages = ['index', 'beranda', 'profil', 'layanan', 'kegiatan', 'galeri', 'kontak', 'login', 'dashboard', 'data-konsumen'];
    const cleanName = pathname.replace(/^\//, '').replace(/\.html$/, '');
    if (htmlPages.includes(cleanName)) {
      const mapped = cleanName === 'beranda' || cleanName === 'index' ? 'index' : cleanName;
      return serveStatic(req, res, '/' + mapped + '.html');
    }
    return serveStatic(req, res, pathname);
  } catch (err) {
    console.error(err);
    sendJSON(res, 500, { ok: false, message: 'Kesalahan server internal: ' + err.message });
  }
});

db.get(); // pastikan database terinisialisasi saat start
server.listen(PORT, () => {
  console.log(`Sistem Informasi PT. Govasma Solagracya Baba berjalan di http://localhost:${PORT}`);
  console.log('Akun demo: admin/admin123, marketing/marketing123, dataadmin/data123');
});
