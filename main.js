// Muhammed Yağız — ortak site davranışları
(function () {
    // Kaydırınca header koyulaşır
    const onScroll = () => {
        const header = document.querySelector('.site-header');
        if (header) header.classList.toggle('scrolled', window.scrollY > 40);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });

    // Kaydırınca beliren öğeler (içerik yeniden çizildiğinde tekrar bağlanır)
    let io;
    function bindReveal() {
        const items = document.querySelectorAll('.reveal:not(.in)');
        if (!('IntersectionObserver' in window)) { items.forEach(el => el.classList.add('in')); return; }
        if (io) io.disconnect();
        io = new IntersectionObserver(entries => {
            entries.forEach(e => {
                if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
            });
        }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
        items.forEach(el => io.observe(el));
    }
    bindReveal();
    document.addEventListener('site:rendered', () => { bindReveal(); onScroll(); });

    // Ön okuma penceresi
    const closeModal = () => {
        const modal = document.getElementById('readerModal');
        if (!modal || !modal.classList.contains('open')) return;
        modal.classList.remove('open');
        document.body.style.overflow = '';
    };

    // Tıklamalar (olay yetkilendirme: yeniden çizimden etkilenmez)
    document.addEventListener('click', e => {
        const t = e.target;
        if (t.closest('.nav-toggle')) {
            const open = document.body.classList.toggle('nav-open');
            t.closest('.nav-toggle').setAttribute('aria-expanded', open);
            return;
        }
        if (t.closest('.main-nav a')) document.body.classList.remove('nav-open');
        if (t.closest('[data-top]')) { e.preventDefault(); window.scrollTo({ top: 0, behavior: 'smooth' }); }
        const opener = t.closest('[data-open-reader]');
        if (opener && window.openReader) window.openReader(opener.dataset.openReader);
        if (t.closest('.modal-close') || t.id === 'readerModal') closeModal();
    });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });

    // İletişim formu: e-posta uygulamasını hazır mesajla açar
    document.addEventListener('submit', e => {
        const form = e.target;
        if (form.id !== 'contactForm') return;
        e.preventDefault();
        const v = id => (form.querySelector('#' + id).value || '').trim();
        const body =
            'Ad Soyad: ' + v('name') + '\n' +
            'Kurum: ' + v('company') + '\n' +
            'E-posta: ' + v('email') + '\n' +
            'Konu: ' + v('topic') + '\n\n' + v('message');
        const subject = '[' + v('topic') + '] ' + v('subject');
        window.location.href = 'mailto:' + form.dataset.to +
            '?subject=' + encodeURIComponent(subject) +
            '&body=' + encodeURIComponent(body);
    });

    // 3D kitap: fare / parmak hareketine göre döner, bırakınca yerine oturur
    let bookStage = null, bookFrame = 0;
    function tiltBook(stage, x, y) {
        const r = stage.getBoundingClientRect();
        const dx = Math.max(-1, Math.min(1, (x - r.left) / r.width * 2 - 1));
        const dy = Math.max(-1, Math.min(1, (y - r.top) / r.height * 2 - 1));
        cancelAnimationFrame(bookFrame);
        bookFrame = requestAnimationFrame(() => {
            stage.style.setProperty('--ry', (28 + dx * 24).toFixed(1) + 'deg');
            stage.style.setProperty('--rx', (6 - dy * 12).toFixed(1) + 'deg');
            stage.style.setProperty('--shine', (35 - dx * 30).toFixed(0) + '%');
        });
    }
    function releaseBook() {
        if (!bookStage) return;
        cancelAnimationFrame(bookFrame);
        ['--ry', '--rx', '--shine'].forEach(p => bookStage.style.removeProperty(p));
        bookStage.classList.remove('is-tracking');
        bookStage = null;
    }
    // Tıklayınca kapak açılır ve kısa özet görünür, ikinci tıklamada kapanır
    function toggleBook(stage) {
        const open = !stage.classList.contains('is-open');
        if (open && bookStage === stage) releaseBook();
        stage.classList.toggle('is-open', open);
        stage.setAttribute('aria-expanded', open ? 'true' : 'false');
    }
    document.addEventListener('click', e => {
        const stage = e.target.closest && e.target.closest('.book-stage');
        if (stage) toggleBook(stage);
    });
    document.addEventListener('keydown', e => {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        const stage = e.target.closest && e.target.closest('.book-stage');
        if (stage) { e.preventDefault(); toggleBook(stage); }
    });
    document.addEventListener('pointermove', e => {
        const stage = e.target.closest && e.target.closest('.book-stage');
        if (!stage || stage.classList.contains('is-open')) { releaseBook(); return; }
        if (e.pointerType !== 'mouse') return; // dokunmatikte eğme yok, sadece dokunarak aç/kapa
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        if (bookStage !== stage) { releaseBook(); bookStage = stage; stage.classList.add('is-tracking'); }
        tiltBook(stage, e.clientX, e.clientY);
    }, { passive: true });
    document.documentElement.addEventListener('mouseleave', releaseBook);
    document.addEventListener('pointerup', e => { if (e.pointerType !== 'mouse') releaseBook(); });
    document.addEventListener('pointercancel', releaseBook);
    window.addEventListener('blur', releaseBook);
    // Gizli yönetim girişi: alt bilgideki slogana tıklanınca panel açılır.
    document.addEventListener('click', e => { if (e.target.closest('.footer-brand .motto')) location.href = 'yonetim-my2940.html'; });
})();
