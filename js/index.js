// 자동완성 후보 목록
const AUTOCOMPLETE_ITEMS = [
    { name: '차이나타운',      href: null },
    { name: '송도 센트럴파크', href: null },
    { name: '월미도',          href: null },
    { name: '서울',            href: 'seoul.html' },
    { name: '부산',            href: 'busan.html' },
    { name: '제주',            href: 'jeju.html' },
    { name: '강원',            href: 'gangwon.html' },
    { name: '경주',            href: 'gyeongju.html' },
    { name: '인천',            href: 'about.html' },
    { name: '송도 뷰 호텔',    href: 'lodging.html' },
    { name: '월미도 씨사이드 펜션', href: 'lodging.html' },
    { name: '차이나타운 게스트하우스', href: 'lodging.html' },
    // 지역이 아닌 기능 페이지 — 검색창에서 바로 이동할 수 있도록 추가
    { name: '맛집',            href: 'food.html' },
    { name: '축제·이벤트',     href: 'festival.html' },
    { name: '여행 플래너',     href: 'planner.html' },
    { name: '여행 후기',       href: 'reviews.html' },
    { name: '여행 팁',         href: 'guide.html' },
];

(function initAutocomplete() {
    const input = document.getElementById('search-input');
    if (!input) return;

    const box = document.createElement('ul');
    box.id = 'autocomplete-list';
    box.className = 'autocomplete-list';
    input.parentNode.style.position = 'relative';
    input.parentNode.appendChild(box);

    let activeIdx = -1;

    function closeList() {
        box.innerHTML = '';
        box.style.display = 'none';
        activeIdx = -1;
    }

    function renderList(query) {
        const q = query.trim().toLowerCase();
        if (!q) { closeList(); return; }
        const matches = AUTOCOMPLETE_ITEMS.filter(item =>
            item.name.toLowerCase().includes(q)
        );
        if (matches.length === 0) { closeList(); return; }

        box.innerHTML = '';
        activeIdx = -1;
        matches.forEach((item, i) => {
            const li = document.createElement('li');
            li.className = 'autocomplete-item';
            li.innerHTML = item.name.replace(new RegExp(`(${q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi'), '<mark>$1</mark>');
            li.addEventListener('mousedown', e => {
                e.preventDefault();
                if (item.href) { window.location.href = item.href; return; }
                input.value = item.name;
                searchPlaces();
                document.getElementById('places')?.scrollIntoView({ behavior: 'smooth' });
                closeList();
            });
            box.appendChild(li);
        });
        box.style.display = 'block';
    }

    input.addEventListener('input', () => renderList(input.value));
    input.addEventListener('focus', () => renderList(input.value));
    input.addEventListener('blur', () => setTimeout(closeList, 150));

    input.addEventListener('keydown', e => {
        const items = box.querySelectorAll('.autocomplete-item');
        if (!items.length) return;
        if (e.key === 'ArrowDown') {
            e.preventDefault();
            activeIdx = activeIdx < 0 ? 0 : (activeIdx + 1) % items.length;
        } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            // activeIdx가 -1(선택 없음)일 때 (activeIdx - 1 + length) % length 공식을 그대로 쓰면
            // 마지막 항목이 아니라 그 바로 앞 항목이 선택되는 오프바이원 버그가 있어 분기 처리
            activeIdx = activeIdx < 0 ? items.length - 1 : (activeIdx - 1 + items.length) % items.length;
        } else if (e.key === 'Escape') {
            closeList(); return;
        } else if (e.key === 'Enter' && activeIdx >= 0) {
            e.preventDefault();
            items[activeIdx].dispatchEvent(new MouseEvent('mousedown'));
            return;
        } else { return; }
        items.forEach((el, i) => el.classList.toggle('active', i === activeIdx));
        if (activeIdx >= 0) input.value = items[activeIdx].textContent;
    });

    document.addEventListener('click', e => {
        if (!input.parentNode.contains(e.target)) closeList();
    });
})();

function highlight(text, query) {
    if (!query) return text;
    const escaped = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return text.replace(new RegExp(`(${escaped})`, 'gi'), '<mark class="search-highlight">$1</mark>');
}

function searchPlaces() {
    const query = document.getElementById('search-input').value.trim().toLowerCase();
    document.querySelectorAll('.container[id]').forEach(section => {
        const items = section.querySelectorAll('.places li, .lodging li');
        if (!items.length) return;
        let anyVisible = false;
        items.forEach(li => {
            const h3 = li.querySelector('h3');
            const desc = li.querySelector('p');
            const rawName = h3?._originalText ?? h3?.textContent ?? '';
            const rawDesc = desc?._originalText ?? desc?.textContent ?? '';
            if (h3 && !h3._originalText) h3._originalText = h3.textContent;
            if (desc && !desc._originalText) desc._originalText = desc.textContent;
            const searchTarget = (rawName + ' ' + rawDesc).toLowerCase();
            const visible = !query || searchTarget.includes(query);
            li.style.display = visible ? '' : 'none';
            if (h3) h3.innerHTML = visible && query ? highlight(rawName, query) : rawName;
            if (desc) desc.innerHTML = visible && query ? highlight(rawDesc, query) : rawDesc;
            if (visible) anyVisible = true;
        });
        let noResult = section.querySelector('.no-result');
        if (!anyVisible) {
            if (!noResult) {
                noResult = document.createElement('p');
                noResult.className = 'no-result';
                noResult.style.cssText = 'text-align:center; color:#999; padding:20px 0; font-size:1em;';
                noResult.textContent = '검색 결과가 없습니다.';
                section.appendChild(noResult);
            }
            noResult.style.display = 'block';
        } else if (noResult) {
            noResult.style.display = 'none';
        }
    });
}

// 이벤트 리스너 등록
// 카드 클릭 → 상세 페이지 이동 (즐겨찾기 버튼 클릭은 제외, 이미지 클릭은 라이트박스가 처리)
document.querySelectorAll('.places li[data-href], .lodging li[data-href]').forEach(li => {
    li.addEventListener('click', e => {
        if (e.target.closest('.fav-btn, .card-img-wrap img, .lodging-img-wrap img')) return;
        window.location.href = li.dataset.href;
    });
    li.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            window.location.href = li.dataset.href;
        }
    });
});

document.querySelectorAll('.hero-tag').forEach(btn => {
    btn.addEventListener('click', () => {
        if (btn.dataset.href) {
            window.location.href = btn.dataset.href;
            return;
        }
        const input = document.getElementById('search-input');
        if (input) { input.value = btn.dataset.query; searchPlaces(); }
        document.getElementById('places')?.scrollIntoView({ behavior: 'smooth' });
    });
});

document.getElementById('search-input')?.addEventListener('input', () => {
    searchPlaces();
    const clearBtn = document.getElementById('search-clear-btn');
    if (clearBtn) clearBtn.style.display = document.getElementById('search-input').value ? 'block' : 'none';
});
document.getElementById('search-btn')?.addEventListener('click', searchPlaces);
document.getElementById('search-clear-btn')?.addEventListener('click', () => {
    const input = document.getElementById('search-input');
    input.value = '';
    input.focus();
    document.getElementById('search-clear-btn').style.display = 'none';
    searchPlaces();
});

// 최근 본 여행지 렌더링
function renderRecentlyViewed() {
    const recent = readJSON('recently_viewed', []);
    const section = document.getElementById('recently-viewed-section');
    const list = document.getElementById('recently-viewed-list');
    if (!section || !list || recent.length === 0) return;

    list.innerHTML = '';
    recent.forEach(item => {
        const li = document.createElement('li');
        li.tabIndex = 0;
        // 카드 클릭 → 상세 페이지 이동 (이미지 클릭은 라이트박스가 처리)
        li.addEventListener('click', e => {
            if (e.target.closest('.card-img-wrap img')) return;
            window.location.href = item.href;
        });
        li.addEventListener('keydown', e => {
            if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); window.location.href = item.href; }
        });

        const wrap = document.createElement('div');
        wrap.className = 'card-img-wrap';

        const img = document.createElement('img');
        img.src = item.img;
        img.alt = item.name;
        img.loading = 'lazy';
        img.onerror = () => { img.src = './icon/incheon.png'; img.style.opacity = '0.3'; };

        const overlay = document.createElement('div');
        overlay.className = 'card-overlay';
        overlay.innerHTML = `<span>${item.name} 보기 →</span>`;

        wrap.appendChild(img);
        wrap.appendChild(overlay);

        const info = document.createElement('div');
        const h3 = document.createElement('h3');
        h3.textContent = item.name;
        info.appendChild(h3);

        li.appendChild(wrap);
        li.appendChild(info);
        list.appendChild(li);
    });

    section.style.display = 'block';
}

document.getElementById('clear-recent-btn')?.addEventListener('click', () => {
    localStorage.removeItem('recently_viewed');
    const section = document.getElementById('recently-viewed-section');
    if (section) section.style.display = 'none';
});

// 초기화
renderRecentlyViewed();

// bfcache 대응: 뒤로가기로 복원된 경우 재렌더링
window.addEventListener('pageshow', e => {
    if (e.persisted) renderRecentlyViewed();
});
