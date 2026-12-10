const grid = document.getElementById('lodging-grid');
const emptyMsg = document.getElementById('lodging-empty');
const sortSelect = document.getElementById('lodging-sort');
const paginationEl = document.getElementById('lodging-pagination');

const PAGE_SIZE = 12; // 한 페이지에 보여줄 숙소 수 — 12는 4·3·2·1열 어느 화면 폭에서도 마지막 줄이 꽉 차는 수
let currentPage = 1;

let activeRegion = '전체';
let activePrice = '전체';
let activeSort = 'default';

// 초기 HTML 순서를 기억해 "기본순" 복원에 사용
Array.from(grid.querySelectorAll('.lodging-card')).forEach((card, i) => {
    card.dataset.originalIndex = i;
});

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
    // 1) 정렬 — 기본순은 originalIndex로 복원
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

// ── 숙소 찜하기 ──────────────────────────────────────
// 저장·배지·모달 로직은 common.js의 공통 즐겨찾기 함수를 그대로 사용

// 각 카드 이미지 영역에 ♡ 버튼 동적 삽입
getCards().forEach(card => {
    const name = card.querySelector('h3')?.textContent.trim();
    if (!name) return;
    const btn = document.createElement('button');
    btn.className = 'fav-btn fav-btn-bottom';
    btn.dataset.name = name;
    btn.textContent = '♡';
    btn.setAttribute('aria-label', '찜하기');
    card.querySelector('.lodging-img-wrap').appendChild(btn);
});

syncFavButtons();

// 첫 화면도 12개씩 나눠서 표시
applyFilters();
