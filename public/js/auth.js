if (localStorage.getItem('token')) {
  window.location.href = '/dashboard.html';
}

function showTab(tab) {
  const isLogin = tab === 'login';
  document.getElementById('login-form').classList.toggle('hidden', !isLogin);
  document.getElementById('register-form').classList.toggle('hidden', isLogin);
  document.querySelectorAll('.tabs button').forEach((btn, i) => {
    const active = (isLogin && i === 0) || (!isLogin && i === 1);
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-selected', String(active));
  });
  setMessage('');
}

function setMessage(text, type = 'err') {
  const el = document.getElementById('message');
  el.textContent = text;
  el.classList.toggle('ok', type === 'ok');
}

async function checkHealth() {
  const pill = document.getElementById('health-pill');
  const txt = document.getElementById('health-text');
  try {
    const res = await fetch('/api/health');
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const data = await res.json();
    if (data && data.status === 'ok') {
      pill.className = 'health-pill ok';
      txt.textContent = 'API online';
      return;
    }
    throw new Error('offline');
  } catch {
    pill.className = 'health-pill err';
    txt.textContent = 'API indisponível';
  }
}

async function handleLogin(e) {
  e.preventDefault();
  const btn = document.getElementById('login-btn');
  const email = document.getElementById('login-email').value.trim();
  const password = document.getElementById('login-pass').value;

  btn.disabled = true;
  btn.textContent = 'Entrando…';
  setMessage('');

  try {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || 'Falha ao autenticar');

    localStorage.setItem('token', data.token);
    localStorage.setItem('companyName', data.tenant?.companyName || 'Empresa');
    setMessage('Login realizado! Redirecionando…', 'ok');
    window.location.href = '/dashboard.html';
  } catch (err) {
    setMessage(err.message || 'Erro ao conectar com o servidor');
    btn.disabled = false;
    btn.textContent = 'Entrar';
  }
}

async function handleRegister(e) {
  e.preventDefault();
  const btn = document.getElementById('register-btn');
  const companyName = document.getElementById('reg-company').value.trim();
  const email = document.getElementById('reg-email').value.trim();
  const password = document.getElementById('reg-pass').value;

  btn.disabled = true;
  btn.textContent = 'Criando conta…';
  setMessage('');

  try {
    const res = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ companyName, email, password }),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || 'Falha ao criar conta');

    localStorage.setItem('token', data.token);
    localStorage.setItem('companyName', data.tenant?.companyName || companyName);
    setMessage('Conta criada! Redirecionando…', 'ok');
    window.location.href = '/dashboard.html';
  } catch (err) {
    setMessage(err.message || 'Erro ao conectar com o servidor');
    btn.disabled = false;
    btn.textContent = 'Criar Conta';
  }
}

checkHealth();
