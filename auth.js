// استبدل السطر الأول بهذا
const API_URL = process.env.URL || "http://localhost:3000";
function getToken() {
  return localStorage.getItem('chess_token');
}

function setToken(token) {
  localStorage.setItem('chess_token', token);
}

function removeToken() {
  localStorage.removeItem('chess_token');
  localStorage.removeItem('chess_user');
}

function setUser(user) {
  localStorage.setItem('chess_user', JSON.stringify(user));
}

function getUser() {
  const u = localStorage.getItem('chess_user');
  return u ? JSON.parse(u) : null;
}

// Redirect to index if already logged in (on login page)
if (getToken() && (window.location.pathname.endsWith('login.html') || window.location.pathname.includes('login'))) {
  fetch(`${API_URL}/api/auth/verify`, {
    headers: { 'Authorization': `Bearer ${getToken()}` }
  }).then(r => r.json()).then(data => {
    if (data.user) window.location.href = '/index.html';
  }).catch(() => {});
}

// Login/Register page logic
document.addEventListener('DOMContentLoaded', () => {
  if (!document.getElementById('loginForm')) return;

  const tabs = document.querySelectorAll('.tab-btn');
  const loginForm = document.getElementById('loginForm');
  const registerForm = document.getElementById('registerForm');

  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      tabs.forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      if (tab.dataset.tab === 'login') {
        loginForm.classList.add('active');
        registerForm.classList.remove('active');
      } else {
        registerForm.classList.add('active');
        loginForm.classList.remove('active');
      }
    });
  });

  document.getElementById('loginFormEl').addEventListener('submit', async (e) => {
    e.preventDefault();
    const username = document.getElementById('loginUsername').value.trim();
    const password = document.getElementById('loginPassword').value;
    const errorEl = document.getElementById('loginError');
    errorEl.textContent = '';

    try {
      const res = await fetch(`${API_URL}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
      });
      const data = await res.json();
      if (res.ok) {
        setToken(data.token);
        setUser(data.user);
        window.location.href = '/index.html';
      } else {
        errorEl.textContent = data.error || 'فشل تسجيل الدخول';
      }
    } catch (err) {
      errorEl.textContent = 'خطأ في الاتصال - تأكد من تشغيل السيرفر';
    }
  });

  document.getElementById('registerFormEl').addEventListener('submit', async (e) => {
    e.preventDefault();
    const username = document.getElementById('registerUsername').value.trim();
    const password = document.getElementById('registerPassword').value;
    const confirm = document.getElementById('registerPasswordConfirm').value;
    const errorEl = document.getElementById('registerError');
    errorEl.textContent = '';

    if (password !== confirm) {
      errorEl.textContent = 'كلمات المرور غير متطابقة';
      return;
    }

    try {
      const res = await fetch(`${API_URL}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
      });
      const data = await res.json();
      if (res.ok) {
        setToken(data.token);
        setUser(data.user);
        window.location.href = '/index.html';
      } else {
        errorEl.textContent = data.error || 'فشل إنشاء الحساب';
      }
    } catch (err) {
      errorEl.textContent = 'خطأ في الاتصال - تأكد من تشغيل السيرفر';
    }
  });
});
