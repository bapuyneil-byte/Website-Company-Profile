(function () {
  const tbody = document.getElementById('konsumen-tbody');
  const alertBox = document.getElementById('page-alert');
  const searchInput = document.getElementById('search');
  const btnTambah = document.getElementById('btn-tambah');
  const modal = document.getElementById('modal');
  const modalTitle = document.getElementById('modal-title');
  const form = document.getElementById('konsumen-form');
  const modalAlert = document.getElementById('modal-alert');
  const btnCancel = document.getElementById('btn-cancel');
  let editingId = null;

  function showAlert(box, msg, type) {
    box.className = 'alert ' + (type || 'error');
    box.textContent = msg;
    setTimeout(() => { box.className = 'alert'; }, 4000);
  }

  async function guard() {
    const r = await fetch('/api/me');
    if (!r.ok) { window.location.href = 'login'; return null; }
    const j = await r.json();
    if (j.user.role === 'marketing') { window.location.href = 'dashboard'; return null; }
    return j.user;
  }
  guard().then((u) => { if (u) load(); });

  function load(q) {
    const url = '/api/konsumen' + (q ? '?q=' + encodeURIComponent(q) : '');
    fetch(url).then(async (r) => {
      if (r.status === 401) { window.location.href = 'login'; return null; }
      return r.json();
    }).then((res) => {
      if (!res || !res.ok) return;
      document.getElementById('count-info').textContent =
        res.filtered === res.total
          ? 'Menampilkan ' + res.total + ' dari maksimal ' + res.maksimal + ' data (ruang lingkup KKP).'
          : 'Hasil pencarian: ' + res.filtered + ' data (total ' + res.total + ' data tersimpan).';
      if (!res.data.length) {
        tbody.innerHTML = '<tr><td colspan="8" class="muted">Belum ada data konsumen.</td></tr>';
        return;
      }
      tbody.innerHTML = res.data.map((k) => row(k)).join('');
      tbody.querySelectorAll('[data-act=edit]').forEach((b) =>
        b.addEventListener('click', () => openModal(res.data.find((x) => x.id_konsumen === b.dataset.id))));
      tbody.querySelectorAll('[data-act=del]').forEach((b) =>
        b.addEventListener('click', () => hapus(b.dataset.id, b.dataset.nama)));
    });
  }

  function row(k) {
    return '<tr data-id="' + k.id_konsumen + '">' +
      '<td>' + (k.no_urut || '-') + '</td>' +
      '<td><strong>' + esc(k.nama) + '</strong></td>' +
      '<td>' + esc(k.nomor_hp) + '</td>' +
      '<td>' + esc(k.email || '-') + '</td>' +
      '<td>' + esc(k.alamat || '-') + '</td>' +
      '<td>' + esc(k.kantor || '-') + '</td>' +
      '<td>' + esc(k.catatan || '-') + '</td>' +
      '<td><button class="btn btn-sm btn-primary" data-act="edit" data-id="' + k.id_konsumen + '">Edit</button> ' +
      '<button class="btn btn-sm btn-danger" data-act="del" data-id="' + k.id_konsumen + '" data-nama="' + esc(k.nama) + '">Hapus</button></td></tr>';
  }
  function esc(s) { const d = document.createElement('div'); d.textContent = s || ''; return d.innerHTML; }

  let searchTimer = null;
  searchInput.addEventListener('input', () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => load(searchInput.value.trim()), 300);
  });

  btnTambah.addEventListener('click', () => openModal(null));

  function openModal(item) {
    editingId = item ? item.id_konsumen : null;
    modalTitle.textContent = item ? 'Ubah Data Konsumen' : 'Tambah Data Konsumen';
    form.reset();
    modalAlert.className = 'alert';
    if (item) {
      document.getElementById('f-nama').value = item.nama;
      document.getElementById('f-hp').value = item.nomor_hp;
      document.getElementById('f-email').value = item.email || '';
      document.getElementById('f-alamat').value = item.alamat || '';
      document.getElementById('f-kantor').value = item.kantor || '';
      document.getElementById('f-catatan').value = item.catatan || '';
    }
    modal.classList.add('open');
  }

  btnCancel.addEventListener('click', () => modal.classList.remove('open'));

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const payload = {
      nama: document.getElementById('f-nama').value.trim(),
      nomor_hp: document.getElementById('f-hp').value.trim(),
      email: document.getElementById('f-email').value.trim(),
      alamat: document.getElementById('f-alamat').value.trim(),
      kantor: document.getElementById('f-kantor').value.trim(),
      catatan: document.getElementById('f-catatan').value.trim()
    };
    const url = editingId ? '/api/konsumen/' + editingId : '/api/konsumen';
    const method = editingId ? 'PUT' : 'POST';
    try {
      const res = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      const json = await res.json();
      if (json.ok) {
        modal.classList.remove('open');
        showAlert(alertBox, editingId ? 'Data konsumen berhasil diperbarui.' : 'Data konsumen berhasil disimpan.', 'success');
        load(searchInput.value.trim());
      } else {
        modalAlert.className = 'alert error';
        modalAlert.textContent = json.message || 'Gagal menyimpan data.';
      }
    } catch (err) {
      modalAlert.className = 'alert error';
      modalAlert.textContent = 'Tidak dapat terhubung ke server.';
    }
  });

  async function hapus(id, nama) {
    if (!confirm('Hapus data konsumen "' + nama + '"?')) return;
    const res = await fetch('/api/konsumen/' + id, { method: 'DELETE' });
    const json = await res.json();
    if (json.ok) {
      showAlert(alertBox, 'Data konsumen "' + nama + '" berhasil dihapus.', 'success');
      load(searchInput.value.trim());
    } else {
      showAlert(alertBox, json.message || 'Gagal menghapus data.', 'error');
    }
  }

  const logoutBtn = document.getElementById('btn-logout');
  if (logoutBtn) logoutBtn.addEventListener('click', async () => {
    await fetch('/api/logout', { method: 'POST' });
    window.location.href = 'login';
  });
})();
