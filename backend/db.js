'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const DATA_DIR = path.join(__dirname, '..', 'data');
const DB_FILE = path.join(DATA_DIR, 'database.json');

function hashPassword(password, salt) {
  salt = salt || crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return { salt, hash };
}

function verifyPassword(password, salt, hash) {
  const candidate = crypto.scryptSync(password, salt, 64).toString('hex');
  try {
    return crypto.timingSafeEqual(Buffer.from(candidate, 'hex'), Buffer.from(hash, 'hex'));
  } catch {
    return false;
  }
}

const seedUsers = [
  { username: 'admin',     nama: 'Administrator',     role: 'admin',      password: 'admin123' },
  { username: 'marketing', nama: 'Marketing Officer', role: 'marketing',  password: 'marketing123' },
  { username: 'dataadmin', nama: 'Data Administrator',role: 'user_internal', password: 'data123' }
];

function defaultData() {
  const users = seedUsers.map((u) => {
    const { salt, hash } = hashPassword(u.password);
    return { id_user: crypto.randomUUID(), username: u.username, nama: u.nama, email: `${u.username}@govasma.co.id`, password_salt: salt, password_hash: hash, role: u.role, created_at: new Date().toISOString() };
  });
  return { users, konsumen: [], company_profile: defaultProfile(), log_aktivitas: [], counter_konsumen: 0 };
}

function defaultProfile() {
  return {
    nama_perusahaan: 'PT. Govasma Solagracya Baba',
    deskripsi: 'PT. Govasma Solagracya Baba merupakan perusahaan yang berkomitmen menjadi mitra usaha yang dapat dipercaya dan terus berkembang, dengan peran aktif meningkatkan perekonomian bangsa dan penyerapan tenaga kerja.',
    alamat: 'Kavling Citra Pelamunan Indah, Jl. Yudistira 17C, No. 4',
    visi: 'Menjadikan PT. Govasma Solagracya Baba yang dapat dipercaya dan terus berkembang.',
    misi: ['Berperan aktif meningkatkan perekonomian bangsa.', 'Berperan aktif meningkatkan penyerapan tenaga kerja.'],
    layanan: [
      { judul: 'Solusi Sumber Daya Usaha', deskripsi: 'Dukungan penyediaan sumber daya untuk mendukung kelancaran kegiatan usaha mitra.' },
      { judul: 'Kemitraan dan Distribusi', deskripsi: 'Jaringan kemitraan yang luas untuk mendukung distribusi dan perkembangan usaha.' },
      { judul: 'Pengelolaan Data Mitra', deskripsi: 'Pencatatan dan pengelolaan data mitra/konsumen secara terstruktur dan aman.' }
    ],
    kegiatan: [
      { judul: 'Sosialisasi Program Kemitraan', deskripsi: 'Sosialisasi program kemitraan kepada calon mitra di wilayah Serang dan sekitarnya.', tanggal: '2026-10-12' },
      { judul: 'Pelatihan Pengelolaan Data', deskripsi: 'Pelatihan pencatatan dan pengelolaan data konsumen bagi staf internal perusahaan.', tanggal: '2026-11-03' }
    ],
    galeri: [
      { judul: 'Kantor PT. Govasma Solagracya Baba', url: 'img/galeri-fasilitas.svg' },
      { judul: 'Kegiatan Sosialisasi Kemitraan', url: 'img/galeri-kegiatan.svg' },
      { judul: 'Tim Operator Internal', url: 'img/galeri-tim.svg' }
    ],
    kontak_email: 'kontak@govasma.co.id',
    kontak_telepon: '(0254) 000-0000'
  };
}

let data = null;

function ensureDir() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
}

function load() {
  ensureDir();
  if (fs.existsSync(DB_FILE)) {
    try {
      data = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
      return;
    } catch (e) {
      console.error('Gagal membaca database.json, membuat ulang:', e.message);
    }
  }
  data = defaultData();
  save();
}

function save() {
  ensureDir();
  const tmp = DB_FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2));
  fs.renameSync(tmp, DB_FILE);
}

function get() {
  if (!data) load();
  return data;
}

module.exports = { get, save, verifyPassword, DB_FILE };
