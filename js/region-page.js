// 지역 페이지 템플릿 — region.html?id=seoul 처럼 주소의 id를 보고 데이터로 페이지를 채움
// 예전에는 지역마다 HTML 파일(seoul.html …)이 따로 있었지만, 이제 이 파일 하나가 모든 지역을 그림
// 데이터는 반드시 AdminStore로 받음 → 관리자가 수정한 내용도 반영되고, 나중에 서버로 바꿔도 이 파일은 그대로
//
// 글자는 모두 textContent로 넣음 — '고궁 & 전통문화', '<올인>' 같은 글자가 그대로 보이고,
// 관리자가 넣은 글자에 HTML이 섞여 있어도 코드로 실행되지 않음

function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
}

const regionId = new URLSearchParams(location.search).get('id');
const statusEl = document.getElementById('region-status');

// ── <head>: 탭 제목, 검색·SNS 공유 정보 ──
function fillHead(region) {
    const title = `${region.name} - 인천 여행지 소개`;
    document.title = title;
    const setMeta = (selector, value) => document.querySelector(selector)?.setAttribute('content', value);
    setMeta('meta[name="description"]', region.metaDescription);
    setMeta('meta[property="og:title"]', title);
    setMeta('meta[property="og:description"]', region.shareDescription);
    setMeta('meta[property="og:image"]', region.image);
    setMeta('meta[name="twitter:title"]', title);
    setMeta('meta[name="twitter:description"]', region.shareDescription);
    setMeta('meta[name="twitter:image"]', region.image);
    document.getElementById('region-name').textContent = region.name;
}

// ── 히어로 (맨 위 큰 사진) ──
function fillHero(region) {
    const hero = document.getElementById('region-hero');
    // 주소에 따옴표 등이 섞여도 CSS가 깨지지 않게 JSON.stringify로 감쌈
    hero.style.backgroundImage = `url(${JSON.stringify(region.image)})`;
    hero.querySelector('.region-hero-tag').textContent = region.tag;
    hero.querySelector('h2').textContent = region.name;
    hero.querySelector('p').textContent = region.tagline;
}

// ── 소개 + 정보 카드, 역사 ──
function fillOverview(region) {
    const section = document.getElementById('overview');
    section.querySelector('h2').textContent = `${region.name} 소개`;
    const grid = section.querySelector('.info-grid');
    grid.before(...region.overview.map(p => el('p', null, p))); // 문단은 정보 카드 앞에
    region.infoCards.forEach(c => {
        const card = el('div', 'info-card');
        card.append(el('span', 'info-icon', c.icon), el('strong', null, c.label), el('span', null, c.value));
        grid.append(card);
    });
}

function fillHistory(region) {
    const section = document.getElementById('history');
    section.querySelector('h2').textContent = `${region.name}의 역사`;
    section.append(...region.history.map(p => el('p', null, p)));
}

// ── 주요 관광지 카드 ──
function createAttractionCard(a) {
    const card = el('div', 'card');
    const banner = el('div', `card-img-banner banner-${a.bannerColor}`, a.emoji);
    // 즐겨찾기 버튼 — 저장·배지·모달은 common.js의 공통 즐겨찾기가 처리
    const fav = el('button', 'fav-btn');
    fav.dataset.name = a.title;
    fav.setAttribute('aria-label', '즐겨찾기');
    fav.title = '즐겨찾기';
    banner.append(fav);

    const content = el('div', 'card-content');
    const more = el('a', null, '자세히 보기');
    more.href = '#';
    more.dataset.detail = a.id; // 클릭하면 common.js의 상세 모달이 이 id로 내용을 찾음
    content.append(el('h3', null, a.title), el('p', null, a.short), more);

    card.append(banner, content);
    return card;
}

function fillAttractions(list) {
    const cards = document.querySelector('#attractions .cards');
    cards.replaceChildren(...list.map(createAttractionCard));
    // 스크롤 등장 애니메이션 — common.js는 페이지를 열 때 이미 있던 카드에만 걸어서, 나중에 만든 카드는 여기서 직접 걸어줌
    cards.querySelectorAll('.card').forEach((card, i) => {
        card.style.transitionDelay = `${(i % 4) * 0.1}s`;
        card.classList.add('reveal');
        revealObserver.observe(card);
    });
}

// ── 추천 코스, 추천 음식 ──
function fillCourses(region) {
    const list = document.querySelector('#course .course-list');
    region.courses.forEach(c => {
        const item = el('div', 'course-item');
        const content = el('div', 'course-content');
        content.append(el('strong', null, c.title), el('span', null, c.route));
        item.append(el('div', 'course-day', c.day), content);
        list.append(item);
    });
}

function fillDishes(region) {
    const grid = document.querySelector('#food .food-grid');
    region.dishes.forEach(d => {
        const card = el('div', 'food-card');
        card.append(el('span', 'food-emoji', d.emoji), el('strong', null, d.name), el('span', null, d.place));
        grid.append(card);
    });
}

// ── 시작 ──
async function initRegionPage() {
    let region, attractions;
    try {
        region = regionId ? await AdminStore.get('regions', regionId) : null;
        attractions = region ? (await AdminStore.list('attractions')).filter(a => a.regionId === region.id) : [];
    } catch (err) {
        console.error(err);
        statusEl.textContent = '지역 정보를 불러오지 못했어요. 새로고침해 주세요.';
        return;
    }
    if (!region) {
        statusEl.textContent = '찾는 지역이 없어요. 인기 지역 목록에서 다시 골라 주세요.';
        return;
    }

    fillHead(region);
    fillHero(region);
    fillOverview(region);
    fillHistory(region);
    fillAttractions(attractions);
    fillCourses(region);
    fillDishes(region);

    statusEl.hidden = true;
    document.querySelectorAll('#main-content [hidden]:not(#region-status)').forEach(node => { node.hidden = false; });

    // 상세 모달 / 스크롤 스파이 / 찜 표시는 common.js의 공통 함수 사용 (카드를 다 만든 뒤에 연결해야 함)
    initDetailModal(Object.fromEntries(attractions.map(a => [a.id, a])));
    initScrollSpy();
    syncFavButtons();
}

initRegionPage();
