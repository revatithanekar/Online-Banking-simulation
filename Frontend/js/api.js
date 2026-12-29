
/* ==========================================
   ONLINE BANKING SIMULATION SYSTEM
   Shared JavaScript Functions
========================================== */

const API_BASE = 'http://localhost:8080/api';

/* ---------- SESSION MANAGEMENT ---------- */

const Session = {

    save(token, user) {
        sessionStorage.setItem('token', token);
        sessionStorage.setItem('user', JSON.stringify(user));
    },

    token() {
        return sessionStorage.getItem('token');
    },

    user() {
        try {
            return JSON.parse(sessionStorage.getItem('user'));
        } catch {
            return null;
        }
    },

    clear() {
        sessionStorage.clear();
    }

};

/* ---------- AUTHENTICATION ---------- */

function requireAuth() {

    if (!Session.token()) {
        window.location.href = 'login.html';
    }

}

function logout() {

    Session.clear();

    window.location.href = 'login.html';

}

/* ---------- API REQUEST ---------- */

async function apiRequest(path, method = 'GET', body = null, auth = true) {

    const headers = {
        'Content-Type': 'application/json'
    };

    if (auth && Session.token()) {
        headers['Authorization'] = 'Bearer ' + Session.token();
    }

    let response;

    try {

        response = await fetch(API_BASE + path, {
            method,
            headers,
            body: body ? JSON.stringify(body) : null
        });

    } catch (error) {

        throw new Error(
            'Cannot reach the server. Make sure the backend is running on port 8080.'
        );

    }

    let data = null;

    try {
        data = await response.json();
    } catch {
        // Empty response
    }

    if (response.status === 401 && auth) {
        logout();
        return;
    }

    if (!response.ok) {

        throw new Error(
            (data && data.message) ||
            'Something went wrong. Please try again.'
        );

    }

    return data;

}

/* ---------- TOAST NOTIFICATIONS ---------- */

function showToast(message, type = 'success') {

    let container = document.getElementById('toast-container');

    if (!container) {

        container = document.createElement('div');

        container.id = 'toast-container';

        document.body.appendChild(container);

    }

    const el = document.createElement('div');

    el.className = 'toast-msg ' + type;

    const icon = type === 'success'
        ? 'fa-circle-check'
        : 'fa-circle-exclamation';

    const iconElement = document.createElement('i');

    iconElement.className = 'fa-solid ' + icon;

    const messageElement = document.createElement('span');

    messageElement.textContent = message;

    el.append(iconElement, messageElement);

    container.appendChild(el);

    setTimeout(() => {
        el.remove();
    }, 4000);

}

/* ---------- HTML SECURITY ---------- */

function escapeHtml(text) {

    const div = document.createElement('div');

    div.textContent = text == null ? '' : String(text);

    return div.innerHTML;

}

/* ---------- CURRENCY FORMAT ---------- */

function formatCurrency(value) {

    return new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR'
    }).format(value || 0);

}

/* ---------- DATE FORMAT ---------- */

function formatDate(iso) {

    if (!iso) return '-';

    return new Date(iso).toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });

}

/* ---------- FORM VALIDATION ---------- */

const Validators = {

    name: value =>
        /^[A-Za-z][A-Za-z .'-]{2,59}$/.test(value.trim()),

    email: value =>
        /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value.trim()),

    phone: value =>
        /^[6-9]\d{9}$/.test(value.trim()),

    password: value =>
        value.length >= 8 &&
        /[a-z]/.test(value) &&
        /[A-Z]/.test(value) &&
        /\d/.test(value),

    amount: value =>
        !isNaN(value) &&
        Number(value) > 0 &&
        Number(value) <= 1000000 &&
        /^\d+(\.\d{1,2})?$/.test(String(value)),

    accountNumber: value =>
        /^\d{12}$/.test(value.trim())

};

/* ---------- FIELD ERROR HANDLING ---------- */

function setFieldError(input, message) {

    input.classList.add('is-invalid');

    let error = input.parentElement.querySelector('.field-error');

    if (!error) {

        error = document.createElement('div');

        error.className = 'field-error';

        input.parentElement.appendChild(error);

    }

    error.textContent = message;

}

function clearFieldError(input) {

    input.classList.remove('is-invalid');

    const error = input.parentElement.querySelector('.field-error');

    if (error) {
        error.textContent = '';
    }

}

function clearAllErrors(form) {

    form.querySelectorAll('.form-control, .form-select')
        .forEach(clearFieldError);

}

/* ---------- BUTTON LOADING ---------- */

function setLoading(button, loading, text) {

    if (loading) {

        button.dataset.original = button.innerHTML;

        button.disabled = true;

        button.textContent = text || 'Please wait...';

    } else {

        button.disabled = false;

        button.innerHTML = button.dataset.original || button.innerHTML;

    }

}

/* ---------- DASHBOARD LAYOUT ---------- */

function buildLayout(activePage, pageTitle) {

    requireAuth();

    const user = Session.user() || {
        fullName: 'Customer'
    };

    const links = [

        ['dashboard.html', 'fa-gauge-high', 'Dashboard'],

        ['deposit.html', 'fa-circle-plus', 'Deposit'],

        ['withdraw.html', 'fa-circle-minus', 'Withdraw'],

        ['transfer.html', 'fa-right-left', 'Fund Transfer'],

        ['transactions.html', 'fa-clock-rotate-left', 'Transactions'],

        ['profile.html', 'fa-user-gear', 'Profile']

    ];

    const nav = links.map(([href, icon, label]) => {

        return `
            <a href="${href}"
               class="nav-link-item ${href === activePage ? 'active' : ''}">

                <i class="fa-solid ${icon}"></i>

                <span>${label}</span>

            </a>
        `;

    }).join('');

    document.getElementById('sidebar').innerHTML = `

        <div class="brand">

            <i class="fa-solid fa-building-columns me-2"></i>

            SimBank

        </div>

        <nav>${nav}</nav>

        <a href="#" class="nav-link-item logout" id="logoutBtn">

            <i class="fa-solid fa-right-from-bracket"></i>

            <span>Logout</span>

        </a>

    `;

    document.getElementById('topbar').innerHTML = `

        <div class="d-flex align-items-center gap-2">

            <button class="menu-toggle" id="menuToggle">

                <i class="fa-solid fa-bars"></i>

            </button>

            <h2>${escapeHtml(pageTitle)}</h2>

        </div>

        <div class="topbar-actions">

            <button type="button" class="icon-btn" id="themeToggle"
                    title="Toggle dark mode" aria-label="Toggle dark mode">

                <i class="fa-solid ${Theme.current() === 'dark' ? 'fa-sun' : 'fa-moon'}"></i>

            </button>

            <div class="user-chip">

                <div class="avatar">

                    ${escapeHtml(user.fullName.charAt(0).toUpperCase())}

                </div>

                <span class="name fw-semibold">

                    ${escapeHtml(user.fullName)}

                </span>

            </div>

        </div>

    `;

    document.getElementById('themeToggle')
        .addEventListener('click', () => {
            const next = Theme.toggle();
            const icon = document.querySelector('#themeToggle i');
            if (icon) {
                icon.className = 'fa-solid ' + (next === 'dark' ? 'fa-sun' : 'fa-moon');
            }
        });

    document.getElementById('logoutBtn')
        .addEventListener('click', event => {

            event.preventDefault();

            logout();

        });

    document.getElementById('menuToggle')
        .addEventListener('click', () => {

            document.getElementById('sidebar')
                .classList.toggle('open');

        });

}

/* ---------- THEME MANAGEMENT ---------- */

const Theme = {

    KEY: 'simbank-theme',

    current() {
        return localStorage.getItem(this.KEY) === 'dark' ? 'dark' : 'light';
    },

    apply(theme) {
        if (theme === 'dark') {
            document.documentElement.setAttribute('data-theme', 'dark');
        } else {
            document.documentElement.removeAttribute('data-theme');
        }
    },

    toggle() {
        const next = this.current() === 'dark' ? 'light' : 'dark';
        localStorage.setItem(this.KEY, next);
        this.apply(next);
        window.dispatchEvent(new CustomEvent('themechange', { detail: { theme: next } }));
        return next;
    },

    init() {
        this.apply(this.current());
    }

};

Theme.init();

/* ---------- PASSWORD UX HELPERS ---------- */

function initPasswordToggles() {

    document.querySelectorAll('.input-icon input[type="password"]').forEach(input => {

        const wrapper = input.parentElement;
        if (wrapper.querySelector('.pwd-toggle')) return;

        input.classList.add('has-toggle');

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'pwd-toggle';
        btn.setAttribute('aria-label', 'Show password');
        btn.setAttribute('title', 'Show password');
        btn.innerHTML = '<i class="fa-regular fa-eye"></i>';

        btn.addEventListener('click', () => {
            const show = input.type === 'password';
            input.type = show ? 'text' : 'password';
            btn.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
            btn.setAttribute('title', show ? 'Hide password' : 'Show password');
            btn.innerHTML = `<i class="fa-regular ${show ? 'fa-eye-slash' : 'fa-eye'}"></i>`;
        });

        wrapper.appendChild(btn);

    });

}

function attachPasswordStrength(input, container) {

    if (!input || !container) return;

    container.className = 'pwd-strength';
    container.innerHTML = `
        <div class="pwd-strength-track">
            <div class="pwd-strength-bar"></div>
        </div>
        <div class="pwd-strength-meta">
            <span>Password strength</span>
            <span class="fw-semibold pwd-strength-label">Enter password</span>
        </div>
        <ul class="pwd-rules">
            <li data-rule="length"><i class="fa-regular fa-circle"></i> 8+ chars</li>
            <li data-rule="upper"><i class="fa-regular fa-circle"></i> Uppercase</li>
            <li data-rule="lower"><i class="fa-regular fa-circle"></i> Lowercase</li>
            <li data-rule="digit"><i class="fa-regular fa-circle"></i> Number</li>
        </ul>
    `;

    const bar = container.querySelector('.pwd-strength-bar');
    const label = container.querySelector('.pwd-strength-label');

    const update = () => {
        const val = input.value;
        const checks = {
            length: val.length >= 8,
            upper: /[A-Z]/.test(val),
            lower: /[a-z]/.test(val),
            digit: /\d/.test(val)
        };

        let score = 0;
        Object.entries(checks).forEach(([key, ok]) => {
            if (ok) score++;
            const item = container.querySelector(`[data-rule="${key}"]`);
            if (item) {
                item.classList.toggle('met', ok);
                const icon = item.querySelector('i');
                if (icon) {
                    icon.className = ok ? 'fa-solid fa-circle-check' : 'fa-regular fa-circle';
                }
            }
        });

        const levels = [
            { width: '0%', color: 'transparent', text: 'Enter password' },
            { width: '25%', color: '#d92d3a', text: 'Weak' },
            { width: '50%', color: '#e67e22', text: 'Fair' },
            { width: '75%', color: '#1e6fe0', text: 'Good' },
            { width: '100%', color: '#12a150', text: 'Strong' }
        ];

        const lvl = val.length === 0 ? levels[0] : levels[score];
        bar.style.width = lvl.width;
        bar.style.backgroundColor = lvl.color;
        label.textContent = lvl.text;
        label.style.color = val.length === 0 ? '' : lvl.color;
    };

    input.addEventListener('input', update);
    update();

}

document.addEventListener('DOMContentLoaded', initPasswordToggles);
