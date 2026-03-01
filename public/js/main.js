/* ============================================
   MAA BEAUTY PARLOR — Main JS (v2)
   ============================================ */

const API = '/api';
let allServices = [];
let allGallery = [];
let filteredGallery = [];
let activeCategory = 'all';
let activeSvcCat = 'all';
let currentLightbox = 0;
let starRating = 5;
const SERVICES_INITIAL = 3; // how many services to show before 'Show More'


document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('year').textContent = new Date().getFullYear();
    initNavbar();
    initScrollReveal();
    initStarRating();
    initContactForm();
    initReviewForm();
    initLightbox();
    initMobileNav();
    initBookingModal();

    loadSettings();
    loadServices();
    loadGallery();
    loadTestimonials();
});

/* ─── NAVBAR ─────────────────────────────── */
function initNavbar() {
    const navbar = document.getElementById('navbar');
    const links = document.querySelectorAll('.nav-link');
    const sections = document.querySelectorAll('section[id], .hero[id]');

    window.addEventListener('scroll', () => {
        navbar.classList.toggle('scrolled', window.scrollY > 60);

        // Active link on scroll
        let current = '';
        sections.forEach(sec => {
            const top = sec.offsetTop - 100;
            if (window.scrollY >= top) current = sec.getAttribute('id');
        });
        links.forEach(l => {
            l.classList.toggle('active', l.getAttribute('href') === `#${current}`);
        });
    }, { passive: true });
}

function initMobileNav() {
    const toggle = document.getElementById('navToggle');
    const menu = document.getElementById('navMenu');
    toggle.addEventListener('click', () => menu.classList.toggle('open'));
    document.querySelectorAll('.nav-link').forEach(l => {
        l.addEventListener('click', () => menu.classList.remove('open'));
    });
    document.addEventListener('click', (e) => {
        if (!toggle.contains(e.target) && !menu.contains(e.target))
            menu.classList.remove('open');
    });
}

/* ─── SCROLL REVEAL ──────────────────────── */
function initScrollReveal() {
    const obs = new IntersectionObserver((entries) => {
        entries.forEach(e => {
            if (e.isIntersecting) {
                e.target.classList.add('visible');
                obs.unobserve(e.target);
            }
        });
    }, { threshold: 0.05 });

    document.querySelectorAll('.reveal').forEach(el => {
        el.classList.add('hidden');
        obs.observe(el);
    });
}

/* ─── SETTINGS ─────────────────────────── */
async function loadSettings() {
    try {
        const res = await fetch(`${API}/settings`);
        const data = await res.json();
        if (!data.success) return;
        const s = data.data;

        // Nav & hero
        const name = s.parlor_name || 'Maa Beauty Parlor';
        setText('nav-parlor-name', name);
        setHeroText(s);

        // Stats
        setText('stat-experience', s.years_experience || '10+');
        setText('stat-clients', s.happy_clients || '5000+');
        setText('stat-services-count', s.services_count || '50+');
        setText('about-years', s.years_experience || '10+');
        setTextFallback('about-text', s.about_text, '');

        // Contact
        setText('contact-address', s.address);
        setText('contact-phone', s.phone);
        setText('contact-email', s.email);

        // Footer
        setText('footer-parlor-name', name);
        setText('footer-name-bottom', name);
        setText('footer-tagline', s.tagline || 'Your Beauty, Our Passion');
        setFooterContact(s);

        // Social links
        const wa = document.getElementById('whatsapp-link');
        if (wa && s.whatsapp) wa.href = `https://wa.me/${s.whatsapp.replace(/\D/g, '')}`;
        const fi = document.getElementById('footer-instagram');
        const ff = document.getElementById('footer-facebook');
        const fw = document.getElementById('footer-whatsapp');
        if (fi && s.instagram) fi.href = s.instagram;
        if (ff && s.facebook) ff.href = s.facebook;
        if (fw && s.whatsapp) fw.href = `https://wa.me/${s.whatsapp.replace(/\D/g, '')}`;

    } catch (e) { /* silently ignore */ }
}

function setHeroText(s) {
    const heroTitle = document.getElementById('hero-title');
    const heroSub = document.getElementById('hero-subtitle');
    if (s.hero_tagline && heroTitle) {
        heroTitle.innerHTML = `Where <span class="gradient-text">Beauty</span><br/>Meets <em>Perfection</em>`;
    }
    if (s.tagline && heroSub) heroSub.textContent = s.tagline;
}
function setText(id, val) { if (val) { const el = document.getElementById(id); if (el) el.textContent = val; } }
function setTextFallback(id, val, fb) { const el = document.getElementById(id); if (el) el.textContent = val || fb; }
function setFooterContact(s) {
    setText('footer-phone', s.phone ? `📞 ${s.phone}` : '');
    setText('footer-email', s.email ? `✉️ ${s.email}` : '');
    setText('footer-address', s.address ? `📍 ${s.address}` : '');
}

/* ─── SERVICES ─────────────────────────── */
async function loadServices() {
    try {
        const res = await fetch(`${API}/services`);
        const data = await res.json();
        allServices = data.data || [];
        buildServiceTabs();
        renderServices('all');
        populateServiceDropdowns();
    } catch (e) {
        document.getElementById('servicesGrid').innerHTML =
            `<div class="services-empty" style="grid-column:1/-1"><span>⚠️</span><p>Unable to load services</p></div>`;
    }
}

function buildServiceTabs() {
    const tabs = document.getElementById('servicesTabs');
    const cats = ['all', ...new Set(allServices.map(s => s.category))];
    tabs.innerHTML = cats.map(c => `
    <button class="svc-tab ${c === 'all' ? 'active' : ''}" data-cat="${c}">
      ${c === 'all' ? '✦ All Services' : c}
    </button>
  `).join('');

    tabs.querySelectorAll('.svc-tab').forEach(btn => {
        btn.addEventListener('click', () => {
            tabs.querySelectorAll('.svc-tab').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            renderServices(btn.dataset.cat);
        });
    });
}

function renderServices(cat) {
    activeSvcCat = cat;
    const container = document.getElementById('servicesContainer');
    const grid = document.getElementById('servicesGrid');
    const filtered = cat === 'all' ? allServices : allServices.filter(s => s.category === cat);

    if (!filtered.length) {
        grid.innerHTML = `<div class="services-empty" style="grid-column:1/-1"><span>💄</span><p>No services in this category yet</p></div>`;
        // Hide show more button
        const existing = document.getElementById('showMoreServicesBtn');
        if (existing) existing.remove();
        return;
    }

    // Build all cards
    grid.innerHTML = filtered.map((s, i) => {
        const hidden = i >= SERVICES_INITIAL ? ' service-card-hidden' : '';
        return `
        <div class="service-card reveal${hidden}" style="animation-delay:${i * 60}ms" data-svc-index="${i}">
          <div class="service-card-top">
            <div class="service-icon-wrap">${s.icon || '\u2728'}</div>
            <span class="service-category">${s.category}</span>
          </div>
          <div class="service-name">${s.name}</div>
          <p class="service-desc">${s.description}</p>
          <div class="service-meta">
            <div class="service-price">
              From <span class="price-val">₹${Number(s.price_from || 0).toLocaleString('en-IN')}</span>
            </div>
            ${s.duration ? `<div class="service-badges"><span class="service-duration">\u23f1 ${s.duration}</span></div>` : ''}
          </div>
        </div>`;
    }).join('');

    // Show More / Show Less button
    let showMoreBtn = document.getElementById('showMoreServicesBtn');
    if (!showMoreBtn) {
        showMoreBtn = document.createElement('div');
        showMoreBtn.id = 'showMoreServicesBtn';
        showMoreBtn.className = 'show-more-services';
        container.appendChild(showMoreBtn);
    }

    if (filtered.length <= SERVICES_INITIAL) {
        showMoreBtn.style.display = 'none';
    } else {
        showMoreBtn.style.display = 'block';
        let expanded = false;
        const updateBtn = () => {
            showMoreBtn.innerHTML = expanded
                ? `<button class="show-more-btn" id="toggleSvcBtn"><span>\u2715</span> Show Less</button>`
                : `<button class="show-more-btn" id="toggleSvcBtn"><span>\u25bc</span> Show ${filtered.length - SERVICES_INITIAL} More Services</button>`;
            const hidden = grid.querySelectorAll('.service-card-hidden');
            hidden.forEach(card => {
                card.style.display = expanded ? '' : 'none';
            });
            document.getElementById('toggleSvcBtn').addEventListener('click', () => {
                expanded = !expanded;
                updateBtn();
                if (expanded) initScrollReveal();
            });
        };
        // Initially hide extra cards
        updateBtn();
    }

    initScrollReveal();
}

function populateServiceDropdowns() {
    ['contactService', 'reviewService'].forEach(id => {
        const sel = document.getElementById(id);
        if (!sel) return;
        const base = sel.innerHTML;
        sel.innerHTML = base + allServices.map(s => `<option value="${s.name}">${s.name}</option>`).join('');
    });
    // Footer services
    const list = document.getElementById('footer-services-list');
    if (list && allServices.length) {
        list.innerHTML = allServices.slice(0, 6).map(s => `<li>${s.name}</li>`).join('');
    }
}

/* ─── GALLERY ──────────────────────────── */
async function loadGallery() {
    try {
        const [galleryRes, catsRes] = await Promise.all([
            fetch(`${API}/gallery`),
            fetch(`${API}/gallery/categories`)
        ]);
        const galleryData = await galleryRes.json();
        const catsData = await catsRes.json();

        allGallery = galleryData.data || [];
        filteredGallery = [...allGallery];

        buildGalleryFilters(catsData.data || []);
        renderGallery(allGallery);
    } catch (e) {
        document.getElementById('galleryGrid').innerHTML =
            `<div class="gallery-empty"><span class="gallery-empty-icon">📷</span><h3>Gallery unavailable</h3></div>`;
    }
}

function buildGalleryFilters(cats) {
    const filtersEl = document.getElementById('galleryFilters');
    const allCats = ['all', ...cats];
    filtersEl.innerHTML = allCats.map(c => `
    <button class="filter-btn ${c === 'all' ? 'active' : ''}" data-filter="${c}">
      ${c === 'all' ? '✦ All' : c}
    </button>
  `).join('');

    filtersEl.querySelectorAll('.filter-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            filtersEl.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            const f = btn.dataset.filter;
            filteredGallery = f === 'all' ? allGallery : allGallery.filter(img => img.category === f);
            renderGallery(filteredGallery);
        });
    });
}

function renderGallery(images) {
    const grid = document.getElementById('galleryGrid');

    if (!images.length) {
        grid.innerHTML = `
      <div class="gallery-empty">
        <span class="gallery-empty-icon">📸</span>
        <h3>Gallery Coming Soon</h3>
        <p>Beautiful work by our artists will be showcased here — check back soon!</p>
      </div>`;
        return;
    }

    grid.innerHTML = images.map((item, i) => {
        const isVideo = item.media_type === 'video';
        const mediaEl = isVideo
            ? `<video src="${item.image_url}" muted preload="metadata" playsinline></video>
         <div class="gallery-play-btn">▶</div>
         <div class="gallery-type-chip">🎥 Video</div>`
            : `<img src="${item.image_url}" alt="${item.title}" loading="lazy" />`;

        return `
      <div class="gallery-item ${item.is_featured ? 'featured' : ''}" onclick="openLightbox(${i})">
        ${mediaEl}
        <div class="gallery-overlay">
          <h4>${item.title}</h4>
          <span>${item.category}</span>
        </div>
        <div class="gallery-zoom-icon">${isVideo ? '▶' : '🔍'}</div>
      </div>
    `;
    }).join('');
}

/* ─── LIGHTBOX ─────────────────────────── */
function initLightbox() {
    const lb = document.getElementById('lightbox');
    const close = document.getElementById('lightboxClose');
    const prev = document.getElementById('lightboxPrev');
    const next = document.getElementById('lightboxNext');

    close.addEventListener('click', closeLightbox);
    lb.addEventListener('click', e => { if (e.target === lb) closeLightbox(); });
    prev.addEventListener('click', () => showLightbox(currentLightbox - 1));
    next.addEventListener('click', () => showLightbox(currentLightbox + 1));

    document.addEventListener('keydown', e => {
        if (!lb.classList.contains('active')) return;
        if (e.key === 'Escape') closeLightbox();
        if (e.key === 'ArrowLeft') showLightbox(currentLightbox - 1);
        if (e.key === 'ArrowRight') showLightbox(currentLightbox + 1);
    });
}

window.openLightbox = function (idx) {
    currentLightbox = idx;
    showLightbox(idx);
};

function showLightbox(idx) {
    const imgs = filteredGallery.length ? filteredGallery : allGallery;
    if (!imgs.length) return;
    currentLightbox = ((idx % imgs.length) + imgs.length) % imgs.length;
    const item = imgs[currentLightbox];
    const isVideo = item.media_type === 'video';

    const lbImg = document.getElementById('lightboxImg');
    let lbVideo = document.getElementById('lightboxVideo');

    // Create video element lazily
    if (!lbVideo) {
        lbVideo = document.createElement('video');
        lbVideo.id = 'lightboxVideo';
        lbVideo.controls = true;
        lbVideo.autoplay = true;
        lbVideo.style.cssText = 'max-width:90vw;max-height:80vh;border-radius:12px;display:none;';
        lbImg.parentNode.insertBefore(lbVideo, lbImg);
    }

    if (isVideo) {
        lbVideo.src = item.image_url;
        lbVideo.style.display = 'block';
        lbImg.style.display = 'none';
    } else {
        lbImg.src = item.image_url;
        lbImg.alt = item.title;
        lbImg.style.display = 'block';
        lbVideo.style.display = 'none';
        lbVideo.src = '';
    }

    document.getElementById('lightboxTitle').textContent = item.title;
    document.getElementById('lightboxCategory').textContent =
        `${item.category}${isVideo ? ' · 🎥 Video' : ''}`;
    document.getElementById('lightbox').classList.add('active');
    document.body.style.overflow = 'hidden';
}

function closeLightbox() {
    document.getElementById('lightbox').classList.remove('active');
    document.body.style.overflow = '';
    // Pause video if playing
    const lbVideo = document.getElementById('lightboxVideo');
    if (lbVideo) { lbVideo.pause(); lbVideo.src = ''; }
}

/* ─── TESTIMONIALS ─────────────────────── */
async function loadTestimonials() {
    const track = document.getElementById('testimonialsTrack');
    try {
        const res = await fetch(`${API}/testimonials`);
        const data = await res.json();
        const list = data.data || [];

        if (!list.length) {
            track.innerHTML = `<div class="testi-loading" style="grid-column:1/-1"><p>No reviews yet. Be the first to leave one! 💖</p></div>`;
            return;
        }

        track.innerHTML = list.map(t => `
      <div class="testi-card reveal">
        <div class="testi-stars">${'★'.repeat(t.rating)}${'☆'.repeat(5 - t.rating)}</div>
        <p class="testi-text">${t.review}</p>
        <div class="testi-author">
          <div class="testi-avatar">${t.customer_name.charAt(0).toUpperCase()}</div>
          <div>
            <div class="testi-name">${t.customer_name}</div>
            ${t.service_taken ? `<div class="testi-service">${t.service_taken}</div>` : ''}
          </div>
        </div>
      </div>
    `).join('');

        initScrollReveal();
    } catch (e) {
        track.innerHTML = `<div class="testi-loading" style="grid-column:1/-1"><p>Unable to load reviews</p></div>`;
    }
}

/* ─── STAR RATING ──────────────────────── */
function initStarRating() {
    const stars = document.querySelectorAll('#starRating .star');
    stars.forEach(star => {
        star.addEventListener('mouseover', () => {
            const val = +star.dataset.val;
            stars.forEach(s => s.classList.toggle('active', +s.dataset.val <= val));
        });
        star.addEventListener('click', () => {
            starRating = +star.dataset.val;
            stars.forEach(s => s.classList.toggle('active', +s.dataset.val <= starRating));
        });
        star.addEventListener('mouseleave', () => {
            stars.forEach(s => s.classList.toggle('active', +s.dataset.val <= starRating));
        });
    });
}

/* ─── REVIEW FORM ──────────────────────── */
function initReviewForm() {
    document.getElementById('reviewForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const btn = document.getElementById('reviewSubmitBtn');
        const msg = document.getElementById('reviewMsg');
        btn.disabled = true;
        btn.textContent = 'Submitting…';

        try {
            const res = await fetch(`${API}/testimonials`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    customer_name: document.getElementById('reviewName').value.trim(),
                    rating: starRating,
                    review: document.getElementById('reviewText').value.trim(),
                    service_taken: document.getElementById('reviewService').value,
                })
            });
            const data = await res.json();
            msg.style.display = 'block';
            if (data.success) {
                msg.className = 'form-msg success';
                msg.textContent = '✅ ' + data.message;
                e.target.reset();
                starRating = 5;
                document.querySelectorAll('#starRating .star').forEach(s => s.classList.toggle('active', +s.dataset.val === 5));
            } else {
                msg.className = 'form-msg error';
                msg.textContent = '❌ ' + data.message;
            }
        } catch (err) {
            msg.style.display = 'block';
            msg.className = 'form-msg error';
            msg.textContent = '❌ Server error. Please try again.';
        } finally {
            btn.disabled = false;
            btn.textContent = 'Submit Review ✨';
            setTimeout(() => { msg.style.display = 'none'; }, 6000);
        }
    });
}

/* ─── CONTACT FORM ─────────────────────── */
function initContactForm() {
    document.getElementById('contactForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const btn = document.getElementById('contactSubmitBtn');
        const msg = document.getElementById('contactMsg');
        btn.disabled = true;
        btn.querySelector('span').textContent = 'Sending…';

        try {
            const res = await fetch(`${API}/contact`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    name: document.getElementById('contactName').value.trim(),
                    phone: document.getElementById('contactPhone').value.trim(),
                    email: document.getElementById('contactEmail').value.trim(),
                    service: document.getElementById('contactService').value,
                    message: document.getElementById('contactMessage').value.trim(),
                })
            });
            const data = await res.json();
            msg.style.display = 'block';
            if (data.success) {
                msg.className = 'form-msg success';
                msg.textContent = '✅ ' + data.message;
                e.target.reset();
                showToast('Message sent! We\'ll call you soon 💖');
            } else {
                msg.className = 'form-msg error';
                msg.textContent = '❌ ' + data.message;
            }
        } catch (err) {
            msg.style.display = 'block';
            msg.className = 'form-msg error';
            msg.textContent = '❌ Server error. Please try again.';
        } finally {
            btn.disabled = false;
            btn.querySelector('span').textContent = 'Send Message';
            setTimeout(() => { msg.style.display = 'none'; }, 6000);
        }
    });
}

/* ─── BOOKING MODAL ────────────────────── */
function initBookingModal() {
    const modal = document.getElementById('bookingModal');
    if (!modal) return;

    // Close on backdrop click
    modal.addEventListener('click', (e) => {
        if (e.target === modal) closeBookingModal();
    });
    document.getElementById('bookingModalClose').addEventListener('click', closeBookingModal);

    // Escape key
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && modal.classList.contains('active')) closeBookingModal();
    });

    // Form submit — reuse contact API
    document.getElementById('bookingForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const btn = document.getElementById('bookingSubmitBtn');
        const msg = document.getElementById('bookingMsg');
        btn.disabled = true;
        btn.textContent = 'Sending…';

        try {
            const res = await fetch(`${API}/contact`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    name: document.getElementById('bookingName').value.trim(),
                    phone: document.getElementById('bookingPhone').value.trim(),
                    email: document.getElementById('bookingEmail').value.trim(),
                    service: document.getElementById('bookingService').value,
                    message: `Preferred date/time: ${document.getElementById('bookingDate').value}. ${document.getElementById('bookingNote').value}`.trim(),
                })
            });
            const data = await res.json();
            if (data.success) {
                msg.className = 'form-msg success';
                msg.textContent = '✅ Booking request sent! We will call you shortly to confirm.';
                msg.style.display = 'block';
                e.target.reset();
                showToast('Booking confirmed! 💖 We will call you soon.');
                setTimeout(closeBookingModal, 3000);
            } else {
                msg.className = 'form-msg error';
                msg.textContent = '❌ ' + data.message;
                msg.style.display = 'block';
            }
        } catch (err) {
            msg.className = 'form-msg error';
            msg.textContent = '❌ Server error. Please try again.';
            msg.style.display = 'block';
        } finally {
            btn.disabled = false;
            btn.textContent = 'Confirm Booking 💖';
            setTimeout(() => { msg.style.display = 'none'; }, 7000);
        }
    });
}

// Proper function declaration — hoisted, globally accessible
function openBookingModal(serviceName) {
    serviceName = serviceName || '';
    const modal = document.getElementById('bookingModal');
    if (!modal) return;

    const sel = document.getElementById('bookingService');
    // Populate with current services if empty
    if (sel.options.length <= 1 && allServices.length) {
        sel.innerHTML = '<option value="">Select a service…</option>' +
            allServices.map(s => `<option value="${s.name}">${s.name}</option>`).join('');
    }
    if (serviceName) sel.value = serviceName;

    // Set min date to today
    const dateInput = document.getElementById('bookingDate');
    if (dateInput) dateInput.min = new Date().toISOString().split('T')[0];

    const msg = document.getElementById('bookingMsg');
    if (msg) msg.style.display = 'none';

    modal.classList.add('active');
    document.body.style.overflow = 'hidden';

    // Focus name field
    setTimeout(() => {
        const n = document.getElementById('bookingName');
        if (n) n.focus();
    }, 280);
}

function closeBookingModal() {
    document.getElementById('bookingModal').classList.remove('active');
    document.body.style.overflow = '';
}

/* ─── TOAST ────────────────────────────── */
function showToast(msg, type = 'success') {
    const t = document.getElementById('toast');
    t.textContent = msg;
    t.className = `toast show ${type}`;
    setTimeout(() => t.classList.remove('show'), 4000);
}
