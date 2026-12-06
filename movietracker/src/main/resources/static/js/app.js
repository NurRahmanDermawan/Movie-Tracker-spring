// ============================================================
// app.js : logika halaman utama (daftar film)
// ============================================================
(function () {
    // Belum login -> ke halaman login
    if (!Auth.isLoggedIn()) {
        window.location.href = '/login.html';
        return;
    }

    // ---------- Referensi elemen ----------
    const $ = (id) => document.getElementById(id);

    const galleryGrid = $('galleryGrid');
    const emptyState = $('emptyGalleryState');
    const flashArea = $('flashArea');
    const searchInput = $('searchMovies');
    const genreFilter = $('genreFilter');
    const sortSelect = $('sortSelect');
    const viewTabs = document.querySelectorAll('.view-tab');

    const detailModal = $('detailModalOverlay');
    const formModal = $('formModalOverlay');

    const movieForm = $('movieForm');
    const formError = $('formError');
    const formWatchlistId = $('formWatchlistId');
    const formTitle = $('formTitle');
    const formReleaseYear = $('formReleaseYear');
    const formAgeRating = $('formAgeRating');
    const formStatus = $('formStatus');
    const formRating = $('formRating');
    const formFinishedDate = $('formFinishedDate');
    const formNotes = $('formNotes');
    const formPosterUrl = $('formPosterUrl');
    const formPosterFile = $('formPosterFile');
    const genreSelector = $('genreSelector');
    const btnSaveMovie = $('btnSaveMovie');

    // ---------- State ----------
    let movies = [];
    let genres = [];
    let activeTab = 'all';
    let currentMovie = null;

    // ---------- Tampilan kecil-kecil (badge, bintang, tanggal) ----------
    const GENRE_COLORS = {
        'Action': ['#fdebec', '#d44c47'],
        'Sci-Fi': ['#e7f3f8', '#2383e2'],
        'Drama': ['#fbf3db', '#cb912f'],
        'Comedy': ['#edf3ec', '#448361'],
        'Thriller': ['#f4f0f7', '#9065b0'],
        'Animation': ['#faece2', '#d9730d'],
        'Adventure': ['#e6f7f2', '#0f766e'],
        'Romance': ['#fbf2f5', '#c14c8a'],
        'Horror': ['#f1f1ef', '#787774'],
        'Fantasy': ['#f0ebf8', '#6b46c1'],
        'Mystery': ['#e2e8f0', '#475569'],
        'Crime': ['#fee2e2', '#991b1b']
    };

    const STATUS_INFO = {
        watchlist: { label: 'Watchlist', icon: '📥', cls: 'status-watchlist' },
        watching: { label: 'Watching', icon: '⏳', cls: 'status-watching' },
        finished: { label: 'Finished', icon: '✅', cls: 'status-finished' }
    };

    function genreBadge(name) {
        const c = GENRE_COLORS[name] || ['#f1f1ef', '#55534e'];
        return '<span class="notion-tag" style="background-color: ' + c[0] + '; color: ' + c[1] + ';">' +
            escapeHtml(name) + '</span>';
    }

    function statusBadge(status) {
        const s = STATUS_INFO[status] || { label: status, icon: '📌', cls: 'status-default' };
        return '<span class="notion-status-badge ' + s.cls + '"><span class="status-icon">' +
            s.icon + '</span> ' + escapeHtml(s.label) + '</span>';
    }

    function ageBadge(age) {
        return '<span class="notion-age-rating">' + escapeHtml(age) + '</span>';
    }

    function starsHtml(rating) {
        if (!rating || rating <= 0) return '<span class="notion-stars-empty">No rating</span>';
        const r = Math.max(1, Math.min(5, rating));
        let html = '<span class="notion-stars" title="' + r + ' / 5 stars">';
        for (let i = 1; i <= 5; i++) {
            html += i <= r ? '<span class="star filled">★</span>' : '<span class="star empty">☆</span>';
        }
        return html + '</span>';
    }

    function formatDate(str) {
        if (!str) return '-';
        const p = str.split('-');
        if (p.length !== 3) return str;
        const d = new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
        return d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
    }

    function posterFallback(title) {
        return '<div class="poster-fallback"><span class="fallback-icon">🎬</span>' +
            '<span style="font-size: 11px; font-weight: 500;">' + escapeHtml(title) + '</span></div>';
    }

    // ---------- Pesan (flash) ----------
    let flashTimer = null;
    function flash(message, type) {
        showCallout(flashArea, message, type);
        clearTimeout(flashTimer);
        flashTimer = setTimeout(() => { flashArea.innerHTML = ''; }, 5000);
    }

    // ---------- Memuat data dari API ----------
    async function loadMovies() {
        movies = await api('/api/movies');
        render();
    }

    async function init() {
        $('userName').textContent = Auth.getUsername();
        $('userAvatar').textContent = (Auth.getUsername().charAt(0) || '?').toUpperCase();

        const pending = Flash.consume();
        if (pending) flash(pending, 'success');

        try {
            genres = await api('/api/genres');
            fillGenreControls();
            await loadMovies();
        } catch (err) {
            flash(err.message, 'error');
        }
    }

    function fillGenreControls() {
        genreFilter.innerHTML = '<option value="">🎭 Semua Genre</option>' +
            genres.map((g) => '<option value="' + escapeHtml(g) + '">' + escapeHtml(g) + '</option>').join('');

        genreSelector.innerHTML = genres.map((g) =>
            '<label class="genre-checkbox-label"><input type="checkbox" value="' + escapeHtml(g) + '">' +
            '<span>' + escapeHtml(g) + '</span></label>').join('');
    }

    // ---------- Filter, urutan, dan menggambar kartu ----------
    function visibleMovies() {
        const q = searchInput.value.toLowerCase().trim();
        const genre = genreFilter.value;
        const mode = sortSelect.value;

        const list = movies.filter((m) =>
            (activeTab === 'all' || m.status === activeTab) &&
            (q === '' || m.title.toLowerCase().includes(q)) &&
            (genre === '' || m.genres.includes(genre)));

        const rating = (m) => m.rating || 0;
        list.sort((a, b) => {
            switch (mode) {
                case 'rating-desc': return rating(b) - rating(a);
                case 'rating-asc': return rating(a) - rating(b);
                case 'year-desc': return b.releaseYear - a.releaseYear;
                case 'year-asc': return a.releaseYear - b.releaseYear;
                case 'date-desc': return (b.finishedDate || '').localeCompare(a.finishedDate || '');
                case 'title-asc': return a.title.localeCompare(b.title);
                default: return b.id - a.id;
            }
        });
        return list;
    }

    function cardHtml(m) {
        const poster = m.posterUrl
            ? '<img src="' + escapeHtml(m.posterUrl) + '" alt="' + escapeHtml(m.title) + '" loading="lazy">'
            : posterFallback(m.title);

        const finished = (m.status === 'finished' && m.finishedDate)
            ? '<span class="card-finished-date" title="Tanggal selesai">🏁 ' + escapeHtml(formatDate(m.finishedDate)) + '</span>'
            : '';

        return '<div class="movie-card" data-id="' + m.id + '">' +
            '<div class="card-poster">' + poster + '</div>' +
            '<div class="card-body">' +
            '<div class="card-title-row"><h3 class="card-title">' + escapeHtml(m.title) + '</h3></div>' +
            '<div class="card-meta-row"><span>' + escapeHtml(m.releaseYear) + '</span><span>•</span>' + ageBadge(m.ageRating) + '</div>' +
            '<div class="card-tags">' + m.genres.map(genreBadge).join('') + '</div>' +
            '<div>' + statusBadge(m.status) + '</div>' +
            '<div class="card-footer"><div>' + starsHtml(m.rating) + '</div>' + finished + '</div>' +
            '</div></div>';
    }

    function render() {
        // Jumlah di tab (dihitung dari semua film)
        $('countAll').textContent = movies.length;
        $('countWatchlist').textContent = movies.filter((m) => m.status === 'watchlist').length;
        $('countWatching').textContent = movies.filter((m) => m.status === 'watching').length;
        $('countFinished').textContent = movies.filter((m) => m.status === 'finished').length;

        const list = visibleMovies();
        galleryGrid.innerHTML = list.map(cardHtml).join('');
        emptyState.style.display = list.length === 0 ? 'block' : 'none';

        // Kalau gambar poster gagal dimuat, tampilkan kotak pengganti
        galleryGrid.querySelectorAll('.card-poster img').forEach((img) => {
            img.addEventListener('error', () => {
                img.parentElement.innerHTML = posterFallback(img.alt);
            }, { once: true });
        });
    }

    viewTabs.forEach((tab) => {
        tab.addEventListener('click', (e) => {
            e.preventDefault();
            viewTabs.forEach((t) => t.classList.remove('active'));
            tab.classList.add('active');
            activeTab = tab.getAttribute('data-status') || 'all';
            render();
        });
    });
    searchInput.addEventListener('input', render);
    genreFilter.addEventListener('change', render);
    sortSelect.addEventListener('change', render);

    // ---------- Modal ----------
    function openModal(overlay) {
        overlay.classList.add('active');
        document.body.style.overflow = 'hidden';
    }
    function closeModal(overlay) {
        overlay.classList.remove('active');
        document.body.style.overflow = '';
    }
    function closeAllModals() {
        closeModal(detailModal);
        closeModal(formModal);
    }

    document.querySelectorAll('.notion-modal-overlay').forEach((overlay) => {
        overlay.addEventListener('click', (e) => {
            if (e.target === overlay) closeModal(overlay);
        });
    });
    document.querySelectorAll('.btn-close-modal').forEach((btn) => {
        btn.addEventListener('click', closeAllModals);
    });
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') closeAllModals();
    });

    // ---------- Detail film ----------
    galleryGrid.addEventListener('click', async (e) => {
        const card = e.target.closest('.movie-card');
        if (!card) return;
        try {
            const m = await api('/api/movies/' + card.getAttribute('data-id'));
            currentMovie = m;

            $('detailTitle').textContent = m.title;
            $('detailYear').textContent = m.releaseYear;
            $('detailAge').innerHTML = ageBadge(m.ageRating);
            $('detailStatus').innerHTML = statusBadge(m.status);
            $('detailGenres').innerHTML = m.genres.length
                ? m.genres.map(genreBadge).join('')
                : '<span class="text-muted">-</span>';
            $('detailRating').innerHTML = starsHtml(m.rating);
            $('detailFinishedDate').textContent = formatDate(m.finishedDate);

            const notes = $('detailNotes');
            if (m.notes && m.notes.trim() !== '') {
                notes.innerHTML = '<div class="notes-body"></div>';
                notes.firstChild.textContent = m.notes;
            } else {
                notes.innerHTML = '<div class="notes-empty">Belum ada catatan atau review untuk film ini.</div>';
            }

            const banner = $('detailBannerImg');
            if (m.posterUrl) {
                banner.src = m.posterUrl;
                banner.style.display = 'block';
            } else {
                banner.style.display = 'none';
            }
            openModal(detailModal);
        } catch (err) {
            flash(err.message, 'error');
        }
    });

    // ---------- Rating bintang di form ----------
    const stars = document.querySelectorAll('#formStarRating .star-item');

    function paintStars(value) {
        stars.forEach((s) => {
            s.classList.toggle('active', Number(s.getAttribute('data-value')) <= value);
        });
    }

    stars.forEach((star) => {
        star.addEventListener('mouseenter', () => {
            const v = Number(star.getAttribute('data-value'));
            stars.forEach((s) => s.classList.toggle('hovered', Number(s.getAttribute('data-value')) <= v));
        });
        star.addEventListener('mouseleave', () => stars.forEach((s) => s.classList.remove('hovered')));
        star.addEventListener('click', () => {
            const v = Number(star.getAttribute('data-value'));
            if (Number(formRating.value) === v) {
                formRating.value = '';
                paintStars(0);
            } else {
                formRating.value = v;
                paintStars(v);
            }
        });
    });

    // Genre: beri tanda pada pilihan yang dicentang
    genreSelector.addEventListener('change', (e) => {
        const label = e.target.closest('.genre-checkbox-label');
        if (label) label.classList.toggle('checked', e.target.checked);
    });

    // Status "finished" -> isi tanggal hari ini kalau masih kosong
    formStatus.addEventListener('change', () => {
        if (formStatus.value === 'finished' && !formFinishedDate.value) {
            formFinishedDate.value = new Date().toISOString().split('T')[0];
        }
    });

    // ---------- Form tambah / edit ----------
    function resetForm() {
        movieForm.reset();
        formError.innerHTML = '';
        formWatchlistId.value = '';
        formRating.value = '';
        formStatus.value = 'watchlist';
        formReleaseYear.value = new Date().getFullYear();
        formAgeRating.value = 'PG-13';
        paintStars(0);
        genreSelector.querySelectorAll('input').forEach((cb) => {
            cb.checked = false;
            cb.closest('.genre-checkbox-label').classList.remove('checked');
        });
    }

    function fillForm(m) {
        resetForm();
        $('modalFormTitle').textContent = 'Edit Data Film';
        formWatchlistId.value = m.id;
        formTitle.value = m.title;
        formReleaseYear.value = m.releaseYear;

        // Age rating yang tidak ada di daftar (misal "SU") ditambahkan dulu
        const exists = Array.from(formAgeRating.options).some((o) => o.value === m.ageRating);
        if (!exists) {
            const opt = document.createElement('option');
            opt.value = m.ageRating;
            opt.textContent = m.ageRating;
            formAgeRating.appendChild(opt);
        }
        formAgeRating.value = m.ageRating;

        formStatus.value = m.status;
        formRating.value = m.rating || '';
        formFinishedDate.value = m.finishedDate || '';
        formNotes.value = m.notes || '';
        formPosterUrl.value = (m.posterUrl && m.posterUrl.startsWith('http')) ? m.posterUrl : '';
        paintStars(m.rating || 0);

        genreSelector.querySelectorAll('input').forEach((cb) => {
            cb.checked = m.genres.includes(cb.value);
            cb.closest('.genre-checkbox-label').classList.toggle('checked', cb.checked);
        });
    }

    $('btnNewMovie').addEventListener('click', () => {
        resetForm();
        $('modalFormTitle').textContent = 'Tambah Film Baru';
        openModal(formModal);
    });

    $('btnDetailEdit').addEventListener('click', () => {
        if (!currentMovie) return;
        closeModal(detailModal);
        fillForm(currentMovie);
        openModal(formModal);
    });

    $('btnDetailDelete').addEventListener('click', async () => {
        if (!currentMovie) return;
        if (!confirm('Apakah Anda yakin ingin menghapus "' + currentMovie.title + '" dari watchlist?')) return;
        try {
            await api('/api/movies/' + currentMovie.id, { method: 'DELETE' });
            closeAllModals();
            await loadMovies();
            flash('Film berhasil dihapus', 'success');
        } catch (err) {
            flash(err.message, 'error');
        }
    });

    movieForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        formError.innerHTML = '';

        const file = formPosterFile.files[0];
        if (file && file.size > 5 * 1024 * 1024) {
            showCallout(formError, 'Ukuran poster maksimal 5 MB', 'error');
            return;
        }

        const id = formWatchlistId.value;
        const payload = {
            title: formTitle.value.trim(),
            releaseYear: Number(formReleaseYear.value),
            ageRating: formAgeRating.value,
            genres: Array.from(genreSelector.querySelectorAll('input:checked')).map((cb) => cb.value),
            status: formStatus.value,
            rating: formRating.value ? Number(formRating.value) : null,
            notes: formNotes.value.trim() || null,
            finishedDate: formFinishedDate.value || null,
            posterUrl: formPosterUrl.value.trim() || null
        };

        btnSaveMovie.disabled = true;
        btnSaveMovie.textContent = 'Menyimpan...';

        let saved;
        try {
            saved = await api(id ? '/api/movies/' + id : '/api/movies', {
                method: id ? 'PUT' : 'POST',
                body: JSON.stringify(payload)
            });
        } catch (err) {
            showCallout(formError, err.message, 'error');
            btnSaveMovie.disabled = false;
            btnSaveMovie.textContent = 'Simpan Film';
            return;
        }

        // Film sudah tersimpan. Kalau ada file poster, kirim sebagai langkah kedua.
        let posterError = null;
        if (file) {
            try {
                const fd = new FormData();
                fd.append('file', file);
                await api('/api/movies/' + saved.id + '/poster', { method: 'POST', body: fd });
            } catch (err) {
                posterError = err.message;
            }
        }

        btnSaveMovie.disabled = false;
        btnSaveMovie.textContent = 'Simpan Film';
        closeAllModals();

        try {
            await loadMovies();
        } catch (err) {
            flash(err.message, 'error');
            return;
        }

        if (posterError) {
            flash('Film tersimpan, tapi poster gagal diunggah: ' + posterError, 'error');
        } else {
            flash(id ? 'Film berhasil diperbarui' : 'Film berhasil ditambahkan', 'success');
        }
    });

    // ---------- Logout ----------
    $('btnLogout').addEventListener('click', () => {
        Auth.clear();
        window.location.href = '/login.html';
    });

    init();
})();
