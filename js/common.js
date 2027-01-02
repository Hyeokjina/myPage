// 스크롤 애니메이션
const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            entry.target.classList.add('visible');
            revealObserver.unobserve(entry.target);
        }
    });
}, { threshold: 0.1 });

document.querySelectorAll('.places li, .lodging li, .card, .region-card, .lodging-card').forEach((el, i) => {
    el.style.transitionDelay = `${(i % 4) * 0.1}s`;
    el.classList.add('reveal');
    revealObserver.observe(el);
});

function toggleNav() {
    const nav = document.querySelector('header nav');
    nav.classList.toggle('open');
    document.querySelector('.hamburger')
        ?.setAttribute('aria-expanded', nav.classList.contains('open'));
}

function toggleDark() {
    const isDark = document.body.classList.toggle('dark');
    localStorage.setItem('dark', isDark);
    const btn = document.getElementById('dark-btn');
    btn.textContent = isDark ? '☀️' : '🌙';
    btn.setAttribute('aria-label', isDark ? '라이트모드로 전환' : '다크모드로 전환');
}

window.addEventListener('scroll', () => {
    document.getElementById('back-to-top')?.classList.toggle('visible', window.scrollY > 300);

    const el = document.getElementById('scroll-progress');
    if (el) {
        const scrolled = document.documentElement.scrollTop;
        const total = document.documentElement.scrollHeight - document.documentElement.clientHeight;
        el.style.width = total > 0 ? `${(scrolled / total) * 100}%` : '0%';
    }
});

// 다크모드 초기화: 저장값 우선, 없으면 OS 설정 따름
const savedDark = localStorage.getItem('dark');
const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
const isDarkMode = savedDark !== null ? savedDark === 'true' : prefersDark;

if (isDarkMode) {
    document.body.classList.add('dark');
    document.getElementById('dark-btn').textContent = '☀️';
}

// OS 다크모드 변경 감지 (저장값 없을 때만 반응)
window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', e => {
    if (localStorage.getItem('dark') !== null) return;
    document.body.classList.toggle('dark', e.matches);
    document.getElementById('dark-btn').textContent = e.matches ? '☀️' : '🌙';
});

// 네비게이션 active 자동화 (헤더 nav + 하단 탭바 공통)
// region.html = 지역 페이지 템플릿 (6단계) — 예전 지역 파일들과 같이 "지역" 메뉴에 불이 켜짐
const REGION_SUBPAGES = new Set(['seoul.html', 'busan.html', 'jeju.html', 'gangwon.html', 'gyeongju.html', 'region.html']);
const currentFile = location.pathname.split('/').pop() || 'index.html';
// 지금 페이지로 돌아올 주소 — 지역 템플릿은 파일 이름만으로는 어느 지역인지 몰라서 ?id=… 까지 붙임
const regionPageId = currentFile === 'region.html' ? new URLSearchParams(location.search).get('id') : null;
const currentHref = regionPageId ? `region.html?id=${encodeURIComponent(regionPageId)}` : currentFile;
const activeFile = REGION_SUBPAGES.has(currentFile) ? 'regions.html' : currentFile;
document.querySelectorAll('nav a, .bottom-nav a').forEach(a => {
    a.classList.remove('active');
    if (a.getAttribute('href') === activeFile) {
        a.classList.add('active');
    }
});

const FOCUSABLE_SEL = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

// fav-modal처럼 모달이 열린 채로 목록이 다시 그려져 trapFocus가 재호출될 수 있어
// (1) focusable 목록은 Tab을 누를 때마다 새로 조회하고 (제거된 요소에 포커스가 걸려 트랩이 깨지는 것 방지)
// (2) 이미 트랩 중이면 리스너/복귀 대상을 다시 만들지 않는다 (중복 등록·복귀 대상 덮어쓰기 방지)
function trapFocus(modalEl) {
    const focusable = Array.from(modalEl.querySelectorAll(FOCUSABLE_SEL));
    if (!focusable.length) return;
    if (!modalEl._focusTrapHandler) {
        modalEl._focusReturnEl = document.activeElement;
        modalEl._focusTrapHandler = e => {
            if (e.key !== 'Tab') return;
            const current = Array.from(modalEl.querySelectorAll(FOCUSABLE_SEL));
            if (!current.length) return;
            const first = current[0];
            const last  = current[current.length - 1];
            if (e.shiftKey) {
                if (document.activeElement === first) { e.preventDefault(); last.focus(); }
            } else {
                if (document.activeElement === last)  { e.preventDefault(); first.focus(); }
            }
        };
        modalEl.addEventListener('keydown', modalEl._focusTrapHandler);
    }
    focusable[0].focus();
}

function releaseFocus(modalEl) {
    if (modalEl._focusTrapHandler) {
        modalEl.removeEventListener('keydown', modalEl._focusTrapHandler);
        delete modalEl._focusTrapHandler;
    }
    modalEl._focusReturnEl?.focus();
    delete modalEl._focusReturnEl;
}

// 관광지 상세 모달 공통 로직 — about.js(인천 소개), region-detail.js(지역 상세 페이지) 공용
// dataMap: { key: { title, desc, info[], img? } } 형태의 상세 데이터
// img 필드가 있는 페이지만 #detail-img를 사용하고, 없으면 건드리지 않음
function initDetailModal(dataMap) {
    function openDetail(key) {
        const d = dataMap[key];
        if (!d) return;

        const imgEl = document.getElementById('detail-img');
        if (imgEl) {
            if (d.img) {
                imgEl.src = d.img;
                imgEl.alt = d.title;
                imgEl.style.display = '';
            } else {
                imgEl.style.display = 'none';
            }
        }

        document.getElementById('detail-title').textContent = d.title;
        document.getElementById('detail-desc').textContent = d.desc;
        const infoEl = document.getElementById('detail-info');
        infoEl.innerHTML = '';
        d.info.forEach(i => {
            const span = document.createElement('span');
            span.textContent = i;
            infoEl.appendChild(span);
        });

        // 카카오맵 버튼
        let mapBtn = document.getElementById('detail-map-btn');
        if (!mapBtn) {
            mapBtn = document.createElement('a');
            mapBtn.id = 'detail-map-btn';
            mapBtn.className = 'detail-map-btn';
            mapBtn.target = '_blank';
            mapBtn.rel = 'noopener noreferrer';
            infoEl.after(mapBtn);
        }
        mapBtn.href = `https://map.kakao.com/?q=${encodeURIComponent(d.title)}`;
        mapBtn.textContent = '🗺️ 카카오맵에서 보기';

        const overlay = document.getElementById('detail-overlay');
        overlay.classList.add('open');
        trapFocus(overlay);
    }

    function closeDetail() {
        const overlay = document.getElementById('detail-overlay');
        overlay.classList.remove('open');
        releaseFocus(overlay);
    }

    document.querySelectorAll('[data-detail]').forEach(link => {
        link.addEventListener('click', e => {
            e.preventDefault();
            openDetail(link.dataset.detail);
        });
    });
    document.getElementById('detail-overlay')?.addEventListener('click', e => {
        if (e.target === document.getElementById('detail-overlay')) closeDetail();
    });
    document.querySelector('.detail-close')?.addEventListener('click', closeDetail);
    document.addEventListener('keydown', e => {
        if (e.key === 'Escape') closeDetail();
    });
}

// 사이드 메뉴 스크롤 스파이 공통 로직 — about.js, region-detail.js 공용
function initScrollSpy() {
    const menuLinks = document.querySelectorAll('.side-menu a[href^="#"]');
    if (!menuLinks.length) return;

    const sectionIds = Array.from(menuLinks).map(a => a.getAttribute('href').slice(1));
    const sections = sectionIds.map(id => document.getElementById(id)).filter(Boolean);

    const setActive = (id) => {
        menuLinks.forEach(a => {
            a.classList.toggle('active', a.getAttribute('href') === '#' + id);
        });
    };

    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) setActive(entry.target.id);
        });
    }, { rootMargin: '-30% 0px -60% 0px', threshold: 0 });

    sections.forEach(s => observer.observe(s));
}

function showToast(msg) {
    let toast = document.getElementById('toast');
    if (!toast) {
        toast = document.createElement('div');
        toast.id = 'toast';
        toast.className = 'toast';
        document.body.appendChild(toast);
    }
    toast.textContent = msg;
    toast.classList.add('show');
    setTimeout(() => toast.classList.remove('show'), 2200);
}

// localStorage에 JSON을 읽고 쓰는 공통 헬퍼 — common.js/reviews.js/planner.js 공용
// silent가 true면 저장 실패 시에도 토스트 없이 조용히 넘어감 (같은 동작 안에서 토스트가 중복되지 않게)
function readJSON(key, fallback) {
    try {
        const raw = localStorage.getItem(key);
        return raw === null ? fallback : JSON.parse(raw);
    } catch {
        return fallback;
    }
}

function writeJSON(key, value, silent = false) {
    try {
        localStorage.setItem(key, JSON.stringify(value));
        return true;
    } catch {
        if (!silent) showToast('저장 공간이 부족합니다. 일부 데이터를 삭제해주세요.');
        return false;
    }
}

// 필터/탭 버튼 공통 로직 — food/festival/reviews/lodging/regions 페이지에서 공통으로 사용
// 컨테이너 안에서 버튼 클릭 → 클릭된 버튼에만 active 클래스 부여 → onSelect(dataset, 버튼) 호출
function initFilterGroup(containerSelector, itemSelector, onSelect) {
    const container = document.querySelector(containerSelector);
    if (!container) return;
    container.addEventListener('click', e => {
        const item = e.target.closest(itemSelector);
        if (!item) return;
        container.querySelectorAll(itemSelector).forEach(el => el.classList.remove('active'));
        item.classList.add('active');
        onSelect(item.dataset, item);
    });
}

// 페이지네이션 공통 로직 — reviews.js / lodging.js 공용
// container : 페이지 버튼을 넣을 요소 (<nav class="pagination">)
// current   : 지금 페이지 번호 (1부터), total : 전체 페이지 수
// onChange  : 페이지 버튼을 눌렀을 때 새 페이지 번호로 호출 — 목록 다시 그리기는 각 페이지가 담당
// scrollTo  : 페이지를 바꾼 뒤 화면을 올려줄 목록 요소 (아래쪽에서 눌러도 새 목록의 처음부터 보이도록)
function renderPagination(container, { current, total, onChange, scrollTo }) {
    if (!container) return;
    container.innerHTML = '';
    if (total <= 1) return; // 한 페이지뿐이면 버튼 자체를 숨김

    function go(page) {
        onChange(page);
        if (scrollTo) {
            // 헤더가 화면 위에 고정(fixed)돼 있어 그 높이만큼 덜 올려야 목록 첫 줄이 헤더에 가려지지 않음
            const headerH = document.querySelector('header')?.offsetHeight || 0;
            const top = scrollTo.getBoundingClientRect().top + window.scrollY - headerH - 16;
            window.scrollTo({ top, behavior: 'smooth' });
        }
        // 버튼이 새로 그려지며 키보드 포커스가 사라지므로, 새 현재 페이지 버튼으로 옮겨줌 (스크롤은 위에서 처리)
        container.querySelector('[aria-current="page"]')?.focus({ preventScroll: true });
    }

    function makeBtn(label, ariaLabel, page, disabled = false) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'page-btn';
        btn.textContent = label;
        btn.setAttribute('aria-label', ariaLabel);
        btn.disabled = disabled;
        if (page === current && label === String(page)) {
            btn.classList.add('active');
            btn.setAttribute('aria-current', 'page'); // 화면 읽기 프로그램에 "현재 페이지"라고 알려줌
        }
        btn.addEventListener('click', () => go(page));
        container.appendChild(btn);
    }

    makeBtn('‹', '이전 페이지', current - 1, current === 1);
    for (let i = 1; i <= total; i++) makeBtn(String(i), `${i}페이지`, i);
    makeBtn('›', '다음 페이지', current + 1, current === total);
}

// 글자수 카운터 공통 로직 — contact.js, reviews.js 공용
// maxlength 속성으로 입력 자체가 막혀있는 필드는 warnAtMax:true로 호출해 글자수 도달 즉시 경고 표시
// (contact.js의 문의 내용은 maxlength가 없어 실제로 초과 입력이 가능하므로 기본값 false 사용)
function bindCharCounter(input, counterEl, max, { warnAtMax = false } = {}) {
    input.addEventListener('input', () => {
        const len = input.value.length;
        counterEl.textContent = `${len} / ${max}`;
        counterEl.classList.toggle('over', warnAtMax ? len >= max : len > max);
    });
}

// 사진 첨부 공통 로직 — 후기(reviews.js)와 관리자 숙소 사진(lodging.js) 공용
// 원본은 10MB까지 받고, 저장할 때는 canvas로 줄여서 보통 100KB 안팎으로 만듦
// (localStorage는 보통 5MB뿐이라 원본을 그대로 저장하면 사진 몇 장이면 가득 참)
const IMAGE_RULES = {
    maxBytes: 10 * 1024 * 1024,                        // 원본 최대 10MB
    types: ['image/jpeg', 'image/png', 'image/webp'],
    maxSide: 800,   // 긴 변 최대 800px — 카드에서 보기엔 충분한 크기
    quality: 0.8,   // JPEG 화질(0~1) — 0.8이면 눈으로 차이가 거의 없음
};

// 고른 파일이 사진 규칙에 맞는지 확인 — 맞으면 null, 틀리면 안내 문구
// accept 속성은 파일 선택 창의 기본 필터일 뿐이라 "모든 파일"로 바꾸면 우회됨 → 여기서 한 번 더 확인
function checkImageFile(file) {
    if (!IMAGE_RULES.types.includes(file.type)) return 'JPG, PNG, WEBP 사진만 첨부할 수 있습니다.';
    if (file.size > IMAGE_RULES.maxBytes) return '파일 크기가 10MB를 초과합니다.';
    return null;
}

// 사진을 긴 변 maxSide 이하로 줄이고 JPEG data URL로 바꿈
function resizeImage(file) {
    return new Promise((resolve, reject) => {
        const url = URL.createObjectURL(file); // 파일을 임시 주소로 만들어 <img>에 읽힘
        const img = new Image();
        img.onload = () => {
            URL.revokeObjectURL(url);
            const scale = Math.min(1, IMAGE_RULES.maxSide / Math.max(img.width, img.height)); // 작은 사진은 키우지 않음
            const canvas = document.createElement('canvas');
            canvas.width = Math.round(img.width * scale);
            canvas.height = Math.round(img.height * scale);
            const ctx = canvas.getContext('2d');
            ctx.fillStyle = '#fff'; // JPEG엔 투명이 없어서 PNG의 투명한 부분이 검게 나오지 않도록 흰 바탕을 먼저 칠함
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            resolve(canvas.toDataURL('image/jpeg', IMAGE_RULES.quality));
        };
        img.onerror = () => {
            URL.revokeObjectURL(url);
            reject(new Error('이미지를 읽을 수 없음')); // 확장자만 .jpg로 바꾼 가짜 이미지처럼 실제로 그릴 수 없는 파일
        };
        img.src = url;
    });
}

document.querySelector('.hamburger')?.addEventListener('click', toggleNav);
document.getElementById('dark-btn')?.addEventListener('click', toggleDark);
document.getElementById('back-to-top')?.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

// 모바일 메뉴: 바깥 클릭 / Esc 키로 닫기
document.addEventListener('click', e => {
    const nav = document.querySelector('header nav');
    const hamburger = document.querySelector('.hamburger');
    if (!nav?.classList.contains('open')) return;
    if (nav.contains(e.target) || hamburger?.contains(e.target)) return;
    toggleNav();
});
document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    const nav = document.querySelector('header nav');
    if (nav?.classList.contains('open')) toggleNav();
});

// 즐겨찾기(찜) 공통 로직 — 하트 버튼이 있는 모든 페이지 공통
// (버튼은 페이지마다 다르게 만들어지지만, 저장·배지·모달 동작은 이 한 곳에서만 처리)
// 저장 형식: [{ name: '경복궁', href: 'seoul.html' }, ...]
//   name = 찜한 항목 이름, href = 목록에서 눌렀을 때 이동할 페이지
const FAV_KEY = 'incheon_favorites';

function getFavs() {
    // 예전 버전은 이름 문자열만 저장했음(['경복궁', ...]) → 객체 형태로 바꿔서 읽기
    // 이동할 페이지를 모르는 예전 항목은 href를 null로 두고, 해당 페이지를 다시 방문하면 syncFavButtons가 채워줌
    return readJSON(FAV_KEY, []).map(f => typeof f === 'string' ? { name: f, href: null } : f);
}

function saveFavs(favs) {
    writeJSON(FAV_KEY, favs);
}

function isFav(favs, name) {
    return favs.some(f => f.name === name);
}

// 하트 버튼을 눌렀을 때 저장할 이동 주소 정하기
// 홈처럼 카드 자체가 다른 페이지로 가는 링크(data-href)면 그 주소, 아니면 지금 보고 있는 페이지
function getFavHref(btn) {
    return btn.closest('[data-href]')?.dataset.href || currentHref;
}

function updateFavBadge() {
    const badge = document.getElementById('fav-badge');
    if (badge) badge.textContent = getFavs().length;
}

function syncFavButtons() {
    const favs = getFavs();
    let filledHref = false;
    document.querySelectorAll('.fav-btn').forEach(btn => {
        const name = btn.dataset.name;
        if (!name) return;
        const fav = favs.find(f => f.name === name);
        const active = !!fav;
        btn.textContent = active ? '♥' : '♡';
        btn.classList.toggle('active', active);
        btn.setAttribute('aria-label', active ? '찜 취소' : '찜하기');
        // 예전 형식이라 이동 주소가 없던 항목 → 지금 이 페이지에서 버튼을 찾았으니 주소를 채워 넣음
        if (fav && !fav.href) {
            fav.href = getFavHref(btn);
            filledHref = true;
        }
    });
    if (filledHref) writeJSON(FAV_KEY, favs, true);
}

function toggleFav(btn) {
    const name = btn.dataset.name;
    let favs = getFavs();
    favs = isFav(favs, name)
        ? favs.filter(f => f.name !== name)
        : [...favs, { name, href: getFavHref(btn) }];
    saveFavs(favs);
    updateFavBadge();
    syncFavButtons();
}

function removeFav(name) {
    saveFavs(getFavs().filter(f => f.name !== name));
    updateFavBadge();
    syncFavButtons();
    openFavModal();
}

function openFavModal() {
    const modal = document.getElementById('fav-modal');
    if (!modal) return;
    const favs = getFavs();
    const list = document.getElementById('fav-list');
    const empty = document.getElementById('fav-empty');
    list.innerHTML = '';
    if (favs.length === 0) {
        empty.style.display = 'block';
    } else {
        empty.style.display = 'none';
        favs.forEach(({ name, href }) => {
            const li = document.createElement('li');
            // 이동할 페이지를 알면 링크로, 모르면(예전 데이터) 그냥 글자로 표시
            const label = document.createElement(href ? 'a' : 'span');
            label.className = 'fav-item-label';
            label.textContent = `♥ ${name}`;
            if (href) {
                label.href = href;
                label.title = '이 페이지로 이동';
                // 같은 페이지 안의 #위치로 가는 경우엔 페이지가 바뀌지 않아 모달이 남으므로 직접 닫아줌
                label.addEventListener('click', closeFavModal);
            }
            const delBtn = document.createElement('button');
            delBtn.textContent = '✕';
            delBtn.title = '삭제';
            delBtn.setAttribute('aria-label', `${name} 즐겨찾기 삭제`);
            delBtn.addEventListener('click', () => removeFav(name));
            li.appendChild(label);
            li.appendChild(delBtn);
            list.appendChild(li);
        });
    }
    modal.classList.add('open');
    trapFocus(modal);
}

function closeFavModal() {
    const modal = document.getElementById('fav-modal');
    if (!modal) return;
    modal.classList.remove('open');
    releaseFocus(modal);
}

// 즐겨찾기 버튼은 나중에 동적으로 추가되는 경우도 있어, 이벤트 위임으로 한 번만 등록
document.addEventListener('click', e => {
    const btn = e.target.closest('.fav-btn');
    if (!btn?.dataset.name) return;
    e.stopPropagation();
    toggleFav(btn);
});

document.querySelector('.fav-count')?.addEventListener('click', openFavModal);
document.querySelector('.modal-close')?.addEventListener('click', closeFavModal);
document.getElementById('fav-modal')?.addEventListener('click', e => {
    if (e.target === document.getElementById('fav-modal')) closeFavModal();
});
document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && document.getElementById('fav-modal')?.classList.contains('open')) {
        closeFavModal();
    }
});

updateFavBadge();
syncFavButtons();

// 최근 본 여행지 추적
(function trackRecentlyViewed() {
    const PAGE_MAP = {
        'seoul.html':    { name: '서울',     img: './images/seoul.png' },
        'busan.html':    { name: '부산',     img: './images/busan.png' },
        'jeju.html':     { name: '제주',     img: './images/jeju.png' },
        'gangwon.html':  { name: '강원',     img: './images/gangwon.png' },
        'gyeongju.html': { name: '경주',     img: './images/gyeongju.png' },
        'about.html':    { name: '인천',     img: './images/town.png' },
        'lodging.html':  { name: '숙소 세일', img: './images/lo1.png' },
        'regions.html':  { name: '인기 지역', img: './images/seoul.png' },
    };
    const file = location.pathname.split('/').pop() || 'index.html';
    const info = PAGE_MAP[file];
    if (!info) return;
    let recent = readJSON('recently_viewed', []);
    recent = recent.filter(r => r.href !== file);
    recent.unshift({ name: info.name, href: file, img: info.img });
    recent = recent.slice(0, 5);
    writeJSON('recently_viewed', recent, true);
})();

// 라이트박스
(function initLightbox() {
    const overlay = document.createElement('div');
    overlay.id = 'lightbox';
    overlay.className = 'lightbox-overlay';
    overlay.innerHTML = `
        <button class="lightbox-close" aria-label="닫기">✕</button>
        <img class="lightbox-img" src="" alt="">
        <p class="lightbox-caption"></p>`;
    document.body.appendChild(overlay);

    const img = overlay.querySelector('.lightbox-img');
    const caption = overlay.querySelector('.lightbox-caption');

    function open(src, alt) {
        img.src = src;
        img.alt = alt;
        caption.textContent = alt;
        overlay.classList.add('open');
        document.body.style.overflow = 'hidden';
        overlay.querySelector('.lightbox-close').focus();
    }

    function close() {
        overlay.classList.remove('open');
        document.body.style.overflow = '';
        img.src = '';
    }

    document.addEventListener('click', e => {
        const target = e.target.closest('.card-img-wrap img, .lodging-img-wrap img');
        if (!target || target.src.includes('/icon/')) return;
        e.stopPropagation();
        const alt = target.alt || target.closest('li, .lodging-card')?.querySelector('h3')?.textContent || '';
        open(target.src, alt);
    });

    overlay.querySelector('.lightbox-close').addEventListener('click', close);
    overlay.addEventListener('click', e => { if (e.target === overlay) close(); });
    document.addEventListener('keydown', e => {
        if (e.key === 'Escape' && overlay.classList.contains('open')) close();
    });
})();

// 공유 버튼 (동적 주입)
(function initShareBtn() {
    if (!navigator.share) return;
    const btn = document.createElement('button');
    btn.id = 'share-btn';
    btn.className = 'share-btn';
    btn.setAttribute('aria-label', '페이지 공유');
    btn.innerHTML = '&#x1F517; 공유';
    btn.addEventListener('click', () => {
        navigator.share({ title: document.title, url: location.href }).catch(() => {});
    });
    document.body.appendChild(btn);
})();

// 푸터 연도 자동화
document.querySelectorAll('.footer-year').forEach(el => {
    el.textContent = new Date().getFullYear();
});

// 접근성 초기화
(function initA11y() {
    const hamburger = document.querySelector('.hamburger');
    if (hamburger) {
        hamburger.setAttribute('aria-label', '메뉴 열기/닫기');
        hamburger.setAttribute('aria-expanded', 'false');
        hamburger.setAttribute('aria-controls', 'main-nav');
        document.querySelector('header nav')?.setAttribute('id', 'main-nav');
    }

    const darkBtn = document.getElementById('dark-btn');
    if (darkBtn) {
        const isDark = document.body.classList.contains('dark');
        darkBtn.setAttribute('aria-label', isDark ? '라이트모드로 전환' : '다크모드로 전환');
    }

    document.getElementById('back-to-top')
        ?.setAttribute('aria-label', '맨 위로 이동');

    document.querySelector('.fav-count')
        ?.setAttribute('aria-label', '즐겨찾기 목록 열기');

    document.querySelector('.bottom-nav')
        ?.setAttribute('aria-label', '하단 탭 메뉴');

    document.querySelector('header nav')
        ?.setAttribute('aria-label', '주요 메뉴');
})();

// PC ↔ 모바일 화면 전환 버튼 (푸터의 데모 안내 문구 아래에 동적 삽입)
// - 넓은 화면(PC):   휴대폰 크기 미리보기 창(iframe)을 띄워서 모바일 레이아웃 확인
// - 좁은 화면(휴대폰): viewport 폭을 PC 크기로 바꿔 PC 레이아웃 보기 / 다시 원래대로
(function initViewSwitch() {
    // 미리보기 창(iframe) 안에서 열린 페이지에는 버튼을 만들지 않음 (창 안에 창이 또 뜨는 것 방지)
    if (window.self !== window.top) return;

    const footer = document.querySelector('footer');
    const viewport = document.querySelector('meta[name="viewport"]');
    if (!footer || !viewport) return;

    const VIEW_KEY = 'view_mode';          // 휴대폰에서 'pc' 모드를 골랐는지 기억 (페이지를 옮겨도 유지)
    const MOBILE_VIEWPORT = viewport.content;
    const PC_VIEWPORT = 'width=1280';      // 980px 반응형 기준점보다 넓게 → PC 레이아웃이 적용됨
    const PREVIEW_WIDTH = 390;             // 미리보기 창 폭 (아이폰 14 기준)

    if (localStorage.getItem(VIEW_KEY) === 'pc') viewport.content = PC_VIEWPORT;

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'view-switch-btn';
    footer.appendChild(btn);

    // 지금 상태에 맞는 버튼 글자 정하기
    function updateLabel() {
        if (localStorage.getItem(VIEW_KEY) === 'pc') {
            btn.textContent = '📱 모바일 화면으로 돌아가기';
        } else if (window.matchMedia('(max-width: 980px)').matches) {
            btn.textContent = '🖥️ PC 화면으로 보기';
        } else {
            btn.textContent = '📱 모바일 화면 미리보기';
        }
    }
    updateLabel();

    btn.addEventListener('click', () => {
        if (localStorage.getItem(VIEW_KEY) === 'pc') {
            // 휴대폰: PC 모드 → 원래 모바일 화면
            localStorage.removeItem(VIEW_KEY);
            viewport.content = MOBILE_VIEWPORT;
        } else if (window.matchMedia('(max-width: 980px)').matches) {
            // 휴대폰: 모바일 화면 → PC 모드
            localStorage.setItem(VIEW_KEY, 'pc');
            viewport.content = PC_VIEWPORT;
        } else {
            // PC: 모바일 미리보기 창 열기
            openMobilePreview();
            return;
        }
        updateLabel();
    });

    function openMobilePreview() {
        const overlay = document.createElement('div');
        overlay.className = 'view-preview-overlay';
        overlay.innerHTML = `
            <div class="view-preview-frame">
                <button type="button" class="view-preview-close">✕ 미리보기 닫기</button>
                <iframe title="모바일 화면 미리보기" style="width:${PREVIEW_WIDTH}px"></iframe>
            </div>`;
        // 지금 보고 있는 페이지를 휴대폰 폭의 창 안에서 그대로 다시 열기
        overlay.querySelector('iframe').src = location.href;
        document.body.appendChild(overlay);
        document.body.style.overflow = 'hidden';

        const closeBtn = overlay.querySelector('.view-preview-close');
        function close() {
            overlay.remove();
            document.body.style.overflow = '';
            document.removeEventListener('keydown', onKey);
            btn.focus();
        }
        function onKey(e) { if (e.key === 'Escape') close(); }

        closeBtn.addEventListener('click', close);
        overlay.addEventListener('click', e => { if (e.target === overlay) close(); });
        document.addEventListener('keydown', onKey);
        closeBtn.focus();
    }
})();

// 서비스워커 등록 — 설치(PWA)와 오프라인 캐싱을 담당하는 sw.js를 연결
// 페이지 로드가 다 끝난 뒤에 등록해서 초기 렌더링을 방해하지 않게 함
// file://로 직접 열면 등록이 항상 실패하니, 로컬 서버(http://)로 띄워서 테스트해야 함
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('./sw.js')
            .catch(err => console.warn('서비스워커 등록 실패:', err));
    });
}
