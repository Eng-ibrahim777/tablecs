/**
 * منظومة الجداول الدراسية - قسم هندسة تقنيات الأمن السيبراني / جامعة أوروك
 * تطوير: م. ابراهيم جعفر
 */
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getDatabase, ref, set, onValue } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-database.js";
import { getAuth, signInWithEmailAndPassword, signOut, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";

const firebaseConfig = {
    apiKey: "AIzaSyDPSI9hQ2ubX_DG_vZuqv4eHXrKncCs29c",
    authDomain: "tableforlatuer.firebaseapp.com",
    databaseURL: "https://tableforlatuer-default-rtdb.europe-west1.firebasedatabase.app",
    projectId: "tableforlatuer",
    storageBucket: "tableforlatuer.firebasestorage.app",
    messagingSenderId: "69931651986",
    appId: "1:69931651986:web:e79850cf24d23d1168674b",
    measurementId: "G-ZZD9NFF4H8"
};

const firebaseApp = initializeApp(firebaseConfig);
const db = getDatabase(firebaseApp);
const dbRef = ref(db, "uruk_cyber_schedule_v1");
const auth = getAuth(firebaseApp);

const app = (() => {
    const ALL_DAYS_LABEL = 'الأيام كلها';
    const ALL_STAGES_LABEL = 'كل المراحل';
    const ALL_SECTIONS_LABEL = 'كل الشعب';
    const ALL_SHIFTS_LABEL = 'كل الأفرع';

    const DAYS_LIST = [ALL_DAYS_LABEL, 'السبت', 'الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة'];

    const defaultMeta = {
        stages: ['المرحلة الأولى', 'المرحلة الثانية', 'المرحلة الثالثة', 'المرحلة الرابعة'],
        sections: ['شعبة A', 'شعبة B'],
        shifts: ['صباحي', 'مسائي']
    };

    const defaultLectures = [
        {
            id: 1,
            type: 'theory',
            name: 'أمن الشبكات وبروتوكولات الحماية',
            stage: 'المرحلة الثالثة',
            section: 'شعبة A',
            shift: 'صباحي',
            day: 'الأحد',
            time: '08:30 - 10:30 صباحاً',
            doctor: 'د. علي حسين',
            location: 'قسم الأمن السيبراني - قاعة 101'
        },
        {
            id: 2,
            type: 'lab',
            name: 'مختبر الأمن السيبراني والشبكات',
            stage: 'المرحلة الثالثة',
            section: 'شعبة A',
            shift: 'صباحي',
            day: 'الأحد',
            time: '11:00 - 01:00 ظهراً',
            doctor: 'م. ابراهيم جعفر',
            location: 'مختبر الشبكات والأمن السيبراني'
        },
        {
            id: 3,
            type: 'theory',
            name: 'التشفير وأمن البيانات',
            stage: 'المرحلة الثالثة',
            section: 'شعبة A',
            shift: 'صباحي',
            day: 'الاثنين',
            time: '09:30 - 11:30 صباحاً',
            doctor: 'د. سارة عبد الله',
            location: 'قسم الأمن السيبراني - قاعة 204'
        }
    ];

    let state = {
        meta: JSON.parse(localStorage.getItem('uruk_cyber_meta_v1')) || defaultMeta,
        lectures: JSON.parse(localStorage.getItem('uruk_cyber_lectures_v1')) || defaultLectures,
        images: JSON.parse(localStorage.getItem('uruk_cyber_images_v1')) || [],
        pendingImg: null,

        editingMeta: { groupKey: null, oldValue: null },

        selectedStage: localStorage.getItem('uruk_sel_stage') || ALL_STAGES_LABEL,
        selectedSection: localStorage.getItem('uruk_sel_section') || ALL_SECTIONS_LABEL,
        selectedShift: localStorage.getItem('uruk_sel_shift') || ALL_SHIFTS_LABEL,

        currentCategory: 'theory',
        selectedCategoryDay: ALL_DAYS_LABEL,
        selectedGeneralDay: ALL_DAYS_LABEL,

        adminVisible: false,
        adminUser: null,
        soundEnabled: true,
        theme: localStorage.getItem('uruk_theme_v1') || 'light'
    };

    function syncDefaultSelections() {
        const validStages = [ALL_STAGES_LABEL, ...state.meta.stages];
        const validSections = [ALL_SECTIONS_LABEL, ...state.meta.sections];
        const validShifts = [ALL_SHIFTS_LABEL, ...state.meta.shifts];

        if (!validStages.includes(state.selectedStage)) {
            state.selectedStage = ALL_STAGES_LABEL;
        }
        if (!validSections.includes(state.selectedSection)) {
            state.selectedSection = ALL_SECTIONS_LABEL;
        }
        if (!validShifts.includes(state.selectedShift)) {
            state.selectedShift = ALL_SHIFTS_LABEL;
        }
    }

    const SoundFX = {
        ctx: null,
        ensureCtx() {
            if (!this.ctx) this.ctx = new (window.AudioContext || window.webkitAudioContext)();
            if (this.ctx.state === 'suspended') this.ctx.resume();
        },
        play(type = 'tap') {
            if (!state.soundEnabled) return;
            this.ensureCtx();
            if (navigator.vibrate) navigator.vibrate(12);

            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.connect(gain);
            gain.connect(this.ctx.destination);
            const now = this.ctx.currentTime;

            if (type === 'tap') {
                osc.type = 'sine';
                osc.frequency.setValueAtTime(520, now);
                osc.frequency.exponentialRampToValueAtTime(760, now + 0.07);
                gain.gain.setValueAtTime(0.05, now);
                gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
                osc.start(now);
                osc.stop(now + 0.08);
            } else if (type === 'success') {
                osc.type = 'triangle';
                osc.frequency.setValueAtTime(587, now);
                osc.frequency.setValueAtTime(880, now + 0.09);
                gain.gain.setValueAtTime(0.08, now);
                gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
                osc.start(now);
                osc.stop(now + 0.22);
            } else if (type === 'alert') {
                osc.type = 'sawtooth';
                osc.frequency.setValueAtTime(210, now);
                osc.frequency.linearRampToValueAtTime(150, now + 0.16);
                gain.gain.setValueAtTime(0.06, now);
                gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
                osc.start(now);
                osc.stop(now + 0.18);
            }
        }
    };

    function refreshIcons() {
        if (window.lucide) lucide.createIcons();
    }

    function syncLiveViews() {
        populateContextDropdowns();
        updateHomeSummaries();

        const categoryActive = document.getElementById('view-category')?.classList.contains('active');
        if (categoryActive) {
            document.getElementById('categoryContextPill').textContent = formatContextLabel();
            renderCategorySubjects();
        }

        const generalActive = document.getElementById('view-general')?.classList.contains('active');
        if (generalActive) {
            document.getElementById('generalContextPill').textContent = formatContextLabel();
            renderGeneralGallery();
            renderGeneralDayLectures();
        }

        const adminActive = document.getElementById('view-admin')?.classList.contains('active');
        if (adminActive) {
            renderAdminMetaTags();
            renderAdminGalleryThumbs();
            renderAdminLecturesList();
        }

        refreshIcons();
    }

    function saveLocalCache() {
        try {
            localStorage.setItem('uruk_cyber_meta_v1', JSON.stringify(state.meta));
            localStorage.setItem('uruk_cyber_lectures_v1', JSON.stringify(state.lectures));
            localStorage.setItem('uruk_cyber_images_v1', JSON.stringify(state.images));
            localStorage.setItem('uruk_sel_stage', state.selectedStage);
            localStorage.setItem('uruk_sel_section', state.selectedSection);
            localStorage.setItem('uruk_sel_shift', state.selectedShift);
        } catch (err) {
            // تجاهل خطأ امتلاء التخزين المحلي عند كثرة الصور
        }
    }

    function persistAll() {
        saveLocalCache();
        syncLiveViews();
        window.dispatchEvent(new CustomEvent('uruk:live-sync'));

        if (!state.adminUser) {
            notify('يرجى تسجيل الدخول بحساب الإدارة أولاً', true);
            return;
        }

        set(dbRef, {
            meta: state.meta,
            lectures: state.lectures,
            images: state.images
        }).catch(() => {
            notify('تعذر المزامنة مع السحابة، تحقق من الاتصال أو قواعد Firebase', true);
        });
    }

    function initRealtimeSync() {
        window.addEventListener('uruk:live-sync', syncLiveViews);

        onAuthStateChanged(auth, (user) => {
            state.adminUser = user || null;
            if (!user && document.getElementById('view-admin')?.classList.contains('active')) {
                document.querySelectorAll('.view-section').forEach(v => v.classList.remove('active'));
                document.getElementById('view-home').classList.add('active');
                syncLiveViews();
            }
        });

        onValue(dbRef, (snapshot) => {
            const data = snapshot.val();
            if (!data) {
                if (state.adminUser) {
                    set(dbRef, {
                        meta: state.meta,
                        lectures: state.lectures,
                        images: state.images
                    }).catch(() => {});
                }
                return;
            }

            if (data.meta) {
                state.meta = {
                    stages: Array.isArray(data.meta.stages) && data.meta.stages.length ? data.meta.stages : defaultMeta.stages,
                    sections: Array.isArray(data.meta.sections) && data.meta.sections.length ? data.meta.sections : defaultMeta.sections,
                    shifts: Array.isArray(data.meta.shifts) && data.meta.shifts.length ? data.meta.shifts : defaultMeta.shifts
                };
            }
            if (Array.isArray(data.lectures)) {
                state.lectures = data.lectures;
            } else if (data.lectures && typeof data.lectures === 'object') {
                state.lectures = Object.values(data.lectures);
            }

            if (Array.isArray(data.images)) {
                state.images = data.images;
            } else if (data.images && typeof data.images === 'object') {
                state.images = Object.values(data.images);
            } else {
                state.images = [];
            }

            saveLocalCache();
            syncLiveViews();
        });
    }

    let toastTimeout;
    function notify(message, isError = false) {
        const bar = document.getElementById('toastBar');
        const ic = document.getElementById('toastIcon');
        document.getElementById('toastText').textContent = message;
        ic.setAttribute('data-lucide', isError ? 'alert-triangle' : 'check-circle');
        ic.style.color = isError ? 'var(--coral)' : 'var(--mint)';
        refreshIcons();

        bar.classList.add('show');
        clearTimeout(toastTimeout);
        toastTimeout = setTimeout(() => bar.classList.remove('show'), 2600);
    }

    function initSecretF3Shortcut() {
        window.addEventListener('keydown', (e) => {
            if (e.key === 'F3' || e.code === 'F3') {
                e.preventDefault();
                const btn = document.getElementById('adminTriggerBtn');
                state.adminVisible = !state.adminVisible;
                btn.classList.toggle('revealed', state.adminVisible);
                SoundFX.play('success');
                notify(state.adminVisible ? 'تم إظهار زر الإدارة' : 'تم إخفاء زر الإدارة');
                refreshIcons();
            }
        });
    }

    function applyTheme(theme) {
        document.documentElement.setAttribute('data-theme', theme);
        localStorage.setItem('uruk_theme_v1', theme);
        document.getElementById('themeIcon').setAttribute('data-lucide', theme === 'dark' ? 'sun' : 'moon');
        refreshIcons();
    }

    function toggleTheme() {
        SoundFX.play('tap');
        state.theme = state.theme === 'dark' ? 'light' : 'dark';
        applyTheme(state.theme);
    }

    function toggleSound() {
        state.soundEnabled = !state.soundEnabled;
        document.getElementById('soundIcon').setAttribute('data-lucide', state.soundEnabled ? 'volume-2' : 'volume-x');
        refreshIcons();
        if (state.soundEnabled) SoundFX.play('tap');
    }

    function handleRipple(e) {
        const card = e.currentTarget;
        const circle = document.createElement('span');
        const d = Math.max(card.clientWidth, card.clientHeight);
        const r = d / 2;
        const rect = card.getBoundingClientRect();
        circle.style.width = circle.style.height = `${d}px`;
        circle.style.left = `${e.clientX - rect.left - r}px`;
        circle.style.top = `${e.clientY - rect.top - r}px`;
        circle.classList.add('ripple-effect');
        const prev = card.querySelector('.ripple-effect');
        if (prev) prev.remove();
        card.appendChild(circle);
    }

    function initSpotlight() {
        document.querySelectorAll('.spotlight').forEach(el => {
            el.addEventListener('pointermove', ev => {
                const rect = el.getBoundingClientRect();
                el.style.setProperty('--mx', `${ev.clientX - rect.left}px`);
                el.style.setProperty('--my', `${ev.clientY - rect.top}px`);
            });
        });
    }

    function populateContextDropdowns() {
        syncDefaultSelections();

        document.getElementById('studentStageLabel').textContent = state.selectedStage;
        document.getElementById('studentSectionLabel').textContent = state.selectedSection;
        document.getElementById('studentShiftLabel').textContent = state.selectedShift;

        const prevStage = document.getElementById('lecStage').value;
        const prevSection = document.getElementById('lecSection').value;
        const prevShift = document.getElementById('lecShift').value;

        document.getElementById('lecStage').innerHTML = state.meta.stages.map(s => `<option value="${s}">${s}</option>`).join('');
        document.getElementById('lecSection').innerHTML = state.meta.sections.map(s => `<option value="${s}">${s}</option>`).join('');
        document.getElementById('lecShift').innerHTML = state.meta.shifts.map(s => `<option value="${s}">${s}</option>`).join('');

        if (state.meta.stages.includes(prevStage)) document.getElementById('lecStage').value = prevStage;
        if (state.meta.sections.includes(prevSection)) document.getElementById('lecSection').value = prevSection;
        if (state.meta.shifts.includes(prevShift)) document.getElementById('lecShift').value = prevShift;
    }

    function openPickerSheet(kind) {
        SoundFX.play('tap');
        const listEl = document.getElementById('pickerOptionsList');
        const titleEl = document.getElementById('pickerSheetTitle');
        listEl.innerHTML = '';

        let options = [];
        let currentVal = '';

        if (kind === 'stage') {
            titleEl.textContent = 'اختر المرحلة الدراسية';
            options = [ALL_STAGES_LABEL, ...state.meta.stages];
            currentVal = state.selectedStage;
        } else if (kind === 'section') {
            titleEl.textContent = 'اختر الشعبة الدراسية';
            options = [ALL_SECTIONS_LABEL, ...state.meta.sections];
            currentVal = state.selectedSection;
        } else if (kind === 'shift') {
            titleEl.textContent = 'اختر الفرع (صباحي / مسائي)';
            options = [ALL_SHIFTS_LABEL, ...state.meta.shifts];
            currentVal = state.selectedShift;
        }

        options.forEach(opt => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = `picker-option-btn ${opt === currentVal ? 'selected' : ''}`;
            btn.innerHTML = `<span>${opt}</span><span class="picker-radio-dot"></span>`;
            btn.onclick = () => {
                SoundFX.play('tap');
                if (kind === 'stage') state.selectedStage = opt;
                if (kind === 'section') state.selectedSection = opt;
                if (kind === 'shift') state.selectedShift = opt;
                saveLocalCache();
                syncLiveViews();
                closeSheet('pickerSheet');
            };
            listEl.appendChild(btn);
        });

        document.getElementById('pickerSheet').classList.add('active');
    }

    function getStudentMatchingLectures(typeFilter = null) {
        return state.lectures.filter(lec => {
            const matchStage = !state.selectedStage || state.selectedStage === ALL_STAGES_LABEL || lec.stage === state.selectedStage;
            const matchSec = !state.selectedSection || state.selectedSection === ALL_SECTIONS_LABEL || lec.section === state.selectedSection;
            const matchShift = !state.selectedShift || state.selectedShift === ALL_SHIFTS_LABEL || lec.shift === state.selectedShift;
            const matchType = !typeFilter || lec.type === typeFilter;
            return matchStage && matchSec && matchShift && matchType;
        });
    }

    function updateHomeSummaries() {
        const theoryCount = getStudentMatchingLectures('theory').length;
        const labCount = getStudentMatchingLectures('lab').length;
        document.getElementById('theorySummaryText').textContent = `${theoryCount} محاضرات نظرية مطابقة`;
        document.getElementById('labSummaryText').textContent = `${labCount} مختبرات عملية مطابقة`;
        document.getElementById('generalSummaryText').textContent = `${state.images.length} صور • جدول يومي شامل`;
    }

    function formatContextLabel() {
        return `${state.selectedStage || ALL_STAGES_LABEL} • ${state.selectedSection || ALL_SECTIONS_LABEL} • ${state.selectedShift || ALL_SHIFTS_LABEL}`;
    }

    function navigate(viewId) {
        SoundFX.play('tap');
        document.querySelectorAll('.view-section').forEach(v => v.classList.remove('active'));
        document.getElementById(`view-${viewId}`).classList.add('active');
        syncLiveViews();
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    function buildDaysStrip(containerId, activeDay, onSelectCallback) {
        const strip = document.getElementById(containerId);
        strip.innerHTML = '';

        DAYS_LIST.forEach(day => {
            const btn = document.createElement('button');
            btn.className = `day-pill ${day === activeDay ? 'active' : ''}`;
            btn.textContent = day;
            btn.onclick = () => {
                SoundFX.play('tap');
                strip.querySelectorAll('.day-pill').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                onSelectCallback(day);
            };
            strip.appendChild(btn);
        });
    }

    function openCategory(type) {
        state.currentCategory = type;
        document.getElementById('categoryViewTitle').textContent =
            type === 'theory' ? 'جدول النظري' : 'جدول العملي';
        document.getElementById('categoryContextPill').textContent = formatContextLabel();
        document.getElementById('categorySearchInput').value = '';

        buildDaysStrip('categoryDaysStrip', state.selectedCategoryDay, (day) => {
            state.selectedCategoryDay = day;
            renderCategorySubjects();
        });

        renderCategorySubjects();
        navigate('category');
    }

    function renderCategorySubjects() {
        const query = document.getElementById('categorySearchInput').value.trim();
        const container = document.getElementById('categorySubjectsList');
        container.innerHTML = '';

        const dayLectures = getStudentMatchingLectures(state.currentCategory).filter(lec => {
            const matchesDay = state.selectedCategoryDay === ALL_DAYS_LABEL || lec.day === state.selectedCategoryDay;
            const matchesSearch = !query || lec.name.includes(query) || lec.doctor.includes(query);
            return matchesDay && matchesSearch;
        });

        if (dayLectures.length === 0) {
            const dayText = state.selectedCategoryDay === ALL_DAYS_LABEL ? 'في الأيام كلها' : `في يوم <b>${state.selectedCategoryDay}</b>`;
            container.innerHTML = `
                <div style="grid-column:1/-1; text-align:center; padding:36px; background:var(--bg-card); border-radius:18px; border:1px solid var(--border-hairline); color:var(--text-secondary);">
                    لا توجد محاضرات ${dayText} لهذا الاختيار.
                </div>`;
            return;
        }

        dayLectures.forEach(lec => {
            const item = document.createElement('div');
            item.className = 'subject-item-card';
            item.onclick = () => openLectureModal(lec);
            const dayTag = state.selectedCategoryDay === ALL_DAYS_LABEL ? `📅 ${lec.day} • ` : '';
            item.innerHTML = `
                <div>
                    <h4>${lec.name}</h4>
                    <p>${dayTag}⏰ ${lec.time} • 👨‍🏫 ${lec.doctor}</p>
                </div>
                <div class="view-ic"><i data-lucide="eye"></i></div>
            `;
            container.appendChild(item);
        });
        refreshIcons();
    }

    function openGeneral() {
        document.getElementById('generalContextPill').textContent = formatContextLabel();
        renderGeneralGallery();

        buildDaysStrip('generalDaysStrip', state.selectedGeneralDay, (day) => {
            state.selectedGeneralDay = day;
            renderGeneralDayLectures();
        });

        renderGeneralDayLectures();
        navigate('general');
    }

    function renderGeneralGallery() {
        const box = document.getElementById('generalGalleryBox');
        const grid = document.getElementById('generalGalleryGrid');
        grid.innerHTML = '';

        if (state.images.length === 0) {
            box.style.display = 'none';
            return;
        }

        box.style.display = 'block';
        state.images.forEach(img => {
            const tile = document.createElement('div');
            tile.className = 'gallery-tile';
            tile.onclick = () => openLightbox(img.src, img.caption);
            tile.innerHTML = `
                <div class="gallery-img-box"><img src="${img.src}" alt="جدول" loading="lazy"></div>
                ${img.caption ? `<div class="gallery-cap">${img.caption}</div>` : ''}
            `;
            grid.appendChild(tile);
        });
    }

    function renderGeneralDayLectures() {
        const container = document.getElementById('generalScheduleList');
        container.innerHTML = '';

        const list = getStudentMatchingLectures(null).filter(lec =>
            state.selectedGeneralDay === ALL_DAYS_LABEL || lec.day === state.selectedGeneralDay
        );

        if (list.length === 0) {
            const dayText = state.selectedGeneralDay === ALL_DAYS_LABEL ? 'في الأيام كلها' : `في يوم <b>${state.selectedGeneralDay}</b>`;
            container.innerHTML = `
                <div style="text-align:center; padding:32px; background:var(--bg-card); border-radius:16px; border:1px solid var(--border-hairline); color:var(--text-secondary);">
                    لا توجد محاضرات نظرية أو عملية ${dayText}.
                </div>`;
            return;
        }

        list.forEach(lec => {
            const isLab = lec.type === 'lab';
            const card = document.createElement('div');
            card.className = `lec-card ${isLab ? 'lab-border' : ''}`;
            card.onclick = () => openLectureModal(lec);
            card.innerHTML = `
                <div class="lec-top">
                    <span class="chip-type ${isLab ? 'chip-lab' : 'chip-theory'}">${isLab ? 'عملي' : 'نظري'} • ${lec.day}</span>
                    <span class="lec-time">⏰ ${lec.time}</span>
                </div>
                <h4>${lec.name}</h4>
                <div class="lec-meta">
                    <span>👨‍🏫 ${lec.doctor}</span>
                    <span>📍 ${lec.location}</span>
                </div>
            `;
            container.appendChild(card);
        });
    }

    function openLectureModal(lec) {
        SoundFX.play('success');
        const badge = document.getElementById('modalLecTypeBadge');
        badge.textContent = lec.type === 'lab' ? 'مختبر عملي' : 'محاضرة نظرية';
        badge.className = `chip-type ${lec.type === 'lab' ? 'chip-lab' : 'chip-theory'}`;

        document.getElementById('modalLecName').textContent = lec.name;
        document.getElementById('modalLecContext').textContent = `${lec.stage} • ${lec.section} • ${lec.shift}`;
        document.getElementById('modalLecDay').textContent = lec.day;
        document.getElementById('modalLecTime').textContent = lec.time;
        document.getElementById('modalLecDoctor').textContent = lec.doctor;
        document.getElementById('modalLecLocation').textContent = lec.location;

        document.getElementById('lectureModal').classList.add('active');
    }

    function openLightbox(src, title) {
        SoundFX.play('tap');
        document.getElementById('lightboxImage').src = src;
        document.getElementById('lightboxTitle').textContent = title || 'صورة الجدول';
        document.getElementById('lightboxDownload').href = src;
        document.getElementById('lightboxModal').classList.add('active');
    }
    function closeLightbox() { SoundFX.play('tap'); document.getElementById('lightboxModal').classList.remove('active'); }
    function closeLightboxBackdrop(e) { if (e.target.id === 'lightboxModal') closeLightbox(); }

    function openAdminModal() {
        SoundFX.play('tap');
        if (state.adminUser) {
            renderAdminMetaTags();
            renderAdminGalleryThumbs();
            renderAdminLecturesList();
            navigate('admin');
            return;
        }
        document.getElementById('adminEmailInput').value = '';
        document.getElementById('adminPasswordInput').value = '';
        document.getElementById('authSheet').classList.add('active');
        setTimeout(() => document.getElementById('adminEmailInput').focus(), 180);
    }

    function verifyAdminLogin() {
        const email = document.getElementById('adminEmailInput').value.trim();
        const password = document.getElementById('adminPasswordInput').value;

        if (!email || !password) {
            SoundFX.play('alert');
            notify('أدخل البريد الإلكتروني وكلمة المرور', true);
            return;
        }

        signInWithEmailAndPassword(auth, email, password)
            .then((cred) => {
                state.adminUser = cred.user;
                SoundFX.play('success');
                closeSheet('authSheet');
                renderAdminMetaTags();
                renderAdminGalleryThumbs();
                renderAdminLecturesList();
                navigate('admin');
                notify('تم تسجيل الدخول بنجاح');
            })
            .catch(() => {
                SoundFX.play('alert');
                notify('بيانات الدخول غير صحيحة أو الحساب غير موجود في Firebase', true);
            });
    }

    function logoutAdmin() {
        SoundFX.play('tap');
        signOut(auth)
            .then(() => {
                state.adminUser = null;
                navigate('home');
                notify('تم تسجيل الخروج');
            })
            .catch(() => {
                navigate('home');
            });
    }

    function addMetaItem(groupKey, inputId) {
        const val = document.getElementById(inputId).value.trim();
        if (!val) {
            SoundFX.play('alert');
            notify('اكتب القيمة أولاً', true);
            return;
        }
        if (state.meta[groupKey].includes(val)) {
            notify('هذه القيمة مضافة مسبقاً', true);
            return;
        }
        state.meta[groupKey].push(val);
        document.getElementById(inputId).value = '';
        SoundFX.play('success');
        persistAll();
        notify('تمت الإضافة بنجاح');
    }

    function openEditMetaModal(groupKey, oldValue) {
        SoundFX.play('tap');
        state.editingMeta = { groupKey, oldValue };
        const groupTitle = groupKey === 'stages' ? 'المرحلة الدراسية' : groupKey === 'sections' ? 'الشعبة الدراسية' : 'الفرع';
        document.getElementById('editMetaSheetTitle').textContent = `تعديل ${groupTitle}`;
        document.getElementById('editMetaValueInput').value = oldValue;
        document.getElementById('editMetaSheet').classList.add('active');
        setTimeout(() => document.getElementById('editMetaValueInput').focus(), 180);
    }

    function saveMetaEdit() {
        const { groupKey, oldValue } = state.editingMeta;
        const newValue = document.getElementById('editMetaValueInput').value.trim();
        if (!groupKey || !oldValue) return;

        if (!newValue) {
            SoundFX.play('alert');
            notify('اكتب الاسم الجديد أولاً', true);
            return;
        }

        if (newValue !== oldValue && state.meta[groupKey].includes(newValue)) {
            SoundFX.play('alert');
            notify('هذا الاسم موجود مسبقاً', true);
            return;
        }

        const idx = state.meta[groupKey].indexOf(oldValue);
        if (idx !== -1) {
            state.meta[groupKey][idx] = newValue;
        }

        state.lectures.forEach(lec => {
            if (groupKey === 'stages' && lec.stage === oldValue) lec.stage = newValue;
            if (groupKey === 'sections' && lec.section === oldValue) lec.section = newValue;
            if (groupKey === 'shifts' && lec.shift === oldValue) lec.shift = newValue;
        });

        if (groupKey === 'stages' && state.selectedStage === oldValue) state.selectedStage = newValue;
        if (groupKey === 'sections' && state.selectedSection === oldValue) state.selectedSection = newValue;
        if (groupKey === 'shifts' && state.selectedShift === oldValue) state.selectedShift = newValue;

        SoundFX.play('success');
        persistAll();
        closeSheet('editMetaSheet');
        notify('تم تعديل الخيار بنجاح');
    }

    function removeMetaItem(groupKey, value) {
        if (state.meta[groupKey].length <= 1) {
            SoundFX.play('alert');
            notify('يجب الإبقاء على خيار واحد على الأقل', true);
            return;
        }
        state.meta[groupKey] = state.meta[groupKey].filter(v => v !== value);
        SoundFX.play('tap');
        persistAll();
        notify('تم الحذف');
    }

    function renderAdminMetaTags() {
        const renderBox = (key, targetId) => {
            const box = document.getElementById(targetId);
            box.innerHTML = '';
            state.meta[key].forEach(val => {
                const safeVal = val.replace(/'/g, "\\'");
                const tag = document.createElement('span');
                tag.className = 'meta-tag';
                tag.innerHTML = `
                    <span>${val}</span>
                    <button type="button" class="meta-tag-edit" onclick="app.openEditMetaModal('${key}', '${safeVal}')">تعديل</button>
                    <button type="button" class="meta-tag-del" onclick="app.removeMetaItem('${key}', '${safeVal}')">×</button>
                `;
                box.appendChild(tag);
            });
        };
        renderBox('stages', 'adminStagesTags');
        renderBox('sections', 'adminSectionsTags');
        renderBox('shifts', 'adminShiftsTags');
    }

    function onImageFileSelected(e) {
        const file = e.target.files[0];
        if (!file) return;
        document.getElementById('imgFileLabelText').textContent = file.name;

        const reader = new FileReader();
        reader.onload = ev => {
            const img = new Image();
            img.onload = () => {
                const canvas = document.createElement('canvas');
                const maxSide = 1350;
                let w = img.width, h = img.height;
                if (w > maxSide || h > maxSide) {
                    if (w > h) { h = Math.round((h * maxSide) / w); w = maxSide; }
                    else { w = Math.round((w * maxSide) / h); h = maxSide; }
                }
                canvas.width = w; canvas.height = h;
                canvas.getContext('2d').drawImage(img, 0, 0, w, h);
                state.pendingImg = canvas.toDataURL('image/jpeg', 0.82);
            };
            img.src = ev.target.result;
        };
        reader.readAsDataURL(file);
    }

    function publishGeneralImage() {
        if (!state.pendingImg) {
            SoundFX.play('alert');
            notify('اختر صورة أولاً', true);
            return;
        }
        const caption = document.getElementById('imgCaptionInput').value.trim();
        state.images.unshift({ id: Date.now(), src: state.pendingImg, caption });
        state.pendingImg = null;
        document.getElementById('imgCaptionInput').value = '';
        document.getElementById('imgFileInput').value = '';
        document.getElementById('imgFileLabelText').textContent = 'اختر صورة من الجهاز';
        SoundFX.play('success');
        persistAll();
        notify('تم نشر الصورة في الجدول العام');
    }

    function deleteGeneralImg(id) {
        state.images = state.images.filter(i => i.id !== id);
        SoundFX.play('tap');
        persistAll();
        notify('تم حذف الصورة');
    }

    function renderAdminGalleryThumbs() {
        const grid = document.getElementById('adminGalleryThumbs');
        grid.innerHTML = '';
        state.images.forEach(img => {
            const card = document.createElement('div');
            card.className = 'thumb-card';
            card.innerHTML = `<img src="${img.src}" alt=""><button class="thumb-del" onclick="app.deleteGeneralImg(${img.id})">×</button>`;
            grid.appendChild(card);
        });
    }

    function saveLecture() {
        const id = document.getElementById('editLectureId').value;
        const type = document.getElementById('lecType').value;
        const name = document.getElementById('lecName').value.trim();
        const stage = document.getElementById('lecStage').value;
        const section = document.getElementById('lecSection').value;
        const shift = document.getElementById('lecShift').value;
        const day = document.getElementById('lecDay').value;
        const time = document.getElementById('lecTime').value.trim();
        const doctor = document.getElementById('lecDoctor').value.trim();
        const location = document.getElementById('lecLocation').value.trim();

        if (!name || !time || !doctor || !location) {
            SoundFX.play('alert');
            notify('يرجى ملء جميع حقول المحاضرة', true);
            return;
        }

        if (id) {
            const idx = state.lectures.findIndex(l => l.id == id);
            if (idx !== -1) state.lectures[idx] = { id: Number(id), type, name, stage, section, shift, day, time, doctor, location };
            notify('تم تعديل المحاضرة بنجاح');
        } else {
            state.lectures.unshift({ id: Date.now(), type, name, stage, section, shift, day, time, doctor, location });
            notify('تمت إضافة المحاضرة بنجاح');
        }

        SoundFX.play('success');
        persistAll();
        resetLectureForm();
    }

    function editLecture(id) {
        SoundFX.play('tap');
        const lec = state.lectures.find(l => l.id === id);
        if (!lec) return;

        document.getElementById('editLectureId').value = lec.id;
        document.getElementById('lecType').value = lec.type;
        document.getElementById('lecName').value = lec.name;
        document.getElementById('lecStage').value = lec.stage;
        document.getElementById('lecSection').value = lec.section;
        document.getElementById('lecShift').value = lec.shift;
        document.getElementById('lecDay').value = lec.day;
        document.getElementById('lecTime').value = lec.time;
        document.getElementById('lecDoctor').value = lec.doctor;
        document.getElementById('lecLocation').value = lec.location;

        document.getElementById('lectureFormTitle').textContent = 'تعديل المحاضرة';
        document.getElementById('saveLectureBtnText').textContent = 'حفظ التعديلات';
        document.getElementById('cancelLectureEditBtn').style.display = 'block';
        document.getElementById('lectureFormTitle').scrollIntoView({ behavior: 'smooth' });
    }

    function deleteLecture(id) {
        if (confirm('هل تريد حذف هذه المحاضرة؟')) {
            SoundFX.play('alert');
            state.lectures = state.lectures.filter(l => l.id !== id);
            persistAll();
            notify('تم حذف المحاضرة');
        }
    }

    function resetLectureForm() {
        document.getElementById('editLectureId').value = '';
        document.getElementById('lecName').value = '';
        document.getElementById('lecTime').value = '';
        document.getElementById('lecDoctor').value = '';
        document.getElementById('lecLocation').value = '';
        document.getElementById('lectureFormTitle').textContent = 'إضافة محاضرة جديدة';
        document.getElementById('saveLectureBtnText').textContent = 'حفظ المحاضرة';
        document.getElementById('cancelLectureEditBtn').style.display = 'none';
    }

    function renderAdminLecturesList() {
        const list = document.getElementById('adminLecturesList');
        document.getElementById('adminLecturesCount').textContent = state.lectures.length;
        list.innerHTML = '';

        state.lectures.forEach(lec => {
            const isLab = lec.type === 'lab';
            const row = document.createElement('div');
            row.className = 'admin-row';
            row.innerHTML = `
                <div>
                    <span class="chip-type ${isLab ? 'chip-lab' : 'chip-theory'}">${isLab ? 'عملي' : 'نظري'}</span>
                    <h4 style="font-size:0.96rem; margin:4px 0 2px;">${lec.name}</h4>
                    <small style="color:var(--text-secondary);">${lec.stage} • ${lec.section} • ${lec.shift} | ${lec.day} (${lec.time})</small>
                </div>
                <div class="row-btns">
                    <button class="sm-btn sm-edit" onclick="app.editLecture(${lec.id})">تعديل</button>
                    <button class="sm-btn sm-del" onclick="app.deleteLecture(${lec.id})">حذف</button>
                </div>
            `;
            list.appendChild(row);
        });
    }

    function closeSheet(id) { SoundFX.play('tap'); document.getElementById(id).classList.remove('active'); }
    function closeSheetBackdrop(e, id) { if (e.target.id === id) closeSheet(id); }

    function initSwipeClose() {
        let startY = 0;
        document.querySelectorAll('.sheet-card').forEach(card => {
            card.addEventListener('touchstart', e => { startY = e.touches[0].clientY; }, { passive: true });
            card.addEventListener('touchend', e => {
                if (e.changedTouches[0].clientY - startY > 85) {
                    card.parentElement.classList.remove('active');
                }
            }, { passive: true });
        });
    }

    function init() {
        applyTheme(state.theme);
        initRealtimeSync();
        syncLiveViews();
        initSpotlight();
        initSwipeClose();
        initSecretF3Shortcut();
        refreshIcons();
    }

    document.addEventListener('DOMContentLoaded', init);

    return {
        navigate,
        openPickerSheet,
        openCategory,
        renderCategorySubjects,
        openGeneral,
        openAdminModal,
        verifyAdminLogin,
        logoutAdmin,
        addMetaItem,
        openEditMetaModal,
        saveMetaEdit,
        removeMetaItem,
        onImageFileSelected,
        publishGeneralImage,
        deleteGeneralImg,
        openLightbox,
        closeLightbox,
        closeLightboxBackdrop,
        saveLecture,
        editLecture,
        deleteLecture,
        resetLectureForm,
        closeSheet,
        closeSheetBackdrop,
        toggleTheme,
        toggleSound,
        handleRipple
    };
})();

window.app = app;