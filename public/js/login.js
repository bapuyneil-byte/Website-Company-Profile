(function () {
  const form = document.getElementById('login-form');
  const alertBox = document.getElementById('login-alert');

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    alertBox.className = 'alert';
    const username = document.getElementById('username').value.trim();
    const password = document.getElementById('password').value;
    try {
      const res = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
      });
      const json = await res.json();
      if (json.ok) {
        window.location.href = 'dashboard';
      } else {
        alertBox.className = 'alert error';
        alertBox.textContent = json.message || 'Login gagal.';
      }
    } catch (err) {
      alertBox.className = 'alert error';
      alertBox.textContent = 'Tidak dapat terhubung ke server.';
    }
  });
})();
