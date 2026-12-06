// ============================================================
// api.js : fungsi bantu yang dipakai semua halaman
// ============================================================

const TOKEN_KEY = 'mt_token';
const USER_KEY = 'mt_username';
const FLASH_KEY = 'mt_flash';

const Auth = {
    getToken() { return localStorage.getItem(TOKEN_KEY); },
    getUsername() { return localStorage.getItem(USER_KEY) || ''; },
    isLoggedIn() { return !!localStorage.getItem(TOKEN_KEY); },
    save(token, username) {
        localStorage.setItem(TOKEN_KEY, token);
        localStorage.setItem(USER_KEY, username);
    },
    clear() {
        localStorage.removeItem(TOKEN_KEY);
        localStorage.removeItem(USER_KEY);
    }
};

// Pesan singkat yang dibawa antar halaman (misal: "Password berhasil diubah")
const Flash = {
    set(message) { sessionStorage.setItem(FLASH_KEY, message); },
    consume() {
        const message = sessionStorage.getItem(FLASH_KEY);
        sessionStorage.removeItem(FLASH_KEY);
        return message;
    }
};

// Memanggil API. Token JWT ditempel otomatis di header Authorization.
async function api(path, options = {}) {
    const headers = new Headers(options.headers || {});
    const token = Auth.getToken();
    if (token) headers.set('Authorization', 'Bearer ' + token);

    const isForm = options.body instanceof FormData;
    if (options.body && !isForm && !headers.has('Content-Type')) {
        headers.set('Content-Type', 'application/json');
    }

    let res;
    try {
        res = await fetch(path, { ...options, headers });
    } catch (e) {
        throw new Error('Tidak bisa terhubung ke server');
    }

    // Token kedaluwarsa atau tidak ada -> kembali ke halaman login.
    // (Endpoint login/register memakai noRedirect karena 401 di sana berarti password salah.)
    if (res.status === 401 && !options.noRedirect) {
        Auth.clear();
        Flash.set('Sesi berakhir, silakan login lagi.');
        window.location.href = '/login.html';
        throw new Error('Sesi berakhir');
    }

    let data = null;
    const text = await res.text();
    if (text) {
        try { data = JSON.parse(text); } catch (e) { data = null; }
    }

    if (!res.ok) {
        throw new Error((data && data.message) || ('Terjadi kesalahan (' + res.status + ')'));
    }
    return data;
}

function escapeHtml(value) {
    const div = document.createElement('div');
    div.textContent = value == null ? '' : String(value);
    return div.innerHTML.replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

// Menampilkan kotak pesan (callout) di dalam elemen tertentu
function showCallout(container, message, type) {
    if (!container) return;
    const isError = type === 'error';
    container.innerHTML =
        '<div class="notion-callout ' + (isError ? 'callout-error' : 'callout-success') + '">' +
        '<span class="callout-icon">' + (isError ? '⚠️' : '✅') + '</span>' +
        '<div class="callout-text">' + escapeHtml(message) + '</div></div>';
}
