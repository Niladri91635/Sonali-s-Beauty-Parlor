/* ============================================
   MAA BEAUTY PARLOR - Admin Panel JS
   ============================================ */

const API = '/api';
let authToken = localStorage.getItem('maa_admin_token');
let currentPage = 'dashboard';

// ============ INIT ============
document.addEventListener('DOMContentLoaded', () => {
    if (authToken) {
        showAdminPanel();
    } else {
        showLoginScreen();
    }
    initLoginForm();
    initSidebar();
    initLogout();
    initUploadForm();
    initServiceForm();
    initSettingsForm();
    initPasswordForm();
});

// ============ AUTH ============
function showLoginScreen() {
    document.getElementById('loginScreen').style.display = 'flex';
    document.getElementById('adminLayout').style.display = 'none';
}

function showAdminPanel() {
    document.getElementById('loginScreen').style.display = 'none';
    document.getElementById('adminLayout').style.display = 'flex';
    const username = localStorage.getItem('maa_admin_user') || 'Admin';
    document.getElementById('topbarUsername').textContent = username;
    loadDashboard();
    goTo('dashboard');
}

function initLoginForm() {
    document.getElementById('loginForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const btn = document.getElementById('loginBtn');
        const msg = document.getElementById('loginMsg');
        btn.disabled = true;
        btn.textContent = 'Signing in...';

        try {
            const res = await fetch(`${API}/auth/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    username: document.getElementById('loginUsername').value.trim(),
                    password: document.getElementById('loginPassword').value,
                })
            });
            const data = await res.json();
            if (data.success) {
                authToken = data.token;
                localStorage.setItem('maa_admin_token', data.token);
                localStorage.setItem('maa_admin_user', data.username);
                showAdminPanel();
            } else {
                showMsg(msg, '❌ ' + data.message, 'error');
            }
        } catch (err) {
            showMsg(msg, '❌ Server error. Make sure the server is running.', 'error');
        } finally {
            btn.disabled = false;
            btn.textContent = 'Sign In';
        }
    });
}

function initLogout() {
    document.getElementById('logoutBtn').addEventListener('click', () => {
        localStorage.removeItem('maa_admin_token');
        localStorage.removeItem('maa_admin_user');
        authToken = null;
        showAdminToast('Logged out successfully');
        setTimeout(() => showLoginScreen(), 800);
    });
}

function togglePassword() {
    const input = document.getElementById('loginPassword');
    input.type = input.type === 'password' ? 'text' : 'password';
}

// ============ NAVIGATION ============
function initSidebar() {
    document.querySelectorAll('.nav-item[data-page]').forEach(item => {
        item.addEventListener('click', (e) => {
            e.preventDefault();
            goTo(item.dataset.page);
            document.getElementById('sidebar').classList.remove('open');
        });
    });

    document.getElementById('sidebarToggle').addEventListener('click', () => {
        document.getElementById('sidebar').classList.toggle('open');
    });
}

function goTo(page) {
    currentPage = page;
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));

    const pageEl = document.getElementById(`page-${page}`);
    const navEl = document.getElementById(`nav-${page}`);
    if (pageEl) pageEl.classList.add('active');
    if (navEl) navEl.classList.add('active');

    const titles = {
        dashboard: 'Dashboard', gallery: 'Gallery Management',
        services: 'Services Management', testimonials: 'Reviews Management',
        messages: 'Customer Messages', settings: 'Site Settings'
    };
    document.getElementById('topbarTitle').textContent = titles[page] || page;

    // Load data for page
    if (page === 'gallery') loadAdminGallery();
    if (page === 'services') loadAdminServices();
    if (page === 'testimonials') loadAdminTestimonials();
    if (page === 'messages') loadAdminMessages();
    if (page === 'settings') loadAdminSettings();
}

// ============ AUTHENTICATED FETCH ============
async function authFetch(url, options = {}) {
    const res = await fetch(url, {
        ...options,
        headers: {
            ...options.headers,
            'Authorization': `Bearer ${authToken}`
        }
    });
    if (res.status === 401 || res.status === 403) {
        localStorage.removeItem('maa_admin_token');
        authToken = null;
        showLoginScreen();
        throw new Error('Authentication expired');
    }
    return res;
}

// ============ DASHBOARD ============
async function loadDashboard() {
    try {
        const res = await authFetch(`${API}/settings/stats`);
        const data = await res.json();
        if (!data.success) return;
        const s = data.data;

        document.getElementById('d-gallery').textContent = s.galleryCount;
        document.getElementById('d-services').textContent = s.servicesCount;
        document.getElementById('d-messages').textContent = s.messagesCount;
        document.getElementById('d-testimonials').textContent = s.testimonialsCount;

        if (s.unreadMessages > 0) {
            document.getElementById('d-unread').textContent = `${s.unreadMessages} new`;
            document.getElementById('d-unread').style.display = 'inline-block';
            document.getElementById('unreadBadge').textContent = s.unreadMessages;
            document.getElementById('unreadBadge').style.display = 'inline-block';
        }
        if (s.pendingTestimonials > 0) {
            document.getElementById('d-pending').textContent = `${s.pendingTestimonials} pending`;
            document.getElementById('d-pending').style.display = 'inline-block';
            document.getElementById('pendingBadge').textContent = s.pendingTestimonials;
            document.getElementById('pendingBadge').style.display = 'inline-block';
        }
    } catch (e) {
        console.warn('Dashboard load error:', e);
    }
}

// ============ GALLERY ============
async function loadAdminGallery() {
    const grid = document.getElementById('adminGalleryGrid');
    grid.innerHTML = '<div class="loading-state"><div class="spinner"></div><p>Loading gallery...</p></div>';

    try {
        const res = await authFetch(`${API}/gallery`);
        const data = await res.json();

        if (!data.data || !data.data.length) {
            grid.innerHTML = '<div class="empty-state"><span>📸</span><p>No media yet. Upload your first photo or video!</p></div>';
            return;
        }

        grid.innerHTML = data.data.map(item => {
            const isVideo = item.media_type === 'video';
            const mediaEl = isVideo
                ? `<video src="${item.image_url}" muted preload="metadata" style="width:100%;height:100%;object-fit:cover;"></video>`
                : `<img src="${item.image_url}" alt="${item.title}" loading="lazy" />`;

            return `
              <div class="admin-gallery-item" id="gitem-${item.id}">
                ${mediaEl}
                ${item.is_featured ? '<span class="featured-badge">⭐ Featured</span>' : ''}
                ${isVideo ? '<span class="video-type-badge">🎥 Video</span>' : ''}
                <div class="admin-gallery-info">
                  <h4>${item.title}</h4>
                  <span>${item.category}</span>
                </div>
                <div class="admin-gallery-overlay">
                  <button class="btn btn-danger btn-sm" onclick="deleteGalleryImage(${item.id}, '${item.title}')">🗑 Delete</button>
                </div>
              </div>
            `;
        }).join('');
    } catch (e) {
        grid.innerHTML = '<div class="empty-state"><span>❌</span><p>Failed to load gallery</p></div>';
    }
}

// ============ MEDIA TAB SWITCH ============
window.switchMediaTab = function (type) {
    const tabImg = document.getElementById('tabImage');
    const tabVid = document.getElementById('tabVideo');
    const fileInput = document.getElementById('imageFile');
    const icon = document.getElementById('uploadIcon');
    const hintMain = document.getElementById('uploadHintMain');
    const hintSub = document.getElementById('uploadHintSub');

    if (type === 'video') {
        tabImg.classList.remove('active');
        tabVid.classList.add('active');
        fileInput.accept = 'video/mp4,video/webm,video/quicktime,video/avi,video/*';
        icon.textContent = '🎥';
        hintMain.textContent = 'Click or drag to select a video';
        hintSub.textContent = 'MP4, WebM, MOV up to 100MB';
    } else {
        tabVid.classList.remove('active');
        tabImg.classList.add('active');
        fileInput.accept = 'image/*';
        icon.textContent = '📷';
        hintMain.textContent = 'Click or drag to select a photo';
        hintSub.textContent = 'JPG, PNG, WEBP up to 100MB';
    }
    // Reset preview
    fileInput.value = '';
    document.getElementById('imagePreview').style.display = 'none';
    document.getElementById('videoPreview').style.display = 'none';
    document.getElementById('uploadPlaceholder').style.display = 'flex';
};

// Upload Form
function initUploadForm() {
    const fileInput = document.getElementById('imageFile');
    const imgPreview = document.getElementById('imagePreview');
    const vidPreview = document.getElementById('videoPreview');
    const placeholder = document.getElementById('uploadPlaceholder');
    const uploadArea = document.getElementById('uploadArea');

    fileInput.addEventListener('change', () => {
        const file = fileInput.files[0];
        if (!file) return;

        placeholder.style.display = 'none';

        if (file.type.startsWith('video/')) {
            // Video preview
            vidPreview.src = URL.createObjectURL(file);
            vidPreview.style.display = 'block';
            imgPreview.style.display = 'none';
        } else {
            // Image preview
            const reader = new FileReader();
            reader.onload = (e) => {
                imgPreview.src = e.target.result;
                imgPreview.style.display = 'block';
                vidPreview.style.display = 'none';
            };
            reader.readAsDataURL(file);
        }
    });

    // Drag and drop
    uploadArea.addEventListener('dragover', (e) => {
        e.preventDefault();
        uploadArea.style.borderColor = '#e91e8c';
    });
    uploadArea.addEventListener('dragleave', () => {
        uploadArea.style.borderColor = '';
    });
    uploadArea.addEventListener('drop', (e) => {
        e.preventDefault();
        uploadArea.style.borderColor = '';
        const file = e.dataTransfer.files[0];
        if (!file) return;
        fileInput.files = e.dataTransfer.files;
        placeholder.style.display = 'none';
        if (file.type.startsWith('video/')) {
            vidPreview.src = URL.createObjectURL(file);
            vidPreview.style.display = 'block';
            imgPreview.style.display = 'none';
        } else {
            const reader = new FileReader();
            reader.onload = (ev) => {
                imgPreview.src = ev.target.result;
                imgPreview.style.display = 'block';
                vidPreview.style.display = 'none';
            };
            reader.readAsDataURL(file);
        }
    });

    document.getElementById('uploadForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const btn = document.getElementById('uploadSubmitBtn');
        const msg = document.getElementById('uploadMsg');
        const progress = document.getElementById('uploadProgress');
        const progressBar = document.getElementById('progressBar');

        if (!fileInput.files[0]) {
            showMsg(msg, 'Please select a photo or video file.', 'error');
            return;
        }

        const formData = new FormData();
        formData.append('image', fileInput.files[0]);
        formData.append('title', document.getElementById('uploadTitle').value.trim());
        formData.append('category', document.getElementById('uploadCategory').value.trim());
        formData.append('description', document.getElementById('uploadDesc').value.trim());
        formData.append('is_featured', document.getElementById('uploadFeatured').value);

        btn.disabled = true;
        btn.textContent = '⏳ Uploading...';
        progress.style.display = 'block';

        // Fake progress animation
        let prog = 0;
        const progInterval = setInterval(() => {
            prog = Math.min(prog + 5, 85);
            progressBar.style.width = prog + '%';
        }, 200);

        try {
            const res = await authFetch(`${API}/gallery`, {
                method: 'POST',
                body: formData
            });
            const data = await res.json();

            clearInterval(progInterval);
            progressBar.style.width = '100%';

            if (data.success) {
                showMsg(msg, '✅ ' + data.message, 'success');
                showAdminToast(data.message + ' 🎉', 'success');
                e.target.reset();
                imgPreview.style.display = 'none';
                vidPreview.style.display = 'none';
                placeholder.style.display = 'flex';
                setTimeout(() => {
                    document.getElementById('uploadModal').classList.remove('active');
                    loadAdminGallery();
                    loadDashboard();
                    progress.style.display = 'none';
                    progressBar.style.width = '0%';
                }, 1500);
            } else {
                clearInterval(progInterval);
                progress.style.display = 'none';
                showMsg(msg, '❌ ' + data.message, 'error');
            }
        } catch (err) {
            clearInterval(progInterval);
            progress.style.display = 'none';
            showMsg(msg, '❌ Upload failed. Please try again.', 'error');
        } finally {
            btn.disabled = false;
            btn.textContent = '📤 Upload';
        }
    });
}

async function deleteGalleryImage(id, title) {
    // Show inline confirmation overlay on the card — avoids blocked confirm() dialog
    const card = document.getElementById(`gitem-${id}`);
    if (!card) return;

    // If already confirming, skip
    if (card.querySelector('.delete-confirm-overlay')) return;

    const overlay = document.createElement('div');
    overlay.className = 'delete-confirm-overlay';
    overlay.innerHTML = `
        <div class="delete-confirm-box">
            <p>🗑 Delete <strong>${title}</strong>?</p>
            <div class="delete-confirm-btns">
                <button class="btn btn-danger btn-sm" id="confirmYes-${id}">Yes, Delete</button>
                <button class="btn btn-secondary btn-sm" id="confirmNo-${id}">Cancel</button>
            </div>
        </div>`;
    card.appendChild(overlay);

    document.getElementById(`confirmNo-${id}`).addEventListener('click', () => overlay.remove());

    document.getElementById(`confirmYes-${id}`).addEventListener('click', async () => {
        overlay.innerHTML = '<div class="delete-confirm-box"><p>⏳ Deleting…</p></div>';
        try {
            const res = await authFetch(`${API}/gallery/${id}`, { method: 'DELETE' });
            const data = await res.json();
            if (data.success) {
                card.style.transition = 'opacity 0.3s, transform 0.3s';
                card.style.opacity = '0';
                card.style.transform = 'scale(0.85)';
                setTimeout(() => { card.remove(); loadDashboard(); }, 320);
                showAdminToast('🗑 Deleted successfully', 'success');
            } else {
                overlay.remove();
                showAdminToast('❌ Delete failed: ' + data.message, 'error');
            }
        } catch (e) {
            overlay.remove();
            showAdminToast('❌ Server error during delete', 'error');
        }
    });
}

// ============ SERVICES ============
async function loadAdminServices() {
    const list = document.getElementById('adminServicesList');
    list.innerHTML = '<div class="loading-state"><div class="spinner"></div><p>Loading services...</p></div>';

    try {
        const res = await authFetch(`${API}/services`);
        const data = await res.json();

        if (!data.data || !data.data.length) {
            list.innerHTML = '<div class="empty-state"><span>💄</span><p>No services yet. Add your first service!</p></div>';
            return;
        }

        list.innerHTML = data.data.map(s => `
      <div class="service-row" id="srow-${s.id}">
        <span class="service-row-icon">${s.icon}</span>
        <div class="service-row-info">
          <h4>${s.name}</h4>
          <p>${s.category} · ${s.duration}</p>
        </div>
        <span class="service-row-price">₹${Number(s.price_from).toLocaleString()} - ₹${Number(s.price_to).toLocaleString()}</span>
        <div class="service-row-actions">
          <button class="btn btn-secondary btn-sm" onclick='editService(${JSON.stringify(s)})'>✏️ Edit</button>
          <button class="btn btn-danger btn-sm" onclick="deleteService(${s.id}, '${s.name}')">🗑</button>
        </div>
      </div>
    `).join('');
    } catch (e) {
        list.innerHTML = '<div class="empty-state"><span>❌</span><p>Failed to load services</p></div>';
    }
}

function openServiceModal(service = null) {
    document.getElementById('serviceId').value = service ? service.id : '';
    document.getElementById('serviceModalTitle').textContent = service ? '✏️ Edit Service' : '💄 Add Service';
    document.getElementById('serviceName').value = service ? service.name : '';
    document.getElementById('serviceCategory').value = service ? service.category : '';
    document.getElementById('serviceDesc').value = service ? service.description : '';
    document.getElementById('servicePriceFrom').value = service ? service.price_from : '';
    document.getElementById('servicePriceTo').value = service ? service.price_to : '';
    document.getElementById('serviceDuration').value = service ? service.duration : '';
    document.getElementById('serviceIcon').value = service ? service.icon : '✨';
    document.getElementById('serviceModal').classList.add('active');
}

function closeServiceModal() {
    document.getElementById('serviceModal').classList.remove('active');
    document.getElementById('serviceForm').reset();
}

function editService(service) {
    openServiceModal(service);
}

function initServiceForm() {
    document.getElementById('serviceForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const btn = document.getElementById('serviceSubmitBtn');
        const msg = document.getElementById('serviceMsg');
        const id = document.getElementById('serviceId').value;

        const body = {
            name: document.getElementById('serviceName').value.trim(),
            category: document.getElementById('serviceCategory').value.trim(),
            description: document.getElementById('serviceDesc').value.trim(),
            price_from: document.getElementById('servicePriceFrom').value,
            price_to: document.getElementById('servicePriceTo').value,
            duration: document.getElementById('serviceDuration').value.trim(),
            icon: document.getElementById('serviceIcon').value.trim() || '✨',
        };

        btn.disabled = true;
        btn.textContent = 'Saving...';

        try {
            const res = await authFetch(
                id ? `${API}/services/${id}` : `${API}/services`,
                {
                    method: id ? 'PUT' : 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(body)
                }
            );
            const data = await res.json();
            if (data.success) {
                showMsg(msg, '✅ ' + data.message, 'success');
                showAdminToast(data.message, 'success');
                setTimeout(() => {
                    closeServiceModal();
                    loadAdminServices();
                    loadDashboard();
                }, 1000);
            } else {
                showMsg(msg, '❌ ' + data.message, 'error');
            }
        } catch (err) {
            showMsg(msg, '❌ Server error', 'error');
        } finally {
            btn.disabled = false;
            btn.textContent = 'Save Service';
        }
    });
}

async function deleteService(id, name) {
    const row = document.getElementById(`srow-${id}`);
    inlineConfirm(row, `Delete "${name}"?`, async () => {
        try {
            const res = await authFetch(`${API}/services/${id}`, { method: 'DELETE' });
            const data = await res.json();
            if (data.success) {
                row.style.transition = 'opacity 0.3s';
                row.style.opacity = '0';
                setTimeout(() => { row.remove(); loadDashboard(); }, 300);
                showAdminToast('💄 Service deleted', 'success');
            } else {
                showAdminToast('❌ Delete failed: ' + data.message, 'error');
            }
        } catch (e) {
            showAdminToast('❌ Server error during delete', 'error');
        }
    });
}

// ============ TESTIMONIALS ============
async function loadAdminTestimonials() {
    const list = document.getElementById('adminReviewsList');
    list.innerHTML = '<div class="loading-state"><div class="spinner"></div><p>Loading reviews...</p></div>';

    try {
        const res = await authFetch(`${API}/testimonials/all`);
        const data = await res.json();

        if (!data.data || !data.data.length) {
            list.innerHTML = '<div class="empty-state"><span>⭐</span><p>No reviews yet</p></div>';
            return;
        }

        list.innerHTML = data.data.map(t => `
      <div class="review-row ${t.is_approved ? 'approved' : 'pending'}" id="rrow-${t.id}">
        <div class="review-header">
          <div>
            <div class="review-author">${t.customer_name}</div>
            ${t.service_taken ? `<div class="review-service">${t.service_taken}</div>` : ''}
          </div>
          <div class="review-stars">${'★'.repeat(t.rating)}</div>
        </div>
        <p class="review-text">"${t.review}"</p>
        <div class="review-footer">
          <span class="review-status ${t.is_approved ? 'approved' : 'pending'}">
            ${t.is_approved ? '✅ Approved' : '⏳ Pending'}
          </span>
          <div class="review-actions">
            ${!t.is_approved ? `<button class="btn btn-success btn-sm" onclick="approveTestimonial(${t.id})">✅ Approve</button>` : ''}
            <button class="btn btn-danger btn-sm" onclick="deleteTestimonial(${t.id})">🗑 Delete</button>
          </div>
        </div>
      </div>
    `).join('');
    } catch (e) {
        list.innerHTML = '<div class="empty-state"><span>❌</span><p>Failed to load reviews</p></div>';
    }
}

async function approveTestimonial(id) {
    try {
        const res = await authFetch(`${API}/testimonials/${id}/approve`, { method: 'PUT' });
        const data = await res.json();
        if (data.success) {
            showAdminToast('Review approved! ✅', 'success');
            loadAdminTestimonials();
            loadDashboard();
        }
    } catch (e) {
        showAdminToast('❌ Failed', 'error');
    }
}

async function deleteTestimonial(id) {
    const row = document.getElementById(`rrow-${id}`);
    inlineConfirm(row, 'Delete this review?', async () => {
        try {
            const res = await authFetch(`${API}/testimonials/${id}`, { method: 'DELETE' });
            const data = await res.json();
            if (data.success) {
                row.style.transition = 'opacity 0.3s';
                row.style.opacity = '0';
                setTimeout(() => row.remove(), 300);
                showAdminToast('Review deleted', 'success');
            } else {
                showAdminToast('❌ Delete failed', 'error');
            }
        } catch (e) {
            showAdminToast('❌ Server error', 'error');
        }
    });
}

// ============ MESSAGES ============
async function loadAdminMessages() {
    const list = document.getElementById('adminMessagesList');
    list.innerHTML = '<div class="loading-state"><div class="spinner"></div><p>Loading messages...</p></div>';

    try {
        const res = await authFetch(`${API}/contact`);
        const data = await res.json();

        if (!data.data || !data.data.length) {
            list.innerHTML = '<div class="empty-state"><span>💬</span><p>No messages yet</p></div>';
            return;
        }

        list.innerHTML = data.data.map(m => `
      <div class="message-card ${m.is_read ? 'read' : 'unread'}" id="mcard-${m.id}">
        <div class="message-header">
          <div class="message-name">
            ${!m.is_read ? '<span class="unread-dot"></span>' : ''}
            ${m.name}
          </div>
          <div class="message-time">${formatDate(m.created_at)}</div>
        </div>
        <div class="message-contact">
          <span class="message-phone">📞 ${m.phone}</span>
          ${m.email ? `<span class="message-email">✉️ ${m.email}</span>` : ''}
        </div>
        ${m.service ? `<span class="message-service">Service: ${m.service}</span>` : ''}
        ${m.message ? `<p class="message-text">${m.message}</p>` : ''}
        <div class="message-actions">
          <a href="tel:${m.phone}" class="btn btn-secondary btn-sm">📞 Call</a>
          ${m.email ? `<a href="mailto:${m.email}" class="btn btn-secondary btn-sm">✉️ Email</a>` : ''}
          ${!m.is_read ? `<button class="btn btn-success btn-sm" onclick="markRead(${m.id})">✓ Mark Read</button>` : ''}
          <button class="btn btn-danger btn-sm" onclick="deleteMessage(${m.id})">🗑</button>
        </div>
      </div>
    `).join('');
    } catch (e) {
        list.innerHTML = '<div class="empty-state"><span>❌</span><p>Failed to load messages</p></div>';
    }
}

async function markRead(id) {
    try {
        await authFetch(`${API}/contact/${id}/read`, { method: 'PUT' });
        const card = document.getElementById(`mcard-${id}`);
        if (card) {
            card.classList.remove('unread');
            card.classList.add('read');
            card.querySelector('.unread-dot')?.remove();
            card.querySelector(`[onclick="markRead(${id})"]`)?.remove();
        }
        loadDashboard();
    } catch (e) { }
}

async function deleteMessage(id) {
    const card = document.getElementById(`mcard-${id}`);
    inlineConfirm(card, 'Delete this message?', async () => {
        try {
            const res = await authFetch(`${API}/contact/${id}`, { method: 'DELETE' });
            const data = await res.json();
            if (data.success) {
                card.style.transition = 'opacity 0.3s';
                card.style.opacity = '0';
                setTimeout(() => { card.remove(); loadDashboard(); }, 300);
                showAdminToast('Message deleted', 'success');
            } else {
                showAdminToast('❌ Delete failed', 'error');
            }
        } catch (e) {
            showAdminToast('❌ Server error', 'error');
        }
    });
}

/**
 * Injects a Yes/Cancel confirmation strip into any element.
 * @param {HTMLElement} el   - The container element to inject into
 * @param {string}      msg  - The question to show
 * @param {Function}    onYes - Async callback to run on confirm
 */
function inlineConfirm(el, msg, onYes) {
    if (!el) return;
    if (el.querySelector('.inline-confirm')) return; // already showing

    const strip = document.createElement('div');
    strip.className = 'inline-confirm';
    strip.innerHTML = `
        <span class="inline-confirm-msg">${msg}</span>
        <button class="btn btn-danger btn-sm inline-confirm-yes">Yes, Delete</button>
        <button class="btn btn-secondary btn-sm inline-confirm-no">Cancel</button>`;

    el.appendChild(strip);

    strip.querySelector('.inline-confirm-no').addEventListener('click', () => strip.remove());
    strip.querySelector('.inline-confirm-yes').addEventListener('click', () => {
        strip.remove();
        onYes();
    });
}

// ============ SETTINGS ============
async function loadAdminSettings() {
    try {
        const res = await fetch(`${API}/settings`);
        const data = await res.json();
        if (!data.success) return;

        const form = document.getElementById('settingsForm');
        const settings = data.data;

        Object.entries(settings).forEach(([key, value]) => {
            const input = form.querySelector(`[name="${key}"]`);
            if (input) input.value = value;
        });
    } catch (e) {
        showAdminToast('Failed to load settings', 'error');
    }
}

function initSettingsForm() {
    document.getElementById('settingsForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const btn = document.getElementById('saveSettingsBtn');
        const msg = document.getElementById('settingsMsg');
        btn.disabled = true;
        btn.textContent = '⏳ Saving...';

        const formData = new FormData(e.target);
        const settings = {};
        formData.forEach((val, key) => { settings[key] = val; });

        try {
            const res = await authFetch(`${API}/settings`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(settings)
            });
            const data = await res.json();
            if (data.success) {
                showMsg(msg, '✅ ' + data.message, 'success');
                showAdminToast('Settings saved! ✅', 'success');
            } else {
                showMsg(msg, '❌ ' + data.message, 'error');
            }
        } catch (err) {
            showMsg(msg, '❌ Failed to save settings', 'error');
        } finally {
            btn.disabled = false;
            btn.textContent = '💾 Save All Settings';
        }
    });
}

function initPasswordForm() {
    document.getElementById('changePasswordForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const msg = document.getElementById('passwordMsg');
        const newPass = document.getElementById('newPassword').value;
        const confirmPass = document.getElementById('confirmPassword').value;

        if (newPass !== confirmPass) {
            showMsg(msg, '❌ New passwords do not match!', 'error');
            return;
        }
        if (newPass.length < 6) {
            showMsg(msg, '❌ Password must be at least 6 characters', 'error');
            return;
        }

        try {
            const res = await authFetch(`${API}/auth/change-password`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    currentPassword: document.getElementById('currentPassword').value,
                    newPassword: newPass
                })
            });
            const data = await res.json();
            if (data.success) {
                showMsg(msg, '✅ Password updated successfully!', 'success');
                e.target.reset();
                showAdminToast('Password updated! 🔐', 'success');
            } else {
                showMsg(msg, '❌ ' + data.message, 'error');
            }
        } catch (err) {
            showMsg(msg, '❌ Failed to update password', 'error');
        }
    });
}

// ============ HELPERS ============
function showMsg(el, text, type) {
    el.textContent = text;
    el.className = 'form-msg ' + type;
    setTimeout(() => {
        el.className = 'form-msg';
        el.textContent = '';
    }, 5000);
}

function showAdminToast(message, type = '') {
    const toast = document.getElementById('adminToast');
    toast.textContent = message;
    toast.className = `toast show ${type}`;
    setTimeout(() => toast.classList.remove('show'), 4000);
}

function formatDate(dateStr) {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}
