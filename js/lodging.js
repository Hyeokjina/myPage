// 숙소 페이지 — 카드를 HTML에 직접 쓰지 않고 데이터(js/data/lodgings.js)를 받아 JS로 그림
// 데이터는 반드시 AdminStore로 받음 → 관리자가 수정한 내용도 반영되고, 나중에 서버로 바꿔도 이 파일은 그대로
// 흐름: 데이터 받기 → 카드 만들기(처음 한 번) → 정렬 → 필터 → 페이지 자르기

const grid = document.getElementById('lodging-grid');
const emptyMsg = document.getElementById('lodging-empty');
const sortSelect = document.getElementById('lodging-sort');
const paginationEl = document.getElementById('lodging-pagination');

const PAGE_SIZE = 12; // 한 페이지에 보여줄 숙소 수 — 12는 4·3·2·1열 어느 화면 폭에서도 마지막 줄이 꽉 차는 수
let currentPage = 1;

let activeRegion = '전체';
let activePrice = '전체';
let activeSort = 'default';

// 지역 id → 화면에 보일 이름 (지역 필터 버튼의 data-filter 값과 같음)
// 10단계에서 regions 데이터로 바꿀 예정 — 지금은 지역 데이터 파일이 아직 없어서 임시로 여기 둠
const REGION_NAMES = {
    incheon: '인천', seoul: '서울', busan: '부산',
    jeju: '제주', gangwon: '강원', gyeongju: '경주',
};

// ── 카드 만들기 ──────────────────────────────────────
// 예전 lodging.html의 카드 HTML과 똑같은 구조로 만듦 (CSS를 그대로 쓰기 위해)
// innerHTML 대신 textContent — 관리자가 넣은 글자에 HTML이 섞여 있어도 코드로 실행되지 않게

function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
}

const formatWon = n => `${n.toLocaleString('ko-KR')}원`;

// 별 개수·할인율은 저장하지 않고 계산 (둘 다 반올림 — 3-1단계에서 규칙 통일)
function starText(rating) {
    const full = Math.min(5, Math.max(0, Math.round(rating)));
    return '★'.repeat(full) + '☆'.repeat(5 - full);
}
function discountPercent(original, sale) {
    return Math.round((1 - sale / original) * 100);
}

function createCard(item) {
    const regionName = REGION_NAMES[item.regionId] || item.regionId;

    const card = el('div', 'lodging-card');
    card.dataset.id = item.id;
    card.dataset.region = regionName;     // 지역 필터가 읽는 값
    card.dataset.price = item.priceSale;  // 가격 필터·정렬이 읽는 값

    // 사진 영역 — 사진을 못 불러오면 숨기고 이모지 배너를 대신 보여줌
    const imgWrap = el('div', 'lodging-img-wrap');
    const img = el('img');
    img.alt = item.name;
    img.loading = 'lazy';
    const banner = el('div', 'lodging-img-banner', item.emoji);
    banner.style.display = 'none';
    banner.style.background = item.bannerColor;
    const showBanner = () => {
        img.style.display = 'none';
        banner.style.display = 'flex';
    };
    img.addEventListener('error', showBanner);
    // 사진이 없는 숙소(관리자가 사진 없이 추가)는 처음부터 배너
    if (item.image) img.src = item.image;
    else showBanner();
    imgWrap.append(img, banner);
    if (item.tag) imgWrap.append(el('span', 'lodging-tag', item.tag));
    const badge = el('span', 'lodging-region-badge', regionName);
    badge.dataset.region = item.regionId; // 지역마다 배지 색 (lodging.css)
    imgWrap.append(badge);

    // 찜 버튼 — 저장·배지·모달 동작은 common.js의 공통 즐겨찾기가 처리 (클릭은 common.js가 위임으로 받음)
    const favBtn = el('button', 'fav-btn fav-btn-bottom', '♡');
    favBtn.type = 'button';
    favBtn.dataset.name = item.name;
    favBtn.setAttribute('aria-label', '찜하기');
    imgWrap.append(favBtn);

    // 글자 영역
    const content = el('div', 'lodging-card-content');

    const stars = el('div', 'lodging-stars', `${starText(item.rating)} `);
    stars.append(el('span', null, item.rating.toFixed(1)));

    const amenities = el('div', 'lodging-amenities');
    item.amenities.forEach(a => amenities.append(el('span', null, a)));

    const priceRow = el('div', 'price-row');
    const prices = el('div');
    prices.append(
        el('span', 'price-original', formatWon(item.priceOriginal)),
        el('span', 'price-sale', formatWon(item.priceSale)),
    );
    priceRow.append(prices, el('span', 'sale-badge', `${discountPercent(item.priceOriginal, item.priceSale)}% OFF`));

    const link = el('a', null, '예약 문의하기');
    link.href = 'contact.html';

    content.append(stars, el('h3', null, item.name), el('p', null, item.desc), amenities, priceRow, link);
    card.append(imgWrap, content, createAdminActions());
    return card;
}

// 관리자 버튼 (✏️ 수정 / ✕ 삭제) — admin-only라서 관리자 모드일 때만 보임
// 버튼마다 클릭을 따로 걸지 않고, 아래 grid 클릭 하나로 data-admin-action을 보고 처리 (이벤트 위임)
function createAdminActions() {
    const bar = el('div', 'admin-card-actions admin-only');
    const editBtn = el('button', 'admin-edit-btn', '✏️ 수정');
    editBtn.type = 'button';
    editBtn.dataset.adminAction = 'edit';
    const deleteBtn = el('button', 'admin-delete-btn', '✕ 삭제');
    deleteBtn.type = 'button';
    deleteBtn.dataset.adminAction = 'delete';
    bar.append(editBtn, deleteBtn);
    return bar;
}

// ── 정렬·필터·페이지 ──────────────────────────────────

function getCards() {
    return Array.from(grid.querySelectorAll('.lodging-card'));
}

function matchesPrice(price, range) {
    if (range === '전체') return true;
    if (range === 'under10') return price < 100000;
    if (range === '10to20') return price >= 100000 && price < 200000;
    if (range === 'over20') return price >= 200000;
    return true;
}

function applyFilters() {
    // 1) 정렬 — 기본순은 originalIndex(데이터 순서)로 복원
    const sorted = getCards().sort((a, b) => {
        if (activeSort === 'price-asc') return Number(a.dataset.price) - Number(b.dataset.price);
        if (activeSort === 'price-desc') return Number(b.dataset.price) - Number(a.dataset.price);
        return Number(a.dataset.originalIndex) - Number(b.dataset.originalIndex);
    });
    sorted.forEach(card => grid.appendChild(card));

    // 2) 필터 — 조건에 맞는 카드만 추림
    const matched = sorted.filter(card => {
        const regionMatch = activeRegion === '전체' || card.dataset.region === activeRegion;
        const priceMatch = matchesPrice(Number(card.dataset.price || 0), activePrice);
        return regionMatch && priceMatch;
    });
    emptyMsg.style.display = matched.length === 0 ? 'block' : 'none';

    // 3) 페이지 — 추린 카드 중 지금 페이지 범위(12개)만 보이고 나머지는 숨김
    const totalPages = Math.max(1, Math.ceil(matched.length / PAGE_SIZE));
    if (currentPage > totalPages) currentPage = totalPages;
    const start = (currentPage - 1) * PAGE_SIZE;
    const pageCards = new Set(matched.slice(start, start + PAGE_SIZE));
    sorted.forEach(card => card.classList.toggle('hidden', !pageCards.has(card)));

    // 페이지 버튼 그리기는 common.js의 공통 renderPagination 사용
    renderPagination(paginationEl, {
        current: currentPage,
        total: totalPages,
        onChange: page => { currentPage = page; applyFilters(); },
        scrollTo: grid,
    });
}

function resetSort() {
    activeSort = 'default';
    sortSelect.value = 'default';
}

initFilterGroup('#region-filter', '.filter-btn', ds => {
    activeRegion = ds.filter;
    resetSort();
    currentPage = 1; // 조건이 바뀌면 첫 페이지부터
    applyFilters();
});

initFilterGroup('#price-filter', '.filter-btn', ds => {
    activePrice = ds.price;
    resetSort();
    currentPage = 1;
    applyFilters();
});

sortSelect.addEventListener('change', e => {
    activeSort = e.target.value;
    currentPage = 1;
    applyFilters();
});

// ── 관리자: 추가·수정·삭제 ────────────────────────────

async function deleteLodging(card) {
    // 버튼은 CSS로만 숨겨져 있으니, 실제로 지우기 전에 한 번 더 관리자인지 확인
    if (!AdminAuth.isAdmin()) return;
    const name = card.querySelector('h3').textContent;
    if (!confirm(`'${name}' 숙소를 삭제할까요?\n이 브라우저의 숙소 목록에서 바로 사라져요.`)) return;

    try {
        await AdminStore.remove('lodgings', card.dataset.id);
    } catch (err) {
        showToast(err.message);
        return;
    }
    card.remove();
    // 삭제한 숙소를 찜해 둔 경우 즐겨찾기에서도 빼기 (목록에서 눌러도 찾을 수 없는 항목이 되므로)
    const favs = getFavs();
    if (isFav(favs, name)) {
        saveFavs(favs.filter(f => f.name !== name));
        updateFavBadge();
    }
    applyFilters(); // 개수가 줄었으니 페이지 다시 계산 (마지막 페이지가 비면 앞 페이지로)
    showToast(`'${name}' 숙소를 삭제했어요.`);
}

// ── 입력 창의 칸 목록과 입력값 검사 ──

const TAGS = ['오늘특가', '한정특가', '얼리버드'];

// 사진이 없을 때 보이는 배경색 — 지금 숙소들이 쓰는 색을 골라 쓰게 함 (CSS 값을 직접 입력하지 않아도 되게)
const BANNER_PRESETS = [
    { label: '남색', value: 'linear-gradient(135deg,#1E3A5F,#0EA5C9)' },
    { label: '바다', value: 'linear-gradient(135deg,#0369a1,#38bdf8)' },
    { label: '하늘', value: 'linear-gradient(135deg,#0369a1,#7dd3fc)' },
    { label: '파랑', value: 'linear-gradient(135deg,#1e40af,#60a5fa)' },
    { label: '남보라', value: 'linear-gradient(135deg,#4f46e5,#818cf8)' },
    { label: '보라', value: 'linear-gradient(135deg,#6d28d9,#a78bfa)' },
    { label: '분홍', value: 'linear-gradient(135deg,#be185d,#f472b6)' },
    { label: '초록', value: 'linear-gradient(135deg,#065f46,#34d399)' },
    { label: '주황', value: 'linear-gradient(135deg,#d97706,#fbbf24)' },
    { label: '황토', value: 'linear-gradient(135deg,#92400e,#d97706)' },
    { label: '갈색', value: 'linear-gradient(135deg,#92400e,#f59e0b)' },
];

function lodgingFields(item) {
    // 수정하는 숙소가 목록에 없는 배경색을 쓰고 있으면 그 색도 고를 수 있게 맨 앞에 추가
    const colors = BANNER_PRESETS.map(c => ({ label: c.label, value: c.value }));
    if (item && !colors.some(c => c.value === item.bannerColor)) {
        colors.unshift({ label: '지금 색 그대로', value: item.bannerColor });
    }
    return [
        { name: 'name', label: '숙소 이름', type: 'text', required: true, maxlength: 30, placeholder: '예) 송도 뷰 호텔' },
        { name: 'regionId', label: '지역', type: 'select', required: true,
          options: Object.entries(REGION_NAMES).map(([value, label]) => ({ value, label })) },
        { name: 'tag', label: '특가 태그', type: 'select',
          options: [{ value: '', label: '없음' }, ...TAGS.map(t => ({ value: t, label: t }))] },
        { name: 'rating', label: '평점', type: 'number', required: true, min: 0, max: 5, step: 0.1, placeholder: '예) 4.2', hint: '0~5, 소수점 한 자리' },
        { name: 'priceOriginal', label: '정가 (원)', type: 'number', required: true, min: 1000, step: 1000, placeholder: '예) 150000' },
        { name: 'priceSale', label: '할인가 (원)', type: 'number', required: true, min: 1000, step: 1000, placeholder: '예) 99000', hint: '할인율은 자동으로 계산돼요' },
        { name: 'desc', label: '설명', type: 'textarea', required: true, maxlength: 100, placeholder: '카드에 보일 한두 줄 소개' },
        { name: 'amenities', label: '편의시설', type: 'list', placeholder: '예) 🅿️ 주차, 🍳 조식, 🏊 수영장', hint: '쉼표(,)로 구분 · 최대 5개' },
        { name: 'image', label: '사진', type: 'image', emptyText: '사진 없음 — 아래 이모지 배너로 보여요',
          hint: 'JPG·PNG·WEBP, 10MB 이하 · 긴 변 800px로 줄여서 저장해요' },
        { name: 'emoji', label: '배너 이모지', type: 'text', required: true, maxlength: 8, placeholder: '예) 🏨', hint: '사진이 없을 때 배경색 위에 보여요' },
        { name: 'bannerColor', label: '배너 배경색', type: 'select', required: true, options: colors },
    ];
}

// 입력값 검사 — 올바르면 저장할 항목(item), 틀리면 칸별 안내(errors)
// 입력칸에서 온 값은 모두 글자라서 숫자로 바꾸면서 확인 (후기·플래너 가져오기의 clean 함수와 같은 생각)
// allowedColors: 고를 수 있었던 배경색 목록 (입력 창의 선택지와 같음)
// originalImage: 수정 전 사진 주소 (추가할 때는 null) — 사진을 안 바꿨으면 그대로 통과
function cleanLodging(values, others, allowedColors, originalImage = null) {
    const errors = {};
    const item = {};

    item.name = values.name;
    if (!item.name) errors.name = '숙소 이름을 입력해 주세요.';
    else if (item.name.length > 30) errors.name = '30자 이내로 입력해 주세요.';
    // 즐겨찾기가 이름으로 숙소를 구분해서, 같은 이름이 둘이면 찜이 섞임
    else if (others.some(o => o.name === item.name)) errors.name = '같은 이름의 숙소가 이미 있어요.';

    item.regionId = values.regionId;
    if (!REGION_NAMES[item.regionId]) errors.regionId = '지역을 골라 주세요.';

    item.tag = values.tag || null;
    if (item.tag && !TAGS.includes(item.tag)) errors.tag = '목록에서 골라 주세요.';

    const rating = Number(values.rating);
    if (values.rating === '' || !Number.isFinite(rating) || rating < 0 || rating > 5) {
        errors.rating = '0~5 사이 숫자를 입력해 주세요.';
    }
    item.rating = Math.round(rating * 10) / 10; // 소수점 한 자리로

    const toPrice = v => (v === '' ? NaN : Number(v));
    item.priceOriginal = toPrice(values.priceOriginal);
    item.priceSale = toPrice(values.priceSale);
    const priceOk = n => Number.isInteger(n) && n >= 1000 && n <= 10000000;
    if (!priceOk(item.priceOriginal)) errors.priceOriginal = '1,000원 ~ 1,000만 원 사이 정수로 입력해 주세요.';
    if (!priceOk(item.priceSale)) errors.priceSale = '1,000원 ~ 1,000만 원 사이 정수로 입력해 주세요.';
    else if (priceOk(item.priceOriginal) && item.priceSale > item.priceOriginal) {
        errors.priceSale = '할인가가 정가보다 비쌀 수 없어요.';
    }

    item.desc = values.desc;
    if (!item.desc) errors.desc = '설명을 입력해 주세요.';
    else if (item.desc.length > 100) errors.desc = '100자 이내로 입력해 주세요.';

    item.amenities = values.amenities;
    if (item.amenities.length > 5) errors.amenities = '최대 5개까지 입력할 수 있어요.';
    else if (item.amenities.some(a => a.length > 15)) errors.amenities = '항목 하나는 15자 이내로 입력해 주세요.';

    // 사진: 없음 / 원래 사진 그대로 / resizeImage가 만든 JPEG data URL 세 가지만 허용
    // (숨은 칸 값은 개발자 도구로 바꿀 수 있어서 javascript: 같은 주소나 너무 큰 값이 들어오지 않게 확인)
    item.image = values.image || null;
    if (item.image && item.image !== originalImage && !isResizedJpeg(item.image)) {
        errors.image = '사진을 다시 골라 주세요.';
    }

    item.emoji = values.emoji;
    if (!item.emoji) errors.emoji = '이모지를 입력해 주세요.';

    item.bannerColor = values.bannerColor;
    // "linear-gradient(로 시작하면 통과"처럼 느슨하게 보면 뒤에 외부 이미지 주소를 붙여 넣을 수 있어서, 선택지에 있던 값만 허용
    if (!allowedColors.includes(item.bannerColor)) errors.bannerColor = '목록에서 골라 주세요.';

    return { item, errors };
}

const MAX_IMAGE_CHARS = 1500000; // data URL 최대 길이(약 1.1MB) — 800px JPEG는 보통 100~300KB라 넉넉함
function isResizedJpeg(v) {
    return v.length <= MAX_IMAGE_CHARS && /^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/.test(v);
}

// ── 추가·수정 ──

// 새로 만든 카드를 목록에 붙일 때 필요한 준비 (처음 그릴 때 initLodging이 하던 일)
function prepareCard(card, originalIndex) {
    card.dataset.originalIndex = originalIndex;
    card.classList.add('reveal', 'visible'); // 이미 화면에 있는 자리라 등장 애니메이션 없이 바로 보이게
}

function openLodgingForm(card) {
    const isEdit = !!card;
    const id = card?.dataset.id;

    (async () => {
        const item = isEdit ? await AdminStore.get('lodgings', id) : null;
        if (isEdit && !item) { showToast('숙소를 찾을 수 없어요. 새로고침해 주세요.'); return; }

        const fields = lodgingFields(item);
        const allowedColors = fields.find(f => f.name === 'bannerColor').options.map(o => o.value);

        AdminForm.open({
            title: isEdit ? '숙소 수정' : '새 숙소 추가',
            submitText: isEdit ? '저장' : '추가',
            fields,
            values: item || { regionId: activeRegion === '전체' ? 'incheon' : regionIdOf(activeRegion), emoji: '🏨' },
            onSubmit: async values => {
                if (!AdminAuth.isAdmin()) throw new Error('관리자 모드가 꺼져 있어요. 다시 로그인해 주세요.');
                const others = (await AdminStore.list('lodgings')).filter(o => o.id !== id);
                const { item: cleaned, errors } = cleanLodging(values, others, allowedColors, item?.image ?? null);
                if (Object.keys(errors).length) return errors; // 창을 닫지 않고 칸 아래에 안내

                if (isEdit) await saveEdit(card, item, cleaned);
                else await saveNew(cleaned);
            },
        });
    })();
}

// 지역 이름 → id (필터에서 고른 지역을 "새 숙소"의 기본 지역으로 쓰기 위해)
function regionIdOf(name) {
    return Object.keys(REGION_NAMES).find(id => REGION_NAMES[id] === name) || 'incheon';
}

async function saveNew(cleaned) {
    const created = await AdminStore.create('lodgings', cleaned); // 사진이 없으면 image: null → 배너로 보임
    const card = createCard(created);
    const lastIndex = Math.max(-1, ...getCards().map(c => Number(c.dataset.originalIndex)));
    prepareCard(card, lastIndex + 1);
    grid.append(card);
    syncFavButtons();

    // 새 숙소가 바로 보이게: 필터·정렬을 처음 상태로 돌리고 마지막 페이지(새 숙소가 있는 곳)로
    document.querySelector('#region-filter .filter-btn[data-filter="전체"]').click();
    document.querySelector('#price-filter .filter-btn[data-price="전체"]').click();
    currentPage = Infinity; // applyFilters가 마지막 페이지로 맞춰 줌
    applyFilters();
    card.scrollIntoView({ behavior: 'smooth', block: 'center' });
    showToast(`'${created.name}' 숙소를 추가했어요.`);
}

async function saveEdit(card, before, cleaned) {
    const updated = await AdminStore.update('lodgings', before.id, cleaned);
    const newCard = createCard(updated);
    prepareCard(newCard, card.dataset.originalIndex);
    card.replaceWith(newCard);

    // 이름이 바뀌었고 찜해 둔 숙소였다면 즐겨찾기의 이름도 바꿔서 찜이 유지되게
    if (before.name !== updated.name) {
        const favs = getFavs();
        const fav = favs.find(f => f.name === before.name);
        if (fav) { fav.name = updated.name; saveFavs(favs); }
    }
    syncFavButtons();
    applyFilters(); // 가격·지역이 바뀌면 정렬·필터 결과도 달라질 수 있음
    showToast(`'${updated.name}' 숙소를 수정했어요.`);
}

grid.addEventListener('click', e => {
    const btn = e.target.closest('[data-admin-action]');
    if (!btn) return;
    const card = btn.closest('.lodging-card');
    if (btn.dataset.adminAction === 'delete') deleteLodging(card);
    if (btn.dataset.adminAction === 'edit') openLodgingForm(card);
});

document.getElementById('lodging-add-btn').addEventListener('click', () => openLodgingForm(null));

// ── 시작 ─────────────────────────────────────────────
// 데이터 받기는 async(나중에 서버에서 받아올 때를 대비)라서 함수로 감싸 await 사용
async function initLodging() {
    let lodgings;
    try {
        lodgings = await AdminStore.list('lodgings');
    } catch (err) {
        console.error(err);
        emptyMsg.textContent = '숙소 정보를 불러오지 못했어요. 새로고침해 주세요.';
        emptyMsg.style.display = 'block';
        return;
    }

    grid.replaceChildren(...lodgings.map(createCard));

    getCards().forEach((card, i) => {
        card.dataset.originalIndex = i; // "기본순" 복원용 = 데이터 순서
        // 스크롤 등장 애니메이션 — common.js는 페이지를 열 때 이미 있던 카드에만 걸어서, 나중에 만든 카드는 여기서 직접 걸어줌
        card.style.transitionDelay = `${(i % 4) * 0.1}s`;
        card.classList.add('reveal');
        revealObserver.observe(card);
    });

    syncFavButtons();
    applyFilters(); // 첫 화면도 12개씩 나눠서 표시
}

initLodging();
