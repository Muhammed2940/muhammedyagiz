// Sayfaları content.js içindeki verilerden oluşturur.
// İçerik düzenlemek için yönetim panelini kullanın.
(function () {
    const NAV = [
        ['about.html', 'Hakkımda', 'about'],
        ['ventures.html', 'Girişimler', 'ventures'],
        ['projects.html', 'Projeler', 'projects'],
        ['impact.html', 'Sosyal Etki', 'impact'],
        ['books.htm', 'Kitaplar', 'books'],
        ['blog.html', 'Yazılar', 'blog'],
    ];
    const CRUMB = { about: 'Hakkımda', ventures: 'Girişimler', projects: 'Projeler', impact: 'Sosyal Etki', books: 'Kitaplar', blog: 'Yazılar', contact: 'İletişim' };

    // ---------- yardımcılar ----------
    const esc = s => String(s == null ? '' : s)
        .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    // *metin* → vurgulu italik
    const rich = s => esc(s).replace(/\*(.+?)\*/g, '<em>$1</em>').replace(/\n/g, '<br>');
    const paras = s => String(s || '').split(/\n\s*\n|\n/).map(p => p.trim()).filter(Boolean).map(p => `<p>${rich(p)}</p>`).join('');
    const list = a => Array.isArray(a) ? a : [];

    // "Muhammed Yağız kimdir?" bölümü (ana sayfanın altı). Aynı HTML'i yönetim paneli
    // yayınlarken index.html içine de yazar; Google düz metni okur.
    // **kalın** ve *italik* desteklenir.
    const kimdirRich = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/\*(.+?)\*/g, '<em>$1</em>');
    function kimdirHtml(k) {
        k = k || {};
        const items = list(k.items).filter(i => i && (i.label || i.text));
        return '\n            <span class="eyebrow">' + esc(k.eyebrow) + '</span>' +
            '\n            <h2 id="kimdir-baslik">' + esc(k.title) + '</h2>' +
            '\n            <p class="lead">' + kimdirRich(k.intro) + '</p>' +
            (items.length ? '\n            <ul class="kimdir-liste">' + items.map(i => '\n                <li>' + (i.label ? '<strong>' + esc(i.label) + ':</strong> ' : '') + kimdirRich(i.text) + '</li>').join('') + '\n            </ul>' : '') +
            '\n            ';
    }
    const pad = i => String(i + 1).padStart(2, '0');
    const d = i => ['', ' d1', ' d2', ' d3'][i % 4];
    const slug = s => String(s || '').toLocaleLowerCase('tr').replace(/ı/g, 'i').replace(/ğ/g, 'g').replace(/ü/g, 'u').replace(/ş/g, 's').replace(/ö/g, 'o').replace(/ç/g, 'c').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    const waLink = (num, text) => 'https://wa.me/' + String(num || '').replace(/\D/g, '') + (text ? '?text=' + encodeURIComponent(text) : '');
    // ---------- iletişim kanalları ----------
    const isUrl = v => /^https?:\/\//i.test(v || '');
    const handle = v => String(v || '').trim().replace(/^@/, '');
    const PLATFORMS = {
        linkedin:  { name: 'LinkedIn',   icon: 'fa-brands fa-linkedin-in', url: v => 'https://www.linkedin.com/in/' + handle(v) },
        instagram: { name: 'Instagram',  icon: 'fa-brands fa-instagram',   url: v => 'https://www.instagram.com/' + handle(v) + '/' },
        whatsapp:  { name: 'WhatsApp',   icon: 'fa-brands fa-whatsapp',    url: v => waLink(v) },
        email:     { name: 'E-Posta',    icon: 'fa-regular fa-envelope',   url: v => 'mailto:' + String(v).trim(), self: true, showValue: true },
        phone:     { name: 'Telefon',    icon: 'fa-solid fa-phone',        url: v => 'tel:' + String(v).replace(/[^\d+]/g, ''), self: true, showValue: true },
        x:         { name: 'X (Twitter)', icon: 'fa-brands fa-x-twitter',  url: v => 'https://x.com/' + handle(v) },
        youtube:   { name: 'YouTube',    icon: 'fa-brands fa-youtube',     url: v => 'https://www.youtube.com/@' + handle(v) },
        facebook:  { name: 'Facebook',   icon: 'fa-brands fa-facebook-f',  url: v => 'https://www.facebook.com/' + handle(v) },
        tiktok:    { name: 'TikTok',     icon: 'fa-brands fa-tiktok',      url: v => 'https://www.tiktok.com/@' + handle(v) },
        threads:   { name: 'Threads',    icon: 'fa-brands fa-threads',     url: v => 'https://www.threads.net/@' + handle(v) },
        telegram:  { name: 'Telegram',   icon: 'fa-brands fa-telegram',    url: v => 'https://t.me/' + handle(v) },
        github:    { name: 'GitHub',     icon: 'fa-brands fa-github',      url: v => 'https://github.com/' + handle(v) },
        medium:    { name: 'Medium',     icon: 'fa-brands fa-medium',      url: v => 'https://medium.com/@' + handle(v) },
        website:   { name: 'Web Sitesi', icon: 'fa-solid fa-globe',        url: v => 'https://' + String(v).trim() },
        location:  { name: 'Adres',      icon: 'fa-solid fa-location-dot', url: v => 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(v), showValue: true },
        other:     { name: 'Bağlantı',   icon: 'fa-solid fa-link',         url: v => 'https://' + String(v).trim() },
    };
    const plat = c => PLATFORMS[c.type] || PLATFORMS.other;
    const chUrl = c => {
        const v = String(c.value || '').trim();
        if (!v) return '';
        if (isUrl(v) || /^(mailto|tel):/i.test(v)) return v;
        return plat(c).url(v);
    };
    const chName = c => c.label || plat(c).name;
    // Marka adları büyük harfe çevrilirken Türkçe İ kullanılmasın (LINKEDIN, TWITTER)
    const isBrand = c => !['email', 'phone', 'website', 'location', 'other'].includes(c.type);
    const chTarget = c => /^(mailto|tel):/i.test(chUrl(c)) ? '' : ' target="_blank" rel="noopener"';
    const channels = (C, flag) => list((C.contact || {}).channels).filter(c => chUrl(c) && (!flag || c[flag]));
    const firstOf = (C, type) => { const c = list((C.contact || {}).channels).find(x => x.type === type && String(x.value || '').trim()); return c ? String(c.value).trim() : ''; };
    const igUser = v => handle(String(v || '').replace(/^https?:\/\/(www\.)?instagram\.com\//i, '').replace(/[/?#].*$/, ''));
    const href = u => esc(u || '#');
    const ext = u => /^https?:/.test(u || '') ? ' target="_blank" rel="noopener"' : '';

    // ---------- ortak parçalar ----------
    function header(C, page) {
        const p = C.profile;
        const links = NAV.map(([h, t, k]) => `<a href="${h}"${k === page ? ' class="active"' : ''}>${t}</a>`).join('');
        return `<div class="container">
            <a href="index.html" class="brand" aria-label="Ana sayfa">
                <span class="brand-mark">${esc(p.initials)}</span>
                <span class="brand-text"><span class="brand-name">${esc(p.name)}</span><span class="brand-role">${esc(p.tagline)}</span></span>
            </a>
            <button class="nav-toggle" aria-label="Menüyü aç" aria-expanded="false"><span></span><span></span><span></span></button>
            <nav class="main-nav">${links}<a href="contact.html" class="nav-cta${page === 'contact' ? ' active' : ''}">İletişim</a></nav>
        </div>`;
    }

    function footer(C) {
        const p = C.profile;
        const featured = list(C.books).find(b => b.featuredOnHome) || list(C.books)[0];
        return `<div class="container">
            <div class="footer-grid">
                <div class="footer-brand">
                    <a href="index.html" class="brand"><span class="brand-mark">${esc(p.initials)}</span>
                    <span class="brand-text"><span class="brand-name">${esc(p.name)}</span><span class="brand-role">${esc(p.tagline)}</span></span></a>
                    <p>${esc(p.footerText)}</p>
                    <p class="motto">${esc(p.motto)}</p>
                </div>
                <div><h4>Keşfet</h4><ul>
                    <li><a href="about.html">Hakkımda</a></li><li><a href="ventures.html">Girişimler</a></li>
                    <li><a href="projects.html">Projeler</a></li><li><a href="impact.html">Sosyal Etki</a></li></ul></div>
                <div><h4>Yayınlar</h4><ul>
                    <li><a href="books.htm">Kitaplar</a></li><li><a href="blog.html">Yazılar & Basın</a></li>
                    ${featured ? `<li><a href="books.htm#${esc(featured.id || slug(featured.title))}">${esc(featured.title)}</a></li>` : ''}</ul></div>
                <div><h4>İletişim</h4><ul>
                    ${firstOf(C, 'email') ? `<li><a href="mailto:${esc(firstOf(C, 'email'))}">${esc(firstOf(C, 'email'))}</a></li>` : ''}<li><a href="contact.html">Görüşme Talebi</a></li></ul>
                    <div class="socials">
                        ${channels(C, 'inFooter').map(c => `<a href="${href(chUrl(c))}"${chTarget(c)} aria-label="${esc(chName(c))}" title="${esc(chName(c))}"><i class="${plat(c).icon}"></i></a>`).join('')}
                    </div>
                </div>
            </div>
            <div class="footer-bottom">
                <p>&copy; ${new Date().getFullYear()} ${esc(p.name)}. Tüm hakları saklıdır.</p>
                <p><a href="#" data-top>Yukarı Dön ↑</a></p>
            </div>
        </div>`;
    }

    const WATERMARK_PAGES = ['about', 'ventures', 'projects', 'impact', 'books', 'blog'];
    function pageHero(C, key) {
        const h = (C.pages || {})[key] || {};
        const wm = WATERMARK_PAGES.includes(key) ? `<span class="page-hero-watermark" aria-hidden="true">${esc((C.profile || {}).name || 'Muhammed Yağız')}</span>` : '';
        return `<section class="page-hero">${wm}<div class="container">
            <div class="breadcrumb"><a href="index.html">Ana Sayfa</a><span>/</span>${CRUMB[key]}</div>
            <span class="eyebrow">${esc(h.eyebrow)}</span>
            <h1>${rich(h.title)}</h1>
            <p class="lead">${rich(h.lead)}</p>
        </div></section>`;
    }

    function cta(C) {
        const c = C.cta || {}, p = C.profile;
        return `<section class="cta-band"><div class="container">
            <div class="reveal"><span class="eyebrow">${esc(c.eyebrow)}</span><h2>${rich(c.title)}</h2><p>${rich(c.text)}</p></div>
            <div class="hero-actions reveal d1">
                <a href="contact.html" class="btn btn-primary">${esc(c.button)} <span class="arrow">&rarr;</span></a>
                ${channels(C, 'inCta').map(c => `<a href="${href(chUrl(c))}"${chTarget(c)} class="btn btn-ghost"${isBrand(c) ? ' lang="en"' : ''}><i class="${plat(c).icon}"></i> ${esc(chName(c))}</a>`).join('')}
            </div>
        </div></section>`;
    }

    function sectionHead(eyebrow, title, right) {
        return `<div class="section-head"><div class="reveal"><span class="eyebrow">${esc(eyebrow)}</span><h2>${rich(title)}</h2></div>${right || ''}</div>`;
    }

    // ---------- kartlar ----------
    function ventureCard(v, i) {
        const id = slug(v.name);
        const logo = v.logo ? `<img src="${esc(v.logo)}" alt="${esc(v.name)}">` : esc(v.initials);
        return `<article class="venture reveal${d(i % 2)}" id="${id}">
            <div class="venture-top"><div class="venture-logo">${logo}</div><span class="venture-role">${esc(v.role)}</span></div>
            <span class="venture-sector">${esc(v.sector)}</span>
            <h3>${esc(v.name)}</h3>
            <p>${rich(v.text)}</p>
            ${v.url ? `<div class="venture-foot"><a href="${href(v.url)}"${ext(v.url)} class="text-link">Web Sitesini Ziyaret Et &rarr;</a></div>` : ''}
        </article>`;
    }

    function impactCard(it, i) {
        const teams = list(it.teams).length ? `<div class="team-chips">${list(it.teams).map(t => `<div class="team-chip"><strong>${esc(t.name)}</strong><span>${esc(t.area)}</span></div>`).join('')}</div>` : '';
        const foot = (it.metric ? `<div class="metric">${esc(it.metric)}</div>` : '') + (it.role ? `<div class="role-line"><b>Rolüm:</b> ${esc(it.role)}</div>` : '');
        const head = `<span class="tag">${esc(it.tag)}</span><h3>${esc(it.title)}</h3>${it.subtitle ? `<span class="sub">${esc(it.subtitle)}</span>` : ''}`;
        if (it.wide) {
            return `<article class="impact-card wide reveal"><div>${head}</div><div>${paras(it.text)}${teams}${foot}</div></article>`;
        }
        return `<article class="impact-card reveal${d(i)}">${head}${paras(it.text)}${teams}${foot}</article>`;
    }

    function bookCover(b) {
        if (b.coverType === 'image' && b.cover) return `<img src="${esc(b.cover)}" alt="${esc(b.title)} kapak">`;
        const cls = 'cover-' + (b.coverColor || 'a');
        if (b.coverType === 'volumes') {
            return `<div class="volumes">${['I', 'II', 'III'].map(n => `<div class="cover-placeholder ${cls}"><span class="a">Cilt</span><span class="t">${n}</span><span class="s">${esc(b.coverNote)}</span></div>`).join('')}</div>`;
        }
        return `<div class="cover-placeholder ${cls}"><span class="a">${esc(C.profile.name)}</span><span class="t">${esc(b.title)}</span><span class="s">${esc(b.coverNote)}</span></div>`;
    }

    // ---------- sayfalar ----------
    const PAGES = {
        home(C) {
            const h = C.home, p = C.profile;
            const roles = list(h.heroRoles).map(r => `<div><span>${esc(r.label)}</span><strong>${esc(r.name)}</strong></div>`).join('');
            const stats = list(h.stats).map((s, i) => `<div class="stat reveal${d(i % 3)}"><span class="stat-number">${esc(s.number)}${s.suffix ? `<sup>${esc(s.suffix)}</sup>` : ''}</span><span class="stat-label">${esc(s.label)}</span></div>`).join('');
            const pillars = list(h.pillars).map((x, i) => `<div class="pillar reveal${d(i)}"><span class="num">${pad(i)}</span><h3>${esc(x.title)}</h3><p>${rich(x.text)}</p>${x.link ? `<a href="${href(x.link)}" class="text-link">${esc(x.linkText)} &rarr;</a>` : ''}</div>`).join('');
            const vents = list(C.ventures).filter(v => v.showOnHome).map((v, i) => `<a href="ventures.html#${slug(v.name)}" class="venture-row reveal"><span class="idx">${pad(i)}</span><h3>${esc(v.name)}</h3><span class="role">${esc(v.role)}</span><p>${esc(v.shortText || v.text)}</p><span class="go">&rarr;</span></a>`).join('');
            const b = list(C.books).find(x => x.featuredOnHome);
            const imp = [];
            list(C.impact).forEach(ch => list(ch.items).forEach(it => { if (it.showOnHome) imp.push(it); }));
            const impHtml = imp.map((it, i) => `<div class="impact-card reveal${d(i)}"><span class="tag">${esc(it.tag)}</span><h3>${esc(it.homeTitle || it.title)}</h3><p>${rich(it.homeText || it.text)}</p>${(it.homeMetric || it.metric) ? `<div class="metric">${esc(it.homeMetric || it.metric)}</div>` : ''}</div>`).join('');

            return `
            <section class="hero"><div class="container">
                <div class="hero-text">
                    <span class="eyebrow reveal">${esc(h.eyebrow)}</span>
                    <h1 class="reveal d1">${rich(h.title)}</h1>
                    <p class="lead reveal d2">${rich(h.lead)}</p>
                    <div class="hero-actions reveal d3">
                        <a href="ventures.html" class="btn btn-primary">${esc(h.primaryButton)} <span class="arrow">&rarr;</span></a>
                        <a href="contact.html" class="btn btn-ghost">${esc(h.secondaryButton)}</a>
                    </div>
                    ${roles ? `<div class="hero-roles reveal d3">${roles}</div>` : ''}
                </div>
                <figure class="hero-portrait reveal d2">
                    <div class="frame"><img src="${esc(h.heroImage)}" alt="${esc(p.name)}"></div>
                    ${h.badgeNumber ? `<div class="hero-badge"><strong>${esc(h.badgeNumber)}</strong><span>${esc(h.badgeText)}</span></div>` : ''}
                </figure>
            </div><div class="scroll-hint">Keşfet</div></section>

            ${stats ? `<section class="stats"><div class="container"><div class="stats-grid" style="--stat-cols:${Math.min(list(h.stats).length, 6)}">${stats}</div></div></section>` : ''}

            ${h.quote ? `<section class="section statement"><div class="container">
                <span class="eyebrow center reveal">${esc(h.quoteLabel)}</span>
                <blockquote class="reveal d1">“${rich(h.quote)}”</blockquote>
                <cite class="reveal d2">— ${esc(p.name)}</cite>
            </div></section>` : ''}

            ${pillars ? `<section class="section paper" style="padding-top:6rem"><div class="container">
                ${sectionHead(h.pillarsEyebrow, h.pillarsTitle, `<p class="reveal d1">${rich(h.pillarsText)}</p>`)}
                <div class="pillars">${pillars}</div>
            </div></section>` : ''}

            ${vents ? `<section class="section dark"><div class="container">
                ${sectionHead(h.venturesEyebrow, h.venturesTitle, `<a href="ventures.html" class="btn btn-ghost reveal d1">Tümünü Gör <span class="arrow">&rarr;</span></a>`)}
                <div class="venture-list">${vents}</div>
            </div></section>` : ''}

            ${b ? `<section class="section feature-book" style="background:#121826;color:var(--text-on-dark)"><div class="container">
                <div class="book-stage reveal" role="button" tabindex="0" aria-expanded="false" aria-label="${esc(b.title)}: özeti açmak için tıklayın">
                    <div class="book-glow"></div>
                    <div class="book-float"><div class="book">
                        <div class="b-cover">
                            <div class="b-cover-out">${b.cover ? `<img src="${esc(b.cover)}" alt="${esc(b.title)} kapak">` : bookCover(b)}<i class="b-sheen"></i></div>
                            <div class="b-cover-in"></div>
                        </div>
                        <div class="b-page"><em>Kısa Özet</em><span>${esc(b.title)}</span><p>${rich(b.summary || b.homeText || b.description)}</p><small>Kapatmak için tekrar dokunun</small></div>
                        <div class="b-spine"><span>${esc(b.title)}</span></div>
                        <div class="b-edge b-edge-r"></div>
                        <div class="b-edge b-edge-t"></div>
                        <div class="b-edge b-edge-b"></div>
                        <div class="b-back"></div>
                    </div></div>
                    <div class="book-shadow"></div>
                </div>
                <div class="reveal d1">
                    <span class="eyebrow">Yayınlanmış Eser</span>
                    <h2>${esc(b.title)}</h2>
                    ${b.subtitle ? `<p class="tagline">${esc(b.subtitle)}</p>` : ''}
                    <p>${rich(b.homeText || b.description)}</p>
                    ${list(b.highlights).length ? `<div class="book-meta">${list(b.highlights).map(m => `<div><span>${esc(m.label)}</span><strong>${esc(m.value)}</strong></div>`).join('')}</div>` : ''}
                    <div class="hero-actions"><a href="books.htm#${esc(b.id || slug(b.title))}" class="btn btn-primary">Kitabı İncele & Satın Al <span class="arrow">&rarr;</span></a></div>
                </div>
            </div></section>` : ''}

            ${impHtml ? `<section class="section"><div class="container">
                ${sectionHead(h.impactEyebrow, h.impactTitle, `<a href="impact.html" class="btn btn-outline reveal d1">Tüm Projeler <span class="arrow">&rarr;</span></a>`)}
                <div class="impact-grid">${impHtml}</div>
            </div></section>` : ''}

            ${list(h.partners).length ? `<section class="logos"><div class="container"><p>${esc(h.partnersTitle)}</p>
                <div class="logos-row">${list(h.partners).map(x => `<span>${esc(x)}</span>`).join('')}</div></div></section>` : ''}
            ${cta(C)}`;
        },

        about(C) {
            const a = C.about, p = C.profile;
            const values = list(a.values).map((v, i) => `<div class="value reveal${d(i)}"><span class="num">${pad(i)} — ${esc(v.label)}</span><h3>${esc(v.title)}</h3><p>${rich(v.text)}</p></div>`).join('');
            const tl = list(a.timeline).map(t => `<div class="tl-item reveal"><div class="tl-year">${esc(t.years)}</div><div class="tl-body"><h3>${esc(t.title)}</h3><span class="tl-role">${esc(t.role)}</span>${paras(t.text)}</div></div>`).join('');
            return pageHero(C, 'about') + `
            <section class="section about-intro"><div class="container">
                <figure class="about-photo reveal"><img src="${esc(a.photo)}" alt="${esc(p.name)}"><figcaption><span>${esc(p.name)}</span><span>${esc(a.photoCaption)}</span></figcaption></figure>
                <div class="about-text reveal d1">
                    <span class="eyebrow">${esc(a.storyEyebrow)}</span>
                    <h2>${rich(a.storyTitle)}</h2>
                    ${paras(a.story)}
                    <p class="signature">${esc(p.name)}</p>
                </div>
            </div></section>
            ${values ? `<section class="section dark"><div class="container">${sectionHead(a.valuesEyebrow, a.valuesTitle)}<div class="values">${values}</div></div></section>` : ''}
            ${tl ? `<section class="section"><div class="container">${sectionHead(a.timelineEyebrow, a.timelineTitle, `<p class="reveal d1">${rich(a.timelineText)}</p>`)}<div class="timeline">${tl}</div></div></section>` : ''}
            ${cta(C)}`;
        },

        ventures(C) {
            return pageHero(C, 'ventures') + `<section class="section"><div class="container"><div class="venture-grid">${list(C.ventures).map(ventureCard).join('')}</div></div></section>` + cta(C);
        },

        projects(C) {
            const items = list(C.projects).map((x, i) => {
                const st = `<span class="status${x.statusType === 'dev' ? ' dev' : x.statusType === 'private' ? ' private' : ''}">${esc(x.status)}</span>`;
                if (x.featured) return `<article class="project featured reveal"><div><span class="cat">Öne Çıkan · ${esc(x.category)}</span><h3>${esc(x.title)}</h3>${x.subtitle ? `<span class="sub" style="color:var(--muted-on-dark)">${esc(x.subtitle)}</span>` : ''}</div><div><p>${rich(x.text)}</p>${st}</div></article>`;
                return `<article class="project reveal${d(i % 3)}"><span class="cat">${esc(x.category)}</span><h3>${esc(x.title)}</h3>${x.subtitle ? `<span class="sub">${esc(x.subtitle)}</span>` : ''}<p>${rich(x.text)}</p>${st}</article>`;
            }).join('');
            return pageHero(C, 'projects') + `<section class="section"><div class="container"><div class="project-grid">${items}</div></div></section>` + cta(C);
        },

        impact(C) {
            const chapters = list(C.impact).map((ch, ci) => `
                <section class="section${ci % 2 ? ' stone' : ''}"><div class="container">
                    <div class="chapter reveal"><span class="num">${pad(ci)}</span><h2>${esc(ch.title)}</h2></div>
                    <div class="impact-grid">${list(ch.items).map(impactCard).join('')}</div>
                </div></section>`).join('');
            return pageHero(C, 'impact') + chapters + cta(C);
        },

        books(C) {
            const p = C.profile;
            const items = list(C.books).map(b => {
                const specs = list(b.specs).length ? `<dl class="spec">${list(b.specs).map(s => `<div><dt>${esc(s.label)}</dt><dd>${esc(s.value)}</dd></div>`).join('')}</dl>` : '';
                const price = b.price ? `<div class="price"><span class="now">${esc(b.price)}</span>${b.oldPrice ? `<span class="old">${esc(b.oldPrice)}</span>` : ''}${b.discount ? `<span class="off">${esc(b.discount)}</span>` : ''}</div>` : '';
                const buyMsg = `Merhaba, ${b.title} kitabını satın almak istiyorum.`;
                const actions = [
                    hasReader(b) ? `<button class="btn btn-dark" data-open-reader="${esc(b.id || slug(b.title))}">Ön Okuma <span class="arrow">&rarr;</span></button>` : '',
                    b.sellOnWhatsapp && firstOf(C, 'whatsapp') ? `<a href="${href(waLink(firstOf(C, 'whatsapp'), buyMsg))}" target="_blank" rel="noopener" class="btn btn-primary"><i class="fa-brands fa-whatsapp"></i> WhatsApp ile Satın Al</a>` : '',
                    b.sellOnInstagram && firstOf(C, 'instagram') ? `<a href="https://ig.me/m/${esc(igUser(firstOf(C, 'instagram')))}" target="_blank" rel="noopener" class="btn btn-outline"><i class="fa-brands fa-instagram"></i> Instagram ile Satın Al</a>` : '',
                ].join('');
                return `<article class="book-item" id="${esc(b.id || slug(b.title))}">
                    <div class="book-cover-wrap reveal">${bookCover(b)}</div>
                    <div class="book-info reveal d1">
                        <span class="badge ${b.status === 'live' ? 'live' : b.status === 'soon' ? 'soon' : 'writing'}">${esc(b.statusLabel)}</span>
                        <h2>${esc(b.title)}</h2>
                        ${b.subtitle ? `<span class="book-sub">${esc(b.subtitle)}</span>` : ''}
                        ${paras(b.description)}
                        ${specs}${price}
                        ${actions ? `<div class="book-actions">${actions}</div>` : ''}
                    </div>
                </article>`;
            }).join('');
            return pageHero(C, 'books') + `<section class="section"><div class="container">${items}</div></section>` + cta(C);
        },

        blog(C) {
            const posts = list(C.blog);
            const link = x => x.link ? `<a href="${href(x.link)}"${ext(x.link)} class="text-link">${esc(x.linkText || 'Devamını Oku')} &rarr;</a>` : '<span></span>';
            const meta = x => `<div class="post-meta"><span class="src">${esc(x.source)}</span>${x.date ? `<span class="dot"></span><span>${esc(x.date)}</span>` : ''}${x.featured && x.readTime ? `<span class="dot"></span><span>${esc(x.readTime)}</span>` : ''}</div>`;
            const feat = posts.filter(x => x.featured).map(x => `<article class="post-feature reveal">
                <div class="visual">${x.image ? `<img src="${esc(x.image)}" alt="">` : ''}</div>
                <div class="content">${meta(x)}<h2>${esc(x.title)}</h2>${paras(x.text)}<div>${link(x)}</div></div></article>`).join('');
            const rest = posts.filter(x => !x.featured).map((x, i) => `<article class="post reveal${d(i % 2)}">${meta(x)}<h2>${esc(x.title)}</h2>${paras(x.text)}<div class="post-foot">${link(x)}<span class="time">${esc(x.readTime)}</span></div></article>`).join('');
            return pageHero(C, 'blog') + `<section class="section"><div class="container">${feat}${rest ? `<div class="post-grid">${rest}</div>` : ''}</div></section>` + cta(C);
        },

        contact(C) {
            const c = C.contact, p = C.profile;
            const ch = (url, icon, title, sub, blank) => `<a href="${href(url)}"${blank ? ' target="_blank" rel="noopener"' : ''} class="channel"><span class="ico"><i class="${icon}"></i></span><span><strong>${title}</strong><small>${esc(sub)}</small></span><span class="go">&rarr;</span></a>`;
            const topics = list(c.topics);
            return pageHero(C, 'contact') + `
            <section class="section"><div class="container contact-wrap">
                <div class="contact-side reveal">
                    <span class="eyebrow">${esc(c.eyebrow)}</span>
                    <h2>${rich(c.title)}</h2>
                    <p>${rich(c.text)}</p>
                    <div class="channels">
                        ${channels(C, 'onContact').map(x => ch(chUrl(x), plat(x).icon, esc(chName(x)), x.desc || (plat(x).showValue ? x.value : ''), !chTarget(x) ? false : true)).join('')}
                    </div>
                    ${topics.length ? `<div class="topics"><h4>Görüşme Konuları</h4><ul>${topics.map(t => `<li>${esc(t)}</li>`).join('')}</ul></div>` : ''}
                </div>
                <div class="form-card reveal d1">
                    <h3>${esc(c.formTitle)}</h3>
                    <p>${esc(c.formText)}</p>
                    <form id="contactForm" data-to="${esc(firstOf(C, 'email'))}">
                        <div class="form-row">
                            <div class="field"><label for="name">Ad Soyad *</label><input type="text" id="name" required placeholder="Örn: Ahmet Yılmaz"></div>
                            <div class="field"><label for="company">Kurum / Şirket</label><input type="text" id="company" placeholder="Örn: ABC Holding"></div>
                        </div>
                        <div class="form-row">
                            <div class="field"><label for="email">E-Posta *</label><input type="email" id="email" required placeholder="ad@sirket.com"></div>
                            <div class="field"><label for="topic">Talep Türü *</label><select id="topic" required>${topics.concat(['Diğer']).map(t => `<option>${esc(t)}</option>`).join('')}</select></div>
                        </div>
                        <div class="field"><label for="subject">Konu *</label><input type="text" id="subject" required placeholder="Kısaca konunuz"></div>
                        <div class="field"><label for="message">Mesajınız *</label><textarea id="message" rows="6" required placeholder="Talebinizi ayrıntılı olarak yazabilirsiniz..."></textarea></div>
                        <button type="submit" class="btn btn-dark">Mesajı Gönder <span class="arrow">&rarr;</span></button>
                    </form>
                </div>
            </div></section>`;
        },
    };

    let C;
    // ---------- ön okuma ----------
    const hasReader = b => {
        const r = b.preview || {};
        return !!b.hasPreview && (r.type === 'pdf' ? !!r.pdf : list(r.sections).some(x => (x.text || '').trim() || (x.title || '').trim()));
    };
    // **kalın**, *vurgulu*
    const readerInline = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/\*(.+?)\*/g, '<em>$1</em>');
    // Satır başı işaretleri:  > ortalı alıntı · | alıntı kutusu · *** ayraç
    function readerText(text) {
        const out = [];
        let box = [];
        const flush = () => { if (box.length) { out.push(`<div class="quote">${box.map(l => `<p>${readerInline(l)}</p>`).join('')}</div>`); box = []; } };
        String(text || '').split(/\n/).map(l => l.trim()).forEach(l => {
            if (/^\|/.test(l)) { const v = l.replace(/^\|\s*/, ''); if (v) box.push(v); return; }
            if (!l) return; // boş satır: paragraf arası (alıntı kutusunu bölmez)
            flush();
            if (/^(\*\*\*|◆.*)$/.test(l)) out.push('<div class="sep">◆ ◆ ◆</div>');
            else if (/^>/.test(l)) out.push(`<p class="pull">${readerInline(l.replace(/^>\s*/, ''))}</p>`);
            else out.push(`<p>${readerInline(l)}</p>`);
        });
        flush();
        return out.join('');
    }
    function readerBody(b, p) {
        const r = b.preview || {};
        if (r.type === 'pdf') {
            return `<div class="reader-pdf"><iframe src="${esc(r.pdf)}#view=FitH" title="${esc(b.title)} ön okuma"></iframe>
                <div class="reader-pdf-fallback"><p>PDF bu cihazda pencere içinde açılamıyorsa:</p><a href="${esc(r.pdf)}" target="_blank" rel="noopener" class="btn btn-dark">PDF'i Aç <span class="arrow">&rarr;</span></a></div></div>`;
        }
        const imprint = list(r.imprint).filter(x => x.label || x.value);
        const imp = imprint.length || r.imprintNote ? `<div class="imprint">${imprint.map(x => `<div${(String(x.label) + String(x.value)).length > 40 ? ' class="full"' : ''}><strong>${esc(x.label)}${x.label ? ':' : ''}</strong> ${esc(x.value)}</div>`).join('')}${r.imprintNote ? `<div class="full"><em>${esc(r.imprintNote)}</em></div>` : ''}</div>` : '';
        const secs = list(r.sections).map(x => `${x.title ? `<h3>${esc(x.title)}</h3>` : ''}${readerText(x.text)}${x.pageNote ? `<p class="pg">${esc(x.pageNote)}</p>` : ''}`).join('<div class="sep">◆ ◆ ◆</div>');
        const buy = b.sellOnWhatsapp && firstOf(C, 'whatsapp') ? `<p class="reader-buy"><a href="${href(waLink(firstOf(C, 'whatsapp'), `Merhaba, ${b.title} kitabını satın almak istiyorum.`))}" target="_blank" rel="noopener" class="btn btn-primary">Kitabı Satın Al <span class="arrow">&rarr;</span></a></p>` : '';
        return `<div class="reader">
            <h2>${esc(r.title || b.title)}</h2>
            ${r.byline ? `<p class="by">${esc(r.byline)}</p>` : ''}
            ${imp}${secs}
            ${r.endNote ? `<div class="sep">◆ ◆ ◆</div><p class="pg" style="text-align:center">${esc(r.endNote)}</p>` : ''}
            ${buy}
        </div>`;
    }
    function readers(C) {
        const books = list(C.books).filter(hasReader);
        if (!books.length) return '';
        return `<div class="modal" id="readerModal" role="dialog" aria-modal="true" aria-labelledby="readerTitle">
            <div class="modal-window">
                ${books.map(b => `<div class="reader-pane" data-reader="${esc(b.id || slug(b.title))}" hidden>
                    <div class="modal-head">
                        <h3>${esc(b.title)} — Ön Okuma</h3>
                        <button class="modal-close" aria-label="Kapat">&times;</button>
                    </div>
                    <div class="modal-body">${readerBody(b, C.profile)}</div>
                </div>`).join('')}
            </div>
        </div>`;
    }

    function render(content, isPreview) {
        C = content;
        const page = document.body.dataset.page;
        const h = document.getElementById('siteHeader');
        const f = document.getElementById('siteFooter');
        const m = document.getElementById('app');
        if (!C || !PAGES[page]) {
            if (m) m.innerHTML = '<p style="padding:10rem 2rem;text-align:center">İçerik yüklenemedi (content.js).</p>';
            return;
        }
        if (h) h.innerHTML = header(C, page);
        if (f) f.innerHTML = footer(C);
        if (m) m.innerHTML = PAGES[page](C);
        const kb = document.getElementById('kimdirIcerik');
        if (kb && C.home && C.home.kimdir) { kb.innerHTML = kimdirHtml(C.home.kimdir); document.getElementById('kimdir').hidden = !C.home.kimdir.title; }
        if (page === 'books') {
            let host = document.getElementById('readerHost');
            if (!host) { host = document.createElement('div'); host.id = 'readerHost'; document.body.appendChild(host); }
            const was = host.querySelector('.modal.open .reader-pane:not([hidden])');
            const wasId = was && was.dataset.reader;
            const wasTop = was ? was.querySelector('.modal-body').scrollTop : 0;
            host.innerHTML = readers(C);
            if (wasId) openReader(wasId, wasTop);
        }
        const p = C.profile;
        document.title = page === 'home' ? `${p.name} | ${p.tagline}` : `${CRUMB[page]} | ${p.name}`;
        if (isPreview) document.querySelectorAll('.reveal').forEach(el => el.classList.add('in'));
        document.dispatchEvent(new Event('site:rendered'));
    }

    render(window.SITE_CONTENT);

    // Admin paneli önizlemesi: taslak içeriği alıp yeniden çizer
    // Ön okuma penceresini açar (main.js ve admin önizlemesi kullanır)
    function openReader(id, top) {
        const modal = document.getElementById('readerModal');
        if (!modal) return false;
        let found = false;
        modal.querySelectorAll('.reader-pane').forEach(p => { const on = p.dataset.reader === id; p.hidden = !on; if (on) found = true; });
        if (!found) return false;
        modal.classList.add('open');
        const body = modal.querySelector('.reader-pane:not([hidden]) .modal-body');
        if (body) body.scrollTop = top || 0;
        document.body.style.overflow = 'hidden';
        return true;
    }
    window.openReader = openReader;

    window.addEventListener('message', e => {
        const msg = e.data;
        if (msg && msg.type === 'open-reader') { openReader(msg.id); return; }
        if (!msg || msg.type !== 'site-preview') return;
        const y = window.scrollY;
        render(msg.content, true);
        window.scrollTo(0, y);
    });
    if (window.parent !== window) {
        try { window.parent.postMessage({ type: 'site-ready', page: document.body.dataset.page }, '*'); } catch (e) {}
    }
})();
