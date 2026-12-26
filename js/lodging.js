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
    img.src = item.image;
    img.alt = item.name;
    img.loading = 'lazy';
    const banner = el('div', 'lodging-img-banner', item.emoji);
    banner.style.display = 'none';
    banner.style.background = item.bannerColor;
    img.addEventListener('error', () => {
        img.style.display = 'none';
        banner.style.display = 'flex';
    });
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

grid.addEventListener('click', e => {
    const btn = e.target.closest('[data-admin-action]');
    if (!btn) return;
    const card = btn.closest('.lodging-card');
    if (btn.dataset.adminAction === 'delete') deleteLodging(card);
    if (btn.dataset.adminAction === 'edit') showToast('수정 기능은 다음 단계(4-2)에서 연결돼요.');
});

document.getElementById('lodging-add-btn').addEventListener('click', () => {
    showToast('추가 기능은 다음 단계(4-2)에서 연결돼요.');
});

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
