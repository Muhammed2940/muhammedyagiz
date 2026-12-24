// Yönetim paneli: content.js dosyasını düzenler ve kaydeder.
(function () {
    'use strict';
    const $ = (s, r = document) => r.querySelector(s);
    const clone = o => JSON.parse(JSON.stringify(o));
    const DRAFT_KEY = 'my-admin-draft-v1';

    if (!window.SITE_CONTENT) {
        document.body.innerHTML = '<p style="padding:3rem;font-family:sans-serif">content.js bulunamadı. Yönetim paneli dosyasını sitenin klasöründen açın.</p>';
        return;
    }

    let original = clone(window.SITE_CONTENT);
    let data = clone(original);
    let dirty = false;
    let dirHandle = null;
    let current = 'profile';
    const openState = {};

    // ---------------------------------------------------------------
    //  ŞEMA — hangi bölümde hangi alanların düzenleneceği
    // ---------------------------------------------------------------
    const RICH = '<code>*kelime*</code> yazarsanız o kısım altın renkli italik görünür.';
    const T = (k, l, h) => ({ k, t: 'text', l, h });
    const TA = (k, l, h, rows) => ({ k, t: 'textarea', l, h, rows });
    const IMG = (k, l, h) => ({ k, t: 'image', l, h });
    const PDF = (k, l, h) => ({ k, t: 'image', l, h, accept: 'application/pdf,.pdf', folder: 'pdf', placeholder: 'pdf/dosya-adi.pdf' });
    const READER_HELP = 'Paragrafları boş bir satırla ayırın (her satır ayrı paragraf olur). Satır başı işaretleri: <code>&gt; metin</code> ortalı altın alıntı · <code>| metin</code> çerçeveli alıntı kutusu (art arda satırlar tek kutuda) · <code>***</code> ayraç (◆ ◆ ◆). Satır içinde: <code>**kalın**</code>, <code>*altın italik*</code>.';
    const CK = (k, l) => ({ k, t: 'check', l });
    const ROW = (...fields) => ({ t: 'row', fields });
    const GROUP = (l, fields, k) => ({ t: 'group', l, fields, k });

    const CHANNEL_TYPES = [['linkedin', 'LinkedIn'], ['instagram', 'Instagram'], ['whatsapp', 'WhatsApp'], ['email', 'E-posta'], ['phone', 'Telefon'], ['x', 'X (Twitter)'], ['youtube', 'YouTube'], ['facebook', 'Facebook'], ['tiktok', 'TikTok'], ['threads', 'Threads'], ['telegram', 'Telegram'], ['github', 'GitHub'], ['medium', 'Medium'], ['website', 'Web sitesi'], ['location', 'Adres / Konum'], ['other', 'Diğer bağlantı']];
    function newPreview() { return { type: 'text', title: '', byline: '', imprint: [], imprintNote: '', sections: [], endNote: '', pdf: '' }; }

    const SECTIONS = [
        { grp: 'Genel' },
        {
            id: 'profile', label: 'Genel Bilgiler', icon: 'fa-solid fa-id-card', page: 'index.html', root: 'profile',
            help: 'Bu bilgiler tüm sayfalarda (menü ve alt bilgi) kullanılır. E-posta, telefon ve sosyal medya hesapları “İletişim” bölümündedir.',
            fields: [
                GROUP('Kimlik', [ROW(T('name', 'Ad Soyad'), T('initials', 'Logo harfleri', 'Sol üstteki kutuda görünür, örn. MY')), T('tagline', 'Unvan satırı', 'İsmin altında görünür')]),
                GROUP('Alt Bilgi', [TA('footerText', 'Kısa tanıtım'), T('motto', 'Slogan')]),
            ],
        },
        {
            id: 'pages', label: 'Sayfa Başlıkları', icon: 'fa-solid fa-heading', page: 'about.html', root: '',
            help: 'Her alt sayfanın üstündeki koyu başlık alanı ve sayfaların altındaki "Birlikte Çalışalım" bandı. ' + RICH,
            fields: [
                GROUP('“Birlikte Çalışalım” Bandı (tüm sayfaların altı)', [T('eyebrow', 'Üst etiket'), TA('title', 'Başlık', '', 2), TA('text', 'Açıklama', '', 2), T('button', 'Buton yazısı')], 'cta'),
                ...[['about', 'Hakkımda'], ['ventures', 'Girişimler'], ['projects', 'Projeler'], ['impact', 'Sosyal Etki'], ['books', 'Kitaplar'], ['blog', 'Yazılar'], ['contact', 'İletişim']]
                    .map(([k, l]) => ({ t: 'group', k: 'pages', sub: k, l: l + ' sayfası', page: k === 'books' ? 'books.htm' : k + '.html', fields: [T('eyebrow', 'Üst etiket'), TA('title', 'Başlık', '', 2), TA('lead', 'Açıklama', '', 2)] })),
            ],
        },
        { grp: 'Sayfalar' },
        {
            id: 'home', label: 'Ana Sayfa', icon: 'fa-solid fa-house', page: 'index.html', root: 'home',
            help: 'Ana sayfadaki girişim listesi, kitap ve sosyal etki kartları ilgili bölümlerdeki “Ana sayfada göster” seçenekleriyle belirlenir. ' + RICH,
            fields: [
                GROUP('Karşılama Alanı', [
                    T('eyebrow', 'Üst etiket'),
                    TA('title', 'Ana başlık', 'Örn: Değer üreten *kurumlar* inşa ediyorum.', 2),
                    TA('lead', 'Açıklama', '', 3),
                    ROW(T('primaryButton', 'Ana buton yazısı'), T('secondaryButton', 'İkinci buton yazısı')),
                    IMG('heroImage', 'Portre fotoğrafı', 'Dikey/kare fotoğraflar en iyi sonucu verir'),
                    ROW(T('badgeNumber', 'Fotoğraf kartı: rakam', 'Boş bırakılırsa kart gizlenir'), T('badgeText', 'Fotoğraf kartı: açıklama')),
                    { k: 'heroRoles', t: 'list', l: 'Başlık altındaki roller', title: 'name', max: 4, item: { label: '', name: '' }, fields: [ROW(T('label', 'Rol'), T('name', 'Kurum'))] },
                ]),
                GROUP('Rakamlar', [
                    { k: 'stats', t: 'list', l: 'Rakam kutuları', note: 'En fazla 6 önerilir', title: 'label', item: { number: '', suffix: '+', label: '' }, fields: [ROW(T('number', 'Rakam'), T('suffix', 'Ek', 'Örn: +  (boş bırakılabilir)')), T('label', 'Açıklama')] },
                ]),
                GROUP('Yönetim Felsefesi (alıntı)', [T('quoteLabel', 'Üst etiket'), TA('quote', 'Alıntı', 'Tırnak işaretleri otomatik eklenir. Boş bırakılırsa bölüm gizlenir.', 3)]),
                GROUP('Odak Alanları', [
                    T('pillarsEyebrow', 'Üst etiket'), T('pillarsTitle', 'Başlık'), TA('pillarsText', 'Açıklama', '', 2),
                    { k: 'pillars', t: 'list', l: 'Odak alanı kartları', title: 'title', item: { title: '', text: '', linkText: '', link: '' }, fields: [T('title', 'Başlık'), TA('text', 'Açıklama', '', 2), ROW(T('linkText', 'Link yazısı'), { k: 'link', t: 'select', l: 'Link verilen sayfa', options: [['', '(link yok)'], ['about.html', 'Hakkımda'], ['ventures.html', 'Girişimler'], ['projects.html', 'Projeler'], ['impact.html', 'Sosyal Etki'], ['books.htm', 'Kitaplar'], ['blog.html', 'Yazılar'], ['contact.html', 'İletişim']] })] },
                ]),
                GROUP('Bölüm Başlıkları', [ROW(T('venturesEyebrow', 'Girişimler: etiket'), T('venturesTitle', 'Girişimler: başlık')), ROW(T('impactEyebrow', 'Sosyal etki: etiket'), T('impactTitle', 'Sosyal etki: başlık'))]),
                GROUP('Kurumlar & İş Ortaklıkları', [T('partnersTitle', 'Başlık'), { k: 'partners', t: 'strings', l: 'Kurum adları', placeholder: 'KURUM ADI' }]),
                GROUP('“Muhammed Yağız kimdir?” bölümü (sayfanın en altı)', [
                    T('eyebrow', 'Üst etiket'),
                    T('title', 'Başlık', 'Boş bırakılırsa bölüm gizlenir'),
                    TA('intro', 'Giriş paragrafı', 'Google bu metni okur. <code>**kelime**</code> kalın, <code>*kelime*</code> italik yazar.', 4),
                    { k: 'items', t: 'list', l: 'Maddeler', title: 'label', item: { label: '', text: '' }, fields: [T('label', 'Madde başlığı', 'Örn: Girişimler'), TA('text', 'Metin', '<code>*kelime*</code> italik yazar.', 3)] },
                ], 'kimdir'),
            ],
        },
        {
            id: 'about', label: 'Hakkımda', icon: 'fa-solid fa-user', page: 'about.html', root: 'about',
            help: 'Sayfanın üst başlığını “Sayfa Başlıkları” bölümünden değiştirebilirsiniz. ' + RICH,
            fields: [
                GROUP('Hikaye', [ROW(IMG('photo', 'Fotoğraf'), T('photoCaption', 'Fotoğraf altı unvan')), T('storyEyebrow', 'Üst etiket'), TA('storyTitle', 'Başlık', '', 2), TA('story', 'Metin', 'Paragrafları boş bir satırla ayırın.', 10)]),
                GROUP('İlkeler', [ROW(T('valuesEyebrow', 'Üst etiket'), T('valuesTitle', 'Başlık')),
                    { k: 'values', t: 'list', l: 'İlke kartları', title: 'title', item: { label: '', title: '', text: '' }, fields: [ROW(T('label', 'Kısa etiket', 'Örn: Strateji'), T('title', 'Başlık')), TA('text', 'Açıklama', '', 2)] }]),
                GROUP('Zaman Tüneli', [ROW(T('timelineEyebrow', 'Üst etiket'), T('timelineTitle', 'Başlık')), TA('timelineText', 'Açıklama', '', 2),
                    { k: 'timeline', t: 'list', l: 'Kilometre taşları', note: 'En yeni en üstte', title: 'title', sub: 'years', item: { years: '', title: '', role: '', text: '' }, fields: [ROW(T('years', 'Yıllar', 'Örn: 2025 — Günümüz'), T('role', 'Rol / Unvan')), T('title', 'Kurum / Başlık'), TA('text', 'Açıklama', '', 4)] }]),
            ],
        },
        {
            id: 'ventures', label: 'Girişimler', icon: 'fa-solid fa-building', page: 'ventures.html', root: '', countOf: 'ventures',
            help: 'Kurduğunuz veya ortağı olduğunuz kurumlar. “Ana sayfada göster” işaretli olanlar ana sayfadaki listede de çıkar.',
            fields: [
                { k: 'ventures', t: 'list', l: 'Girişimler', title: 'name', sub: 'role', flag: ['showOnHome', 'Ana sayfa'],
                  item: { name: 'Yeni Girişim', initials: '', logo: '', role: 'Kurucu Ortak', sector: '', text: '', shortText: '', url: '', showOnHome: false },
                  fields: [ROW(T('name', 'Kurum adı'), T('role', 'Rolünüz')), ROW(T('sector', 'Sektör'), T('initials', 'Logo harfleri', 'Logo yoksa görünür')), IMG('logo', 'Logo (isteğe bağlı)'), TA('text', 'Açıklama', '', 4), TA('shortText', 'Ana sayfa için kısa açıklama', '', 2), T('url', 'Web sitesi', 'https:// ile başlayın. Boş bırakılırsa link gizlenir.'), CK('showOnHome', 'Ana sayfada göster')] },
            ],
        },
        {
            id: 'projects', label: 'Projeler', icon: 'fa-solid fa-layer-group', page: 'projects.html', root: '', countOf: 'projects',
            help: '“Öne çıkan” işaretli proje, sayfanın en üstünde geniş ve koyu bir kartta gösterilir.',
            fields: [
                { k: 'projects', t: 'list', l: 'Projeler', title: 'title', sub: 'status', flag: ['featured', 'Öne çıkan'],
                  item: { title: 'Yeni Proje', subtitle: '', category: '', text: '', status: 'Aktif / Canlı', statusType: 'live', featured: false },
                  fields: [T('title', 'Proje adı'), T('subtitle', 'Alt başlık (isteğe bağlı)'), T('category', 'Kategori'), TA('text', 'Açıklama', '', 3), ROW(T('status', 'Durum yazısı'), { k: 'statusType', t: 'select', l: 'Durum rengi', options: [['live', 'Yeşil — Canlı'], ['dev', 'Altın — Geliştiriliyor'], ['private', 'Lacivert — Özel']] }), CK('featured', 'Öne çıkan proje')] },
            ],
        },
        {
            id: 'impact', label: 'Sosyal Etki', icon: 'fa-solid fa-hand-holding-heart', page: 'impact.html', root: '', countOf: 'impact',
            help: 'Sosyal etki sayfası bölümlerden oluşur, her bölümün içinde kartlar vardır. “Ana sayfada göster” işaretli kartlar ana sayfada da görünür.',
            fields: [
                { k: 'impact', t: 'list', l: 'Bölümler', title: 'title', item: { title: 'Yeni Bölüm', items: [] },
                  fields: [T('title', 'Bölüm başlığı'),
                    { k: 'items', t: 'list', l: 'Kartlar', title: 'title', sub: 'tag', flag: ['showOnHome', 'Ana sayfa'],
                      item: { tag: '', title: 'Yeni Kart', subtitle: '', text: '', metric: '', role: '', teams: [], wide: false, showOnHome: false, homeTitle: '', homeText: '', homeMetric: '' },
                      fields: [T('tag', 'Üst etiket (kurum / alan)'), T('title', 'Başlık'), T('subtitle', 'Alt başlık (isteğe bağlı)'), TA('text', 'Açıklama', '', 5), ROW(T('metric', 'Alt not'), T('role', 'Rolüm (isteğe bağlı)')),
                        { k: 'teams', t: 'list', l: 'Takımlar (isteğe bağlı)', title: 'name', item: { name: '', area: '' }, fields: [ROW(T('name', 'Takım adı'), T('area', 'Alan'))] },
                        CK('wide', 'Geniş kart (tam satır)'), CK('showOnHome', 'Ana sayfada göster'),
                        GROUP('Ana sayfa için kısa sürüm (boş alanlarda yukarıdakiler kullanılır)', [T('homeTitle', 'Kısa başlık'), TA('homeText', 'Kısa açıklama', '', 2), T('homeMetric', 'Kısa alt not')])] }] },
            ],
        },
        {
            id: 'books', label: 'Kitaplar', icon: 'fa-solid fa-book', page: 'books.htm', root: '', countOf: 'books',
            help: '“Ana sayfada öne çıkar” işaretli kitap ana sayfadaki kitap bölümünde görünür (yalnızca biri). Her kitabın “Ön Okuma” kartından metin yazabilir ya da PDF yükleyebilirsiniz.',
            fields: [
                { k: 'books', t: 'list', l: 'Kitaplar', title: 'title', sub: 'statusLabel', flag: ['featuredOnHome', 'Ana sayfa'],
                  item: { id: '', title: 'Yeni Kitap', subtitle: '', status: 'writing', statusLabel: 'Yazılıyor', coverType: 'placeholder', cover: '', coverColor: 'a', coverNote: '', description: '', specs: [{ label: 'Yayın Tarihi', value: 'Hazırlanıyor' }, { label: 'Dil', value: 'Türkçe' }], price: '', oldPrice: '', discount: '', sellOnWhatsapp: false, sellOnInstagram: false, hasPreview: false, featuredOnHome: false, homeText: '', highlights: [], preview: newPreview() },
                  fields: [
                    ROW(T('title', 'Kitap adı'), T('id', 'Bağlantı adı', 'Boş bırakılırsa otomatik oluşur')), T('subtitle', 'Alt başlık / slogan'),
                    ROW({ k: 'status', t: 'select', l: 'Durum', options: [['live', 'Yayında (yeşil)'], ['writing', 'Yazılıyor (altın)'], ['soon', 'Yakında (gri)']] }, T('statusLabel', 'Durum etiketi')),
                    TA('description', 'Tanıtım metni', '', 4),
                    GROUP('Kapak', [ROW({ k: 'coverType', t: 'select', l: 'Kapak türü', options: [['image', 'Görsel'], ['placeholder', 'Tasarım kapak (görsel yoksa)'], ['volumes', 'Çok ciltli']] }, { k: 'coverColor', t: 'select', l: 'Tasarım kapak rengi', options: [['a', 'Koyu yeşil'], ['b', 'Kahverengi'], ['c', 'Lacivert']] }), IMG('cover', 'Kapak görseli'), T('coverNote', 'Tasarım kapakta alt yazı')]),
                    { k: 'specs', t: 'list', l: 'Künye bilgileri', title: 'label', sub: 'value', item: { label: '', value: '' }, fields: [ROW(T('label', 'Başlık'), T('value', 'Değer'))] },
                    GROUP('Fiyat & Satış', [ROW(T('price', 'Fiyat', 'Boş bırakılırsa gizlenir'), T('oldPrice', 'Eski fiyat')), T('discount', 'İndirim etiketi'), CK('sellOnWhatsapp', 'WhatsApp ile satın al butonu'), CK('sellOnInstagram', 'Instagram ile satın al butonu')]),
                    GROUP('Ön Okuma', [
                        CK('hasPreview', 'Ön okuma butonunu göster'),
                        { t: 'group', k: 'preview', l: '', init: newPreview, fields: [
                            { k: 'type', t: 'select', l: 'Ön okuma türü', structural: true, options: [['text', 'Metin (sitede kitap sayfası gibi gösterilir)'], ['pdf', 'PDF dosyası']] },
                            { ...PDF('pdf', 'PDF dosyası', '“Yükle” ile seçtiğiniz PDF sitenin pdf/ klasörüne kopyalanır. Telefonlarda PDF ayrı sekmede açılabilir.'), show: o => o.type === 'pdf' },
                            { t: 'row', show: o => o.type !== 'pdf', fields: [T('title', 'Başlık', 'Boşsa kitap adı kullanılır'), T('byline', 'Yazar satırı', 'Örn: MUHAMMED YAĞIZ — ROMAN')] },
                            { k: 'imprint', t: 'list', l: 'Künye (iç kapak bilgileri)', title: 'label', sub: 'value', show: o => o.type !== 'pdf', item: { label: '', value: '' }, fields: [ROW(T('label', 'Başlık', 'Örn: Editör'), T('value', 'Değer'))] },
                            { ...TA('imprintNote', 'Telif notu', '', 2), show: o => o.type !== 'pdf' },
                            { k: 'sections', t: 'list', l: 'Bölümler', title: 'title', sub: 'pageNote', show: o => o.type !== 'pdf', note: 'bölümler arasına otomatik ayraç konur',
                              item: { title: 'Yeni Bölüm', text: '', pageNote: '' },
                              fields: [T('title', 'Bölüm başlığı', 'Örn: Önsöz, 1. Bölüm'), { ...TA('text', 'Metin', '', 16), hRaw: READER_HELP }, T('pageNote', 'Bölüm sonu notu', 'Örn: MUHAMMED YAĞIZ · SAYFA 5 (sağa yaslı küçük yazı)')] },
                            { ...T('endNote', 'Kapanış notu', 'Örn: Devamı kitapta · Sayfa 7 – 10'), show: o => o.type !== 'pdf' },
                        ] },
                        { t: 'button', l: 'Önizlemede aç', icon: 'fa-regular fa-eye', fn: b => openReaderPreview(b), h: '“Ön okuma butonunu göster” işaretliyse ve içerik varsa sağdaki önizlemede pencereyi açar.' },
                    ]),
                    GROUP('Ana Sayfa', [CK('featuredOnHome', 'Ana sayfada öne çıkar'), TA('homeText', 'Ana sayfa tanıtım metni', '', 2),
                        { k: 'highlights', t: 'list', l: 'Öne çıkan bilgiler', title: 'label', sub: 'value', max: 4, item: { label: '', value: '' }, fields: [ROW(T('label', 'Başlık'), T('value', 'Değer'))] }]),
                  ] },
            ],
        },
        {
            id: 'blog', label: 'Yazılar & Basın', icon: 'fa-solid fa-newspaper', page: 'blog.html', root: '', countOf: 'blog',
            help: '“Öne çıkan” yazılar görselle birlikte geniş kartta, diğerleri ikili ızgarada gösterilir. Yeni yazıları listenin en üstüne taşıyabilirsiniz.',
            fields: [
                { k: 'blog', t: 'list', l: 'Yazılar', title: 'title', sub: 'date', flag: ['featured', 'Öne çıkan'], addTop: true,
                  item: { source: '', date: '', title: 'Yeni Yazı', text: '', link: '', linkText: 'Devamını Oku', readTime: '', image: '', featured: false },
                  fields: [T('title', 'Başlık'), ROW(T('source', 'Kaynak / kategori'), T('date', 'Tarih', 'Örn: Aralık 2026')), TA('text', 'Özet', '', 4), ROW(T('link', 'Link', 'Tam adres (https://...) veya sayfa adı'), T('linkText', 'Link yazısı')), T('readTime', 'Okuma süresi'), IMG('image', 'Görsel (öne çıkan yazılar için)'), CK('featured', 'Öne çıkan yazı')] },
            ],
        },
        {
            id: 'contact', label: 'İletişim', icon: 'fa-solid fa-envelope', page: 'contact.html', root: 'contact',
            help: 'Tüm iletişim bilgileri ve sosyal medya hesapları buradaki “İletişim Kanalları” listesinden gelir. Her kanalın nerede görüneceğini (İletişim sayfası, alt bilgi ikonları, sayfa sonundaki “Birlikte Çalışalım” bandı) ayrı ayrı seçebilirsiniz.',
            fields: [
                { k: 'channels', t: 'list', l: 'İletişim Kanalları', title: 'label', sub: 'value', titleFallback: it => (CHANNEL_TYPES.find(o => o[0] === it.type) || ['', ''])[1], note: 'formdan gelen mesajlar ilk e-posta adresine gider; kitap satın alma butonları ilk WhatsApp ve Instagram kanalını kullanır',
                  item: { type: 'instagram', label: '', value: '', desc: '', onContact: true, inFooter: true, inCta: false },
                  fields: [
                    ROW({ k: 'type', t: 'select', l: 'Platform', structural: true, options: CHANNEL_TYPES },
                        T('label', 'Görünen ad', 'Boşsa platform adı kullanılır')),
                    T('value', 'Hesap / numara / adres', 'Kullanıcı adı (@ olmadan), telefon (ülke koduyla: 905xxxxxxxxx), e-posta, açık adres ya da tam link (https://...)'),
                    T('desc', 'Kısa açıklama', 'İletişim sayfasında adın altında görünür. Boşsa e-posta, telefon ve adreste kendisi yazar.'),
                    CK('onContact', 'İletişim sayfasında göster'), CK('inFooter', 'Alt bilgide ikon olarak göster'), CK('inCta', '“Birlikte Çalışalım” bandında buton olarak göster (ana sayfa ve tüm sayfaların sonu)'),
                  ] },
                GROUP('Sol Taraf', [T('eyebrow', 'Üst etiket'), TA('title', 'Başlık', '', 2), TA('text', 'Açıklama', '', 2)]),
                GROUP('Form', [T('formTitle', 'Form başlığı'), TA('formText', 'Form açıklaması', '', 2)]),
                GROUP('Görüşme Konuları', [{ k: 'topics', t: 'strings', l: 'Konular', placeholder: 'Konu', h: 'Formdaki “Talep Türü” seçenekleri de bunlardır.' }]),
            ],
        },
    ];
    const byId = id => SECTIONS.find(s => s.id === id);

    // ---------------------------------------------------------------
    //  Yardımcılar
    // ---------------------------------------------------------------
    function getRoot(sec) {
        if (!sec.root) return data;
        if (!data[sec.root] || typeof data[sec.root] !== 'object') data[sec.root] = {};
        return data[sec.root];
    }
    function toast(msg, err) {
        const t = $('#toast');
        t.textContent = msg;
        t.className = 'toast show' + (err ? ' err' : '');
        clearTimeout(toast._t);
        toast._t = setTimeout(() => t.className = 'toast', 3200);
    }
    const h = (tag, attrs = {}, ...kids) => {
        const el = document.createElement(tag);
        for (const [k, v] of Object.entries(attrs)) {
            if (k === 'class') el.className = v;
            else if (k === 'html') el.innerHTML = v; // yalnızca paneldeki sabit yardım metinleri
            else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
            else if (v !== false && v != null) el.setAttribute(k, v === true ? '' : v);
        }
        kids.flat().forEach(c => c != null && el.append(c.nodeType ? c : document.createTextNode(c)));
        return el;
    };
    const slug = s => String(s || '').toLocaleLowerCase('tr').replace(/ı/g, 'i').replace(/ğ/g, 'g').replace(/ü/g, 'u').replace(/ş/g, 's').replace(/ö/g, 'o').replace(/ç/g, 'c').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

    // ---------------------------------------------------------------
    //  Değişiklik takibi
    // ---------------------------------------------------------------
    let pvTimer;
    function changed(structural) {
        dirty = JSON.stringify(data) !== JSON.stringify(original);
        updateStatus();
        try { localStorage.setItem(DRAFT_KEY, JSON.stringify(data)); } catch (e) {}
        clearTimeout(pvTimer);
        pvTimer = setTimeout(sendPreview, structural ? 0 : 250);
        if (structural) { renderSection(); renderNav(); }
    }
    function updateStatus() {
        const s = $('#status');
        s.textContent = dirty ? 'Kaydedilmemiş değişiklikler' : 'Tüm değişiklikler kaydedildi';
        s.classList.toggle('dirty', dirty);
        $('#discardBtn').disabled = !dirty;
    }

    // ---------------------------------------------------------------
    //  Form oluşturma
    // ---------------------------------------------------------------
    function fieldWrap(f, control) {
        return h('div', { class: 'field' }, f.l ? h('label', {}, f.l) : null, control, f.h ? h('div', { class: 'hint' }, f.h) : null, f.hRaw ? h('div', { class: 'hint', html: f.hRaw }) : null);
    }

    function renderFields(parent, fields, obj, path, onTitle, titleKey) {
        fields.forEach(f => {
            if (f.show && !f.show(obj)) return;
            if (f.t === 'button') {
                parent.append(h('div', { class: 'field' }, h('button', { type: 'button', class: 'btn btn-sm', onclick: () => f.fn(obj) }, f.icon ? h('i', { class: f.icon }) : null, f.l), f.h ? h('div', { class: 'hint' }, f.h) : null));
                return;
            }
            if (f.t === 'row') {
                const r = h('div', { class: 'row2' });
                renderFields(r, f.fields, obj, path, onTitle, titleKey);
                parent.append(r);
                return;
            }
            if (f.t === 'group') {
                let target = obj, p = path;
                if (f.k) { obj[f.k] = obj[f.k] && typeof obj[f.k] === 'object' ? obj[f.k] : (f.init ? f.init() : {}); target = obj[f.k]; p += '.' + f.k; }
                if (f.sub) { target[f.sub] = target[f.sub] || {}; target = target[f.sub]; p += '.' + f.sub; }
                const card = h('div', { class: 'card' }, f.l ? h('div', { class: 'legend' }, f.l) : null, f.help ? h('div', { class: 'hint', style: 'margin:-.4rem 0 1rem', html: f.help }) : null);
                if (f.page) card.addEventListener('focusin', () => setPreviewPage(f.page));
                renderFields(card, f.fields, target, p);
                parent.append(card);
                return;
            }
            if (f.t === 'list') { parent.append(renderList(f, obj, path)); return; }
            if (f.t === 'strings') { parent.append(renderStrings(f, obj, path)); return; }

            const val = obj[f.k];
            const set = v => {
                obj[f.k] = v;
                if (f.k === titleKey && onTitle) onTitle(v);
                changed(false);
            };
            let control;
            if (f.t === 'text') control = h('input', { type: 'text', value: val == null ? '' : val, oninput: e => set(e.target.value) });
            else if (f.t === 'textarea') { control = h('textarea', { rows: f.rows || 3, oninput: e => set(e.target.value) }); control.value = val == null ? '' : val; }
            else if (f.t === 'select') {
                control = h('select', { onchange: e => { if (f.structural) { obj[f.k] = e.target.value; changed(true); } else set(e.target.value); } }, f.options.map(([v, l]) => h('option', { value: v, selected: v === (val || '') }, l)));
            }
            else if (f.t === 'check') {
                parent.append(h('div', { class: 'field' }, h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: !!val, onchange: e => { obj[f.k] = e.target.checked; changed(true); } }), f.l)));
                return;
            }
            else if (f.t === 'image') control = imageControl(f, obj, set);
            parent.append(fieldWrap(f, control));
        });
    }

    function imageControl(f, obj, set) {
        const thumb = h('div', { class: 'thumb' });
        const isImg = !f.folder;
        const paint = v => {
            thumb.style.backgroundImage = v && isImg ? `url("${encodeURI(v)}")` : '';
            thumb.innerHTML = v && isImg ? '' : `<i class="${isImg ? 'fa-regular fa-image' : v ? 'fa-solid fa-file-pdf' : 'fa-regular fa-file'}"${v && !isImg ? ' style="color:#b3412e"' : ''}></i>`;
        };
        const input = h('input', { type: 'text', value: obj[f.k] || '', placeholder: f.placeholder || 'dosya-adi.jpg', oninput: e => { set(e.target.value); paint(e.target.value); } });
        const file = h('input', { type: 'file', accept: f.accept || 'image/*', style: 'display:none', onchange: async e => {
            const fl = e.target.files[0];
            if (!fl) return;
            const p = await uploadImage(fl, f.folder);
            if (p) { input.value = p; set(p); paint(p); if (isImg) thumb.style.backgroundImage = `url("${URL.createObjectURL(fl)}")`; toast((isImg ? 'Görsel' : 'Dosya') + ' klasöre eklendi: ' + p); }
            e.target.value = '';
        } });
        const btn = h('button', { class: 'btn btn-sm', type: 'button', onclick: () => file.click() }, h('i', { class: 'fa-solid fa-upload' }), 'Yükle');
        paint(obj[f.k]);
        return h('div', { class: 'img-field' }, thumb, input, h('div', {}, btn, file));
    }

    function renderList(f, obj, path) {
        if (!Array.isArray(obj[f.k])) obj[f.k] = [];
        const arr = obj[f.k];
        const lp = path + '.' + f.k;
        const wrap = h('div', { class: 'field' });
        wrap.append(h('div', { class: 'list-head' }, h('span', { class: 'lbl' }, f.l, h('small', {}, `(${arr.length})` + (f.note ? ' · ' + f.note : '')))));
        if (!arr.length) wrap.append(h('div', { class: 'empty' }, 'Henüz kayıt yok.'));

        arr.forEach((item, i) => {
            const ip = lp + '.' + i;
            const titleOf = () => (item[f.title] || '').toString().trim() || (f.titleFallback && f.titleFallback(item)) || '(başlıksız)';
            const ttl = h('span', { class: 'ttl' }, titleOf());
            const tag = f.flag && item[f.flag[0]] ? h('span', { class: 'tag' }, f.flag[1]) : null;
            const sub = f.sub && item[f.sub] ? h('span', { class: 'hint', style: 'font-size:.72rem;color:var(--soft);white-space:nowrap;max-width:150px;overflow:hidden;text-overflow:ellipsis' }, item[f.sub]) : null;
            const tool = (icon, title, fn, cls, dis) => h('button', { type: 'button', title, class: cls || '', disabled: !!dis, onclick: e => { e.preventDefault(); e.stopPropagation(); fn(); } }, h('i', { class: icon }));
            const move = d => {
                const j = i + d;
                [arr[i], arr[j]] = [arr[j], arr[i]];
                const a = openState[ip], b = openState[lp + '.' + j];
                openState[ip] = b; openState[lp + '.' + j] = a;
                changed(true);
            };
            const tools = h('span', { class: 'tools' },
                tool('fa-solid fa-arrow-up', 'Yukarı taşı', () => move(-1), '', i === 0),
                tool('fa-solid fa-arrow-down', 'Aşağı taşı', () => move(1), '', i === arr.length - 1),
                tool('fa-regular fa-copy', 'Kopyala', () => { arr.splice(i + 1, 0, clone(item)); shiftOpen(lp, i + 1, 1); openState[lp + '.' + (i + 1)] = true; changed(true); }, '', f.max && arr.length >= f.max),
                tool('fa-regular fa-trash-can', 'Sil', () => {
                    if (!confirm(`“${titleOf()}” silinsin mi?`)) return;
                    arr.splice(i, 1); shiftOpen(lp, i, -1); changed(true); toast('Silindi. Kaydetmeden önce “Geri Al” ile geri alabilirsiniz.');
                }, 'del'));
            const det = h('details', { class: 'item' },
                h('summary', {}, h('i', { class: 'fa-solid fa-chevron-right chev' }), h('span', { class: 'num' }, i + 1), ttl, sub, tag, tools));
            if (openState[ip]) det.open = true;
            det.addEventListener('toggle', () => { openState[ip] = det.open; });
            const body = h('div', { class: 'item-body' });
            renderFields(body, f.fields, item, ip, v => { ttl.textContent = (v || '').trim() || '(başlıksız)'; }, f.title);
            det.append(body);
            wrap.append(det);
        });

        if (!f.max || arr.length < f.max) {
            wrap.append(h('button', { class: 'add', type: 'button', onclick: () => {
                const n = clone(f.item);
                if (f.addTop) { arr.unshift(n); shiftOpen(lp, 0, 1); openState[lp + '.0'] = true; }
                else { arr.push(n); openState[lp + '.' + (arr.length - 1)] = true; }
                changed(true);
            } }, h('i', { class: 'fa-solid fa-plus' }), ' Yeni ekle'));
        }
        return wrap;
    }

    // Liste içinde ekleme/silmeden sonra açık kartların indeksini kaydır
    function shiftOpen(lp, from, delta) {
        const keys = Object.keys(openState).filter(k => k.startsWith(lp + '.')).map(k => {
            const rest = k.slice(lp.length + 1); const idx = parseInt(rest, 10);
            return { k, idx, tail: rest.slice(String(idx).length), v: openState[k] };
        }).filter(x => !isNaN(x.idx));
        keys.forEach(x => delete openState[x.k]);
        keys.forEach(x => {
            if (x.idx < from) openState[lp + '.' + x.idx + x.tail] = x.v;
            else if (delta < 0 && x.idx === from) { /* silinen */ }
            else openState[lp + '.' + (x.idx + delta) + x.tail] = x.v;
        });
    }

    function renderStrings(f, obj, path) {
        if (!Array.isArray(obj[f.k])) obj[f.k] = [];
        const arr = obj[f.k];
        const wrap = h('div', { class: 'field' }, h('div', { class: 'list-head' }, h('span', { class: 'lbl' }, f.l, h('small', {}, `(${arr.length})`))));
        arr.forEach((v, i) => {
            const tool = (icon, title, fn, cls, dis) => h('button', { type: 'button', title, class: cls || '', disabled: !!dis, onclick: fn }, h('i', { class: icon }));
            wrap.append(h('div', { class: 'str-row' },
                h('input', { type: 'text', value: v, placeholder: f.placeholder || '', oninput: e => { arr[i] = e.target.value; changed(false); } }),
                h('span', { class: 'tools' },
                    tool('fa-solid fa-arrow-up', 'Yukarı', () => { [arr[i - 1], arr[i]] = [arr[i], arr[i - 1]]; changed(true); }, '', i === 0),
                    tool('fa-solid fa-arrow-down', 'Aşağı', () => { [arr[i + 1], arr[i]] = [arr[i], arr[i + 1]]; changed(true); }, '', i === arr.length - 1),
                    tool('fa-regular fa-trash-can', 'Sil', () => { arr.splice(i, 1); changed(true); }, 'del'))));
        });
        wrap.append(h('button', { class: 'add', type: 'button', onclick: () => { arr.push(''); changed(true); setTimeout(() => { const ins = wrap.querySelectorAll('.str-row input'); ins[ins.length - 1]?.focus(); }, 0); } }, h('i', { class: 'fa-solid fa-plus' }), ' Yeni ekle'));
        if (f.h) wrap.append(h('div', { class: 'hint' }, f.h));
        return wrap;
    }

    // ---------------------------------------------------------------
    //  Bölümler ve gezinme
    // ---------------------------------------------------------------
    function renderNav() {
        const nav = $('#nav');
        nav.innerHTML = '';
        SECTIONS.forEach(s => {
            if (s.grp) { nav.append(h('div', { class: 'grp' }, s.grp)); return; }
            const n = s.countOf && Array.isArray(data[s.countOf]) ? data[s.countOf].length : null;
            nav.append(h('button', { class: s.id === current ? 'active' : '', onclick: () => select(s.id) },
                h('i', { class: s.icon }), s.label, n != null ? h('span', { class: 'count' }, n) : null));
        });
    }

    function renderSection() {
        const sec = byId(current);
        const sc = $('#scroll');
        const y = sc.scrollTop;
        const form = $('#form');
        form.innerHTML = '';
        $('#sectionTitle').textContent = sec.label;
        if (sec.help) { const hp = h('p', { class: 'help' }); hp.innerHTML = sec.help; form.append(hp); }
        const root = getRoot(sec);
        const loose = [], body = h('div');
        // Gruplanmamış alanları tek kartta topla
        sec.fields.forEach(f => {
            if (f.t === 'group' || f.t === 'list') {
                if (loose.length) { const c = h('div', { class: 'card' }); renderFields(c, loose.splice(0), root, sec.root || ''); body.append(c); }
                if (f.t === 'list') { const c = h('div', { class: 'card' }); renderFields(c, [f], root, sec.root || ''); body.append(c); }
                else renderFields(body, [f], root, sec.root || '');
            } else loose.push(f);
        });
        if (loose.length) { const c = h('div', { class: 'card' }); renderFields(c, loose, root, sec.root || ''); body.append(c); }
        form.append(body);
        sc.scrollTop = y;
    }

    function select(id) {
        current = id;
        renderNav();
        $('#scroll').scrollTop = 0;
        renderSection();
        setPreviewPage(byId(id).page);
    }

    // ---------------------------------------------------------------
    //  Önizleme
    // ---------------------------------------------------------------
    const pv = $('#pv');
    let pvPage = '';
    let pendingReader = null;
    function openReaderPreview(b) {
        const id = b.id || slug(b.title);
        $('#app').classList.remove('no-preview');
        if (pvPage !== 'books.htm') { pendingReader = id; setPreviewPage('books.htm'); return; }
        sendPreview();
        setTimeout(() => { try { pv.contentWindow.postMessage({ type: 'open-reader', id }, '*'); } catch (e) {} }, 60);
    }
    function setPreviewPage(page) {
        if (!page || page === pvPage) return;
        pvPage = page;
        $('#pvUrl').textContent = page;
        pv.src = page;
    }
    function sendPreview() {
        try { pv.contentWindow.postMessage({ type: 'site-preview', content: data }, '*'); } catch (e) {}
    }
    window.addEventListener('message', e => {
        if (e.source === pv.contentWindow && e.data && e.data.type === 'site-ready') {
            if (e.data.page) {
                const map = { home: 'index.html', books: 'books.htm' };
                pvPage = map[e.data.page] || e.data.page + '.html';
                $('#pvUrl').textContent = pvPage;
            }
            sendPreview();
            if (pendingReader) { const id = pendingReader; pendingReader = null; setTimeout(() => { try { pv.contentWindow.postMessage({ type: 'open-reader', id }, '*'); } catch (e) {} }, 60); }
        }
    });
    document.querySelectorAll('[data-dev]').forEach(b => b.addEventListener('click', () => {
        document.querySelectorAll('[data-dev]').forEach(x => x.classList.toggle('on', x === b));
        $('#pvStage').classList.toggle('mobile', b.dataset.dev === 'mobile');
    }));
    $('#reloadPv').addEventListener('click', () => { pv.src = pvPage; });
    $('#togglePreview').addEventListener('click', () => $('#app').classList.toggle('no-preview'));

    // ---------------------------------------------------------------
    //  Klasör bağlantısı ve kaydetme
    // ---------------------------------------------------------------
    const fsSupported = 'showDirectoryPicker' in window;

    function idb() {
        return new Promise((res, rej) => {
            const r = indexedDB.open('my-admin', 1);
            r.onupgradeneeded = () => r.result.createObjectStore('kv');
            r.onsuccess = () => res(r.result);
            r.onerror = () => rej(r.error);
        });
    }
    async function idbGet(k) {
        try { const db = await idb(); return await new Promise(res => { const q = db.transaction('kv').objectStore('kv').get(k); q.onsuccess = () => res(q.result); q.onerror = () => res(null); }); } catch (e) { return null; }
    }
    async function idbSet(k, v) {
        try { const db = await idb(); await new Promise(res => { const tx = db.transaction('kv', 'readwrite'); tx.objectStore('kv').put(v, k); tx.oncomplete = res; tx.onerror = res; }); } catch (e) {}
    }

    function setFolderState(text, on) {
        const el = $('#folderState');
        el.classList.toggle('on', !!on);
        el.lastChild.textContent = text;
    }

    async function connect() {
        if (!fsSupported) { toast('Bu tarayıcı klasöre yazmayı desteklemiyor. Chrome veya Edge kullanın.', true); return false; }
        try {
            const handle = await window.showDirectoryPicker({ id: 'site-klasoru', mode: 'readwrite' });
            try { await handle.getFileHandle('content.js'); }
            catch (e) { toast('Bu klasörde content.js yok. Sitenin klasörünü (“web sistem”) seçin.', true); return false; }
            dirHandle = handle;
            await idbSet('dir', handle);
            setFolderState('Bağlı: ' + handle.name, true);
            renderBanners();
            return true;
        } catch (e) {
            if (e.name !== 'AbortError') toast('Klasör seçilemedi: ' + e.message, true);
            return false;
        }
    }

    async function ensurePermission() {
        if (!dirHandle) return connect();
        const opts = { mode: 'readwrite' };
        if ((await dirHandle.queryPermission(opts)) === 'granted') return true;
        if ((await dirHandle.requestPermission(opts)) === 'granted') { setFolderState('Bağlı: ' + dirHandle.name, true); return true; }
        toast('Klasöre yazma izni verilmedi.', true);
        return false;
    }

    function serialize(obj) {
        return '// Bu dosya yönetim panelinden düzenlenir.\n' +
            '// Son kayıt: ' + new Date().toLocaleString('tr-TR') + '\n' +
            'window.SITE_CONTENT = ' + JSON.stringify(obj, null, 2) + ';\n';
    }
    const stamp = () => { const d = new Date(), p = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}_${p(d.getHours())}-${p(d.getMinutes())}-${p(d.getSeconds())}`; };

    async function writeFile(dir, name, contents) {
        const fh = await dir.getFileHandle(name, { create: true });
        const w = await fh.createWritable();
        await w.write(contents);
        await w.close();
    }

    function tidy() {
        // Kitaplarda boş bağlantı adlarını doldur
        (data.books || []).forEach(b => { if (!b.id) b.id = slug(b.title) || 'kitap-' + Math.random().toString(36).slice(2, 6); });
    }

    async function save() {
        tidy();
        if (ghOn()) return publish();
        if (onWeb) { toast('Oturum süresi doldu, yeniden giriş yapın.', true); setTimeout(() => location.reload(), 1200); return; }
        if (!fsSupported) { download(); return; }
        if (!(await ensurePermission())) return;
        try {
            const fh = await dirHandle.getFileHandle('content.js', { create: true });
            const old = await (await fh.getFile()).text();
            const bdir = await dirHandle.getDirectoryHandle('_yedekler', { create: true });
            await writeFile(bdir, `content_${stamp()}.js`, old);
            await writeFile(dirHandle, 'content.js', serialize(data));
            original = clone(data);
            dirty = false;
            localStorage.removeItem(DRAFT_KEY);
            updateStatus();
            renderSection();
            pv.src = pvPage;
            toast('Kaydedildi. Eski sürüm _yedekler klasörüne alındı.');
        } catch (e) {
            toast('Kaydedilemedi: ' + e.message, true);
        }
    }

    function download() {
        const blob = new Blob([serialize(data)], { type: 'text/javascript' });
        const a = h('a', { href: URL.createObjectURL(blob), download: 'content.js' });
        document.body.append(a); a.click(); a.remove();
        toast('content.js indirildi. Sitenin klasöründeki eski dosyanın yerine koyun.');
    }

    async function uploadImage(file, folder) {
        folder = folder || 'img';
        if (ghOn()) { try { return await ghUpload(file, folder); } catch (e) { toast('Dosya yüklenemedi: ' + e.message, true); return null; } }
        if (onWeb) { toast('Dosya yüklemek için yeniden giriş yapın.', true); return null; }
        if (!fsSupported) { toast('Görsel yüklemek için Chrome veya Edge kullanın. Ya da görseli klasöre kopyalayıp adını yazın.', true); return null; }
        if (!(await ensurePermission())) return null;
        try {
            const dot = file.name.lastIndexOf('.');
            const base = slug(dot > 0 ? file.name.slice(0, dot) : file.name) || 'gorsel';
            const extn = (dot > 0 ? file.name.slice(dot + 1) : 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '');
            const dir = await dirHandle.getDirectoryHandle(folder, { create: true });
            let name = `${base}.${extn}`, n = 1;
            // Aynı adda dosya varsa üzerine yazma
            while (true) { try { await dir.getFileHandle(name); name = `${base}-${++n}.${extn}`; } catch (e) { break; } }
            await writeFile(dir, name, file);
            return folder + '/' + name;
        } catch (e) { toast('Dosya kaydedilemedi: ' + e.message, true); return null; }
    }


    // ---------------------------------------------------------------
    //  GitHub ile yayınlama — "Yayınla" değişikliği doğrudan depoya yazar,
    //  GitHub Pages siteyi 1-2 dakika içinde günceller.
    //  Anahtar (token) yalnızca bu tarayıcıda saklanır, hiçbir dosyaya yazılmaz.
    // ---------------------------------------------------------------
    const GH_KEY = 'my-admin-github-v1';
    let gh = null;
    try { gh = JSON.parse(localStorage.getItem(GH_KEY) || 'null'); } catch (e) {}
    let ghSha = null;      // panelin yüklediği content.js sürümü
    let publishing = false;
    const ghOn = () => !!(gh && gh.token && gh.owner && gh.repo);
    const onWeb = /^https?:$/.test(location.protocol);
    const toB64 = str => { const bytes = new TextEncoder().encode(str); let bin = ''; for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000)); return btoa(bin); };
    const fileB64 = file => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1]); r.onerror = () => rej(r.error); r.readAsDataURL(file); });
    const encPath = p => p.split('/').map(encodeURIComponent).join('/');

    function ghErr(status, j) {
        const m = (j && j.message) || '';
        if (status === 401) return 'Anahtar (token) geçersiz veya süresi dolmuş.';
        if (status === 403) return 'Bu anahtarın depoya yazma izni yok. ' + m;
        if (status === 409) return 'Depo o anda başka bir değişiklikle güncelleniyordu, tekrar deneyin.';
        if (status === 422) return 'GitHub isteği kabul etmedi: ' + m;
        return 'GitHub hatası (' + status + '): ' + m;
    }
    async function ghApi(path, opts = {}, cfg = gh) {
        let r;
        try {
            r = await fetch(`https://api.github.com/repos/${encodeURIComponent(cfg.owner)}/${encodeURIComponent(cfg.repo)}${path}`, {
                ...opts, cache: 'no-store',
                headers: { Accept: opts.accept || 'application/vnd.github+json', Authorization: 'Bearer ' + cfg.token, 'X-GitHub-Api-Version': '2022-11-28', ...(opts.body ? { 'Content-Type': 'application/json' } : {}) }
            });
        } catch (e) { throw new Error('GitHub\'a ulaşılamadı. İnternet bağlantınızı kontrol edin.'); }
        if (r.status === 404) return null;
        if (opts.accept && r.ok) return r.text();
        const j = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(ghErr(r.status, j));
        return j;
    }
    const ghRef = () => '?ref=' + encodeURIComponent(gh.branch || 'main');
    const ghMeta = p => ghApi('/contents/' + encPath(p) + ghRef());
    const ghPut = (p, content, message, sha) => ghApi('/contents/' + encPath(p), { method: 'PUT', body: JSON.stringify({ message, content, branch: gh.branch || 'main', ...(sha ? { sha } : {}) }) });

    function parseContentFile(text) {
        const i = text.indexOf('=', text.indexOf('window.SITE_CONTENT'));
        return JSON.parse(text.slice(i + 1, text.lastIndexOf(';')));
    }
    async function ghLoad() {
        const meta = await ghMeta('content.js');
        if (!meta) throw new Error('Depoda content.js bulunamadı. Önce site dosyalarını depoya yükleyin.');
        const text = await ghApi('/contents/content.js' + ghRef(), { accept: 'application/vnd.github.raw' });
        ghSha = meta.sha;
        return parseContentFile(text);
    }


    // Ana sayfadaki "kimdir" düz metni (Google için) — render.js'teki kimdirHtml ile aynı çıktı.
    const kEsc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    const kRich = s => kEsc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/\*(.+?)\*/g, '<em>$1</em>');
    function kimdirHtml(k) {
        k = k || {};
        const items = (Array.isArray(k.items) ? k.items : []).filter(i => i && (i.label || i.text));
        return '\n            <span class="eyebrow">' + kEsc(k.eyebrow) + '</span>' +
            '\n            <h2 id="kimdir-baslik">' + kEsc(k.title) + '</h2>' +
            '\n            <p class="lead">' + kRich(k.intro) + '</p>' +
            (items.length ? '\n            <ul class="kimdir-liste">' + items.map(i => '\n                <li>' + (i.label ? '<strong>' + kEsc(i.label) + ':</strong> ' : '') + kRich(i.text) + '</li>').join('') + '\n            </ul>' : '') +
            '\n            ';
    }
    async function syncKimdir() {
        if (!data.home || !data.home.kimdir) return;
        const A = '<!--KIMDIR:BASLA-->', B = '<!--KIMDIR:BITIS-->';
        const meta = await ghMeta('index.html');
        if (!meta) return;
        const raw = await ghApi('/contents/index.html' + ghRef(), { accept: 'application/vnd.github.raw' });
        const i = raw.indexOf(A), j = raw.indexOf(B);
        if (i < 0 || j < i) return;
        const next = raw.slice(0, i + A.length) + kimdirHtml(data.home.kimdir) + raw.slice(j);
        if (next !== raw) await ghPut('index.html', toB64(next), 'Panelden "Kimdir" metni güncellendi', meta.sha);
    }

    async function publish() {
        if (publishing) return;
        publishing = true;
        const btn = $('#saveBtn'); btn.disabled = true;
        toast('Yayınlanıyor…');
        try {
            const meta = await ghMeta('content.js');
            if (meta && ghSha && meta.sha !== ghSha &&
                !confirm('Site, bu paneli açtığınızdan sonra başka bir yerden (başka cihaz veya sekme) güncellenmiş. Yine de buradaki sürüm yayınlansın mı? Diğer değişiklikler GitHub geçmişinde kalır.')) return;
            const text = serialize(data);
            const res = await ghPut('content.js', toB64(text), 'Panelden içerik güncellendi (' + new Date().toLocaleString('tr-TR') + ')', meta && meta.sha);
            ghSha = res && res.content ? res.content.sha : null;
            try { await syncKimdir(); } catch (e) { toast('İçerik yayınlandı, ama ana sayfadaki “kimdir” metni güncellenemedi: ' + e.message, true); }
            original = clone(data);
            dirty = false;
            localStorage.removeItem(DRAFT_KEY);
            updateStatus();
            renderSection();
            sendPreview();
            // Bilgisayardaki klasör de bağlıysa onu da güncel tut
            if (fsSupported && dirHandle) {
                try { if ((await dirHandle.queryPermission({ mode: 'readwrite' })) === 'granted') await writeFile(dirHandle, 'content.js', text); } catch (e) {}
            }
            toast('Yayınlandı. Site 1-2 dakika içinde güncellenir.');
        } catch (e) {
            toast('Yayınlanamadı: ' + e.message, true);
        } finally {
            publishing = false;
            btn.disabled = false;
        }
    }

    async function ghUpload(file, folder) {
        const dot = file.name.lastIndexOf('.');
        const base = slug(dot > 0 ? file.name.slice(0, dot) : file.name) || 'gorsel';
        const extn = (dot > 0 ? file.name.slice(dot + 1) : 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '');
        let name = `${base}.${extn}`, n = 1;
        while (await ghMeta(folder + '/' + name)) name = `${base}-${++n}.${extn}`;
        toast('Dosya GitHub\'a yükleniyor…');
        await ghPut(folder + '/' + name, await fileB64(file), 'Panelden dosya eklendi: ' + name);
        return folder + '/' + name;
    }

    function updateModeUI() {
        const on = ghOn();
        $('#saveBtn').innerHTML = on ? '<i class="fa-solid fa-cloud-arrow-up"></i> Yayınla' : '<i class="fa-solid fa-floppy-disk"></i> Kaydet';
        $('#saveBtn').title = on ? 'Değişiklikleri canlı siteye yayınla (Ctrl+S)' : 'content.js dosyasına kaydet (Ctrl+S)';
        const g = $('#ghState');
        g.classList.toggle('on', on);
        g.lastChild.textContent = on ? 'GitHub: ' + gh.owner + '/' + gh.repo : 'GitHub bağlı değil';
    }

    function openGhDialog() {
        const dlg = $('#ghDialog');
        const f = dlg.querySelector('form');
        const cur = gh || { owner: '', repo: '', branch: 'main', token: '' };
        f.owner.value = cur.owner; f.repo.value = cur.repo; f.branch.value = cur.branch || 'main'; f.token.value = '';
        f.token.placeholder = cur.token ? 'Kayıtlı anahtar kullanılıyor (değiştirmek için yenisini yapıştırın)' : 'github_pat_…';
        $('#ghMsg').textContent = '';
        $('#ghDisconnect').hidden = !ghOn();
        dlg.showModal();
    }
    async function submitGhDialog(e) {
        e.preventDefault();
        const f = e.target;
        const cfg = {
            owner: f.owner.value.trim().replace(/^https?:\/\/github\.com\//i, '').split('/')[0],
            repo: f.repo.value.trim().replace(/\.git$/, ''),
            branch: f.branch.value.trim() || 'main',
            token: f.token.value.trim() || (gh && gh.token) || ''
        };
        const msg = $('#ghMsg');
        if (!cfg.owner || !cfg.repo || !cfg.token) { msg.textContent = 'Kullanıcı adı, depo adı ve anahtar gerekli.'; return; }
        msg.textContent = 'Bağlantı deneniyor…';
        try {
            const repo = await ghApi('', {}, cfg);
            if (!repo) throw new Error('Depo bulunamadı. Kullanıcı adını, depo adını ve anahtarın bu depoya erişimi olduğunu kontrol edin.');
            if (repo.permissions && !repo.permissions.push) throw new Error('Anahtarın bu depoya yazma izni yok. "Contents: Read and write" izni verin.');
            gh = cfg;
            localStorage.setItem(GH_KEY, JSON.stringify(gh));
            $('#ghDialog').close();
            updateModeUI();
            renderBanners();
            await loadFromGithub(true);
        } catch (err) { msg.textContent = err.message; }
    }
    async function loadFromGithub(announce) {
        try {
            const remote = await ghLoad();
            if (JSON.stringify(remote) !== JSON.stringify(original)) {
                const keep = dirty && !confirm('GitHub\'daki içerik, buradakinden farklı. GitHub\'daki güncel içerik yüklensin mi? (Kaydedilmemiş değişiklikleriniz silinir.)');
                if (!keep) { original = remote; data = clone(remote); dirty = false; if (announce) { changed(true); localStorage.removeItem(DRAFT_KEY); } }
            }
            if (announce) toast('GitHub bağlandı. Artık “Yayınla” değişiklikleri canlı siteye gönderir.');
        } catch (e) { toast('GitHub\'dan içerik alınamadı: ' + e.message, true); }
    }

    // ---------------------------------------------------------------
    //  Uyarı bantları
    // ---------------------------------------------------------------
    let draftOffer = null;
    function renderBanners() {
        const b = $('#banners');
        b.innerHTML = '';
        if (draftOffer) {
            b.append(h('div', { class: 'banner' }, h('span', {}, 'Kaydedilmemiş bir taslak bulundu (önceki oturumdan).'),
                h('button', { class: 'btn btn-sm btn-brass', onclick: () => { data = draftOffer; draftOffer = null; changed(true); renderBanners(); toast('Taslak yüklendi. Kalıcı olması için Kaydet\'e basın.'); } }, 'Taslağı yükle'),
                h('button', { class: 'btn btn-sm', onclick: () => { draftOffer = null; localStorage.removeItem(DRAFT_KEY); renderBanners(); } }, 'Yoksay')));
        }
        if (ghOn()) {
            // GitHub bağlı: klasör uyarılarına gerek yok
        } else if (onWeb) {
            b.append(h('div', { class: 'banner info' }, h('span', {}, 'Oturum açık değil. Değişiklikleri yayınlamak için yeniden giriş yapın.'),
                h('button', { class: 'btn btn-sm btn-primary', onclick: () => location.reload() }, h('i', { class: 'fa-solid fa-right-to-bracket' }), ' Giriş Yap')));
        } else if (!fsSupported) {
            b.append(h('div', { class: 'banner' }, h('span', {}, 'Bu tarayıcı dosyaya doğrudan kaydetmeyi desteklemiyor. “Kaydet” content.js dosyasını indirir; indirilen dosyayı sitenin klasörüne koymanız gerekir. Chrome veya Edge ile doğrudan kaydedebilirsiniz.')));
        } else if (!dirHandle) {
            b.append(h('div', { class: 'banner info' }, h('span', {}, 'Kaydedebilmek için sitenin klasörünü bir kez bağlayın. Tarayıcı izin isteyecek; “web sistem” klasörünü seçin.'),
                h('button', { class: 'btn btn-sm btn-primary', onclick: connect }, h('i', { class: 'fa-regular fa-folder-open' }), ' Klasörü Bağla')));
        }
    }

    // ---------------------------------------------------------------
    //  Başlangıç
    // ---------------------------------------------------------------
    $('#saveBtn').addEventListener('click', save);
    $('#discardBtn').addEventListener('click', () => {
        if (!dirty || !confirm('Son kayıttan bu yana yapılan tüm değişiklikler silinsin mi?')) return;
        data = clone(original);
        localStorage.removeItem(DRAFT_KEY);
        changed(true);
        toast('Değişiklikler geri alındı.');
    });
    document.addEventListener('keydown', e => {
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); save(); }
    });
    window.addEventListener('beforeunload', e => { if (dirty) { e.preventDefault(); e.returnValue = ''; } });

    // Sitede (web) giriş e-posta/şifreyle yapılır; GitHub anahtar penceresi yalnızca bilgisayardaki klasörden açılınca kullanılır.
    if (onWeb) { $('#ghOpen').disabled = true; $('#ghOpen').style.cursor = 'default'; const gi = $('#ghOpen .fa-gear'); if (gi) gi.remove(); }
    else $('#ghOpen').addEventListener('click', openGhDialog);
    $('#logoutBtn').hidden = !onWeb;
    $('#logoutBtn').addEventListener('click', () => {
        if (dirty && !confirm('Yayınlanmamış değişiklikleriniz var. Yine de çıkış yapılsın mı?')) return;
        localStorage.removeItem(GH_KEY);
        location.reload();
    });
    $('#ghDialog form').addEventListener('submit', submitGhDialog);
    $('#ghCancel').addEventListener('click', () => $('#ghDialog').close());
    $('#ghDisconnect').addEventListener('click', () => {
        if (!confirm('GitHub bağlantısı bu tarayıcıdan kaldırılsın mı? (Anahtar silinir, site etkilenmez.)')) return;
        gh = null; localStorage.removeItem(GH_KEY); $('#ghDialog').close(); if (onWeb) { location.reload(); return; } updateModeUI(); renderBanners();
    });

    (async function init() {
        updateModeUI();
        if (ghOn()) await loadFromGithub(false);
        try {
            const raw = localStorage.getItem(DRAFT_KEY);
            if (raw && raw !== JSON.stringify(original)) {
                draftOffer = JSON.parse(raw);
                // Eski taslaklarda ön okuma alanı yoksa kayıttaki ön okumayı koru
                if (draftOffer.contact && !draftOffer.contact.channels && original.contact) draftOffer.contact.channels = JSON.parse(JSON.stringify(original.contact.channels || []));
                (draftOffer.books || []).forEach(b => {
                    if (b.preview) return;
                    const o = (original.books || []).find(x => x.id === b.id);
                    if (o && o.preview) b.preview = JSON.parse(JSON.stringify(o.preview));
                });
            }
        } catch (e) {}
        if (fsSupported) {
            const saved = await idbGet('dir');
            if (saved) {
                dirHandle = saved;
                let perm = 'prompt';
                try { perm = await saved.queryPermission({ mode: 'readwrite' }); } catch (e) {}
                setFolderState('Bağlı: ' + saved.name + (perm === 'granted' ? '' : ' (kaydederken izin istenir)'), true);
            }
        }
        renderBanners();
        updateStatus();
        select('profile');
    })();
})();
