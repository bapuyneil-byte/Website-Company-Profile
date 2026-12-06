(function () {
  const PROFILE_ENDPOINT = '/api/company-profile';
  const profile = {
    nama_perusahaan: 'PT. Govasma Solagracya Baba',
    deskripsi: 'Perusahaan yang berkomitmen menjadi mitra usaha yang dapat dipercaya dan terus berkembang.',
    alamat: 'Kavling Citra Pelamunan Indah, Jl. Yudistira 17C, No. 4',
    visi: '', misi: [], layanan: [], kegiatan: [], galeri: [],
    kontak_email: 'kontak@govasma.co.id', kontak_telepon: '(0254) 000-0000'
  };

  function esc(s) { const d = document.createElement('div'); d.textContent = s || ''; return d.innerHTML; }

  function fill() {
    document.querySelectorAll('[data-bind]').forEach((el) => {
      const key = el.getAttribute('data-bind');
      if (profile[key] != null) el.innerHTML = esc(profile[key]);
    });
    const misiEl = document.getElementById('misi-list');
    if (misiEl) misiEl.innerHTML = profile.misi.map((m) => '<li>' + esc(m) + '</li>').join('');
    const layananEl = document.getElementById('layanan-grid');
    if (layananEl) layananEl.innerHTML = profile.layanan.map((l) =>
      '<div class="card"><h3>' + esc(l.judul) + '</h3><p class="muted">' + esc(l.deskripsi) + '</p></div>').join('');
    const kegiatanEl = document.getElementById('kegiatan-grid');
    if (kegiatanEl) kegiatanEl.innerHTML = profile.kegiatan.map((k) =>
      '<div class="card"><h3>' + esc(k.judul) + '</h3><p class="muted">' + esc(k.tanggal) + '</p><p>' + esc(k.deskripsi) + '</p></div>').join('');
    const galeriEl = document.getElementById('galeri-grid');
    if (galeriEl) galeriEl.innerHTML = profile.galeri.map((g) =>
      '<figure><img src="' + esc(g.url) + '" alt="' + esc(g.judul) + '"><figcaption>' + esc(g.judul) + '</figcaption></figure>').join('');
    const visiEl = document.getElementById('visi-text');
    if (visiEl) visiEl.textContent = profile.visi;
  }

  fetch(PROFILE_ENDPOINT)
    .then((r) => r.json())
    .then((res) => {
      if (res.ok) Object.assign(profile, res.profile);
      fill();
    })
    .catch((e) => { console.error('Gagal memuat profil:', e); fill(); });

  // Tandai menu aktif
  const path = location.pathname.replace(/\.html$/, '');
  document.querySelectorAll('nav.menu a').forEach((a) => {
    if (a.getAttribute('href').replace(/\.html$/, '') === path) a.classList.add('active');
  });

  // Tampilkan nama user jika sudah login (di header publik tidak wajib, hanya logout di internal)
  window.GovasmaPublic = { profile };
})();
