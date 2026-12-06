(function () {
  const userBox = document.getElementById('user-info');
  const userName = document.getElementById('user-name');
  const userRole = document.getElementById('user-role');
  const ROLE_LABEL = { admin: 'Admin', marketing: 'Marketing (Pengelola Konten)', user_internal: 'User Internal (Data Administrator)' };

  fetch('/api/me').then((r) => {
    if (!r.ok) { window.location.href = 'login'; return null; }
    return r.json();
  }).then((json) => {
    if (!json || !json.ok) return;
    userName.textContent = json.user.nama;
    userRole.textContent = ROLE_LABEL[json.user.role] || json.user.role;
    loadDashboard(json.user);
  }).catch(() => { window.location.href = 'login'; });

  function loadDashboard(user) {
    fetch('/api/dashboard').then((r) => r.json()).then((res) => {
      if (!res.ok) return;
      document.getElementById('stat-total').textContent = res.statistik.total;
      document.getElementById('stat-max').textContent = res.statistik.maksimal;
      document.getElementById('stat-baru').textContent = res.statistik.baru7hari;
      document.getElementById('stat-update').textContent = res.statistik.diperbarui7hari;
    });

    // Sembunyikan menu sesuai role
    if (user.role === 'marketing') {
      const link = document.getElementById('link-konsumen');
      if (link) link.style.display = 'none';
      const card = document.getElementById('card-konsumen');
      if (card) card.style.display = 'none';
    }
    if (user.role !== 'admin') {
      const card = document.getElementById('card-log');
      if (card) card.style.display = 'none';
    }

    const logoutBtn = document.getElementById('btn-logout');
    if (logoutBtn) logoutBtn.addEventListener('click', async () => {
      await fetch('/api/logout', { method: 'POST' });
      window.location.href = 'login';
    });

    // Muat log aktivitas untuk admin
    fetch('/api/log').then((r) => r.json().then((j) => ({ r, j }))).then(({ r, j }) => {
      if (!r.ok || !j.ok) return;
      const tbody = document.getElementById('log-tbody');
      if (!tbody) return;
      tbody.innerHTML = j.data.map((l) =>
        '<tr><td>' + new Date(l.waktu).toLocaleString('id-ID') + '</td><td>' + l.username + '</td><td>' + l.aktivitas + '</td></tr>'
      ).join('');
    });
  }
})();
