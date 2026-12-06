// ============================================================
// auth.js : login, register, dan lupa password
// ============================================================
document.addEventListener('DOMContentLoaded', () => {
    const messageBox = document.getElementById('authMessage');

    // Kalau sudah login, tidak perlu melihat halaman login/daftar lagi
    if (Auth.isLoggedIn() && !document.getElementById('forgotForm')) {
        window.location.href = '/';
        return;
    }

    const flash = Flash.consume();
    if (flash) showCallout(messageBox, flash, 'success');

    function setBusy(form, busy, text) {
        const btn = form.querySelector('button[type="submit"]');
        if (!btn) return;
        if (busy) {
            btn.dataset.label = btn.textContent;
            btn.textContent = text;
        } else if (btn.dataset.label) {
            btn.textContent = btn.dataset.label;
        }
        btn.disabled = busy;
    }

    // ---------------- LOGIN ----------------
    const loginForm = document.getElementById('loginForm');
    if (loginForm) {
        loginForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            setBusy(loginForm, true, 'Masuk...');
            try {
                const data = await api('/api/auth/login', {
                    method: 'POST',
                    noRedirect: true,
                    body: JSON.stringify({
                        username: loginForm.username.value.trim(),
                        password: loginForm.password.value
                    })
                });
                Auth.save(data.token, data.username);
                window.location.href = '/';
            } catch (err) {
                showCallout(messageBox, err.message, 'error');
                setBusy(loginForm, false);
            }
        });
    }

    // ---------------- REGISTER ----------------
    const registerForm = document.getElementById('registerForm');
    if (registerForm) {
        registerForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            if (registerForm.password.value !== registerForm.confirm_password.value) {
                showCallout(messageBox, 'Konfirmasi password tidak sama', 'error');
                return;
            }
            setBusy(registerForm, true, 'Mendaftar...');
            try {
                const data = await api('/api/auth/register', {
                    method: 'POST',
                    noRedirect: true,
                    body: JSON.stringify({
                        username: registerForm.username.value.trim(),
                        password: registerForm.password.value,
                        secretPin: registerForm.secret_pin.value
                    })
                });
                Auth.save(data.token, data.username);
                window.location.href = '/';
            } catch (err) {
                showCallout(messageBox, err.message, 'error');
                setBusy(registerForm, false);
            }
        });
    }

    // ---------------- LUPA PASSWORD ----------------
    const forgotForm = document.getElementById('forgotForm');
    if (forgotForm) {
        forgotForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            if (forgotForm.new_password.value !== forgotForm.confirm_password.value) {
                showCallout(messageBox, 'Konfirmasi password tidak sama', 'error');
                return;
            }
            setBusy(forgotForm, true, 'Menyimpan...');
            try {
                await api('/api/auth/forgot-password', {
                    method: 'POST',
                    noRedirect: true,
                    body: JSON.stringify({
                        username: forgotForm.username.value.trim(),
                        secretPin: forgotForm.secret_pin.value,
                        newPassword: forgotForm.new_password.value
                    })
                });
                Flash.set('Password berhasil diubah, silakan login.');
                window.location.href = '/login.html';
            } catch (err) {
                showCallout(messageBox, err.message, 'error');
                setBusy(forgotForm, false);
            }
        });
    }
});
