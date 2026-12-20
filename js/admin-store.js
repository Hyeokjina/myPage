// ── 관리자 데이터 저장소 ──────────────────────────────
// 사이트 콘텐츠(지역·관광지·숙소·맛집·축제)를 읽고 쓰는 유일한 통로.
// 페이지는 localStorage를 직접 쓰지 말고 반드시 AdminStore 함수만 사용한다.
//
// [지금 — 학습용]
//   기본 데이터: js/data/*.js 가 window.SITE_DATA 에 넣어둔 배열 (저장소에 커밋되는 원본)
//   관리자가 수정하면: 그 목록 전체를 localStorage('admin_data_<컬렉션>')에 복사해 저장
//   → 수정한 브라우저에서만 보임
//
// [나중에 — 서버 전환 (12단계)]
//   이 파일 안의 함수 내부만 fetch('/api/...') 호출로 바꾸면 된다.
//   그래서 모든 함수를 처음부터 async(Promise 반환)로 만들어 둠 →
//   페이지 쪽 코드(await AdminStore.list('lodgings') 등)는 바꿀 필요가 없다.
//
// 필요 조건: common.js(readJSON) 다음에, js/data/*.js 다음에 불러온다.
// 데이터 모델(각 항목의 칸)은 docs/admin/plan.md 의 "데이터 모델"을 따른다.

const AdminStore = (() => {
    // 다룰 수 있는 컬렉션(= 서버 DB의 테이블) 목록
    const COLLECTIONS = ['regions', 'attractions', 'lodgings', 'foods', 'festivals'];
    const KEY_PREFIX = 'admin_data_';

    function checkCollection(name) {
        if (!COLLECTIONS.includes(name)) throw new Error(`알 수 없는 컬렉션: ${name}`);
    }

    // 돌려줄 때는 복사본 — 받은 쪽에서 값을 바꿔도 저장된 데이터는 안 바뀜 (서버 응답과 같은 성질)
    const copy = value => structuredClone(value);

    // 원본 데이터 — js/data/*.js 가 아직 없으면 빈 배열
    function baseItems(name) {
        const data = (typeof window !== 'undefined' && window.SITE_DATA) || {};
        return Array.isArray(data[name]) ? data[name] : [];
    }

    // 지금 보여줄 목록: 관리자가 수정한 적 있으면 localStorage, 없으면 원본
    // 항상 새 복사본을 돌려줌 — 원본 배열(SITE_DATA)을 직접 돌려주면 create의 push가
    // 원본까지 바꿔서, 기본값 복원(reset)을 해도 새로고침 전까지 되돌아가지 않음
    function load(name) {
        const saved = readJSON(KEY_PREFIX + name, null);
        return Array.isArray(saved) ? saved : copy(baseItems(name));
    }

    // 저장 실패(저장 공간 부족 등)를 호출한 쪽이 알 수 있게 예외로 알림
    // (common.js의 writeJSON은 실패해도 false만 돌려줘서 여기서는 직접 저장)
    function persist(name, items) {
        try {
            localStorage.setItem(KEY_PREFIX + name, JSON.stringify(items));
        } catch {
            throw new Error('저장 공간이 부족합니다.');
        }
    }

    // 문자열 id 생성 (예: "lodgings-lq3k9x-4f2a") — 서버 DB의 id도 보통 문자열이라 같은 형식으로 맞춤
    function makeId(name) {
        const time = Date.now().toString(36);
        const rand = Math.random().toString(36).slice(2, 6);
        return `${name}-${time}-${rand}`;
    }

    function findIndex(items, id) {
        return items.findIndex(item => item.id === id);
    }

    return {
        COLLECTIONS,

        // 전체 목록
        async list(name) {
            checkCollection(name);
            return load(name); // load가 이미 새 복사본
        },

        // id로 하나 찾기 — 없으면 null
        async get(name, id) {
            checkCollection(name);
            return load(name).find(i => i.id === id) || null;
        },

        // 추가 — id가 없으면 자동 생성, 있으면(예: 지역 'jeonju') 중복 검사 후 사용
        async create(name, item) {
            checkCollection(name);
            const items = load(name);
            const id = item.id ? String(item.id) : makeId(name);
            if (findIndex(items, id) !== -1) throw new Error(`이미 있는 id입니다: ${id}`);
            const created = { ...copy(item), id };
            items.push(created);
            persist(name, items);
            return copy(created);
        },

        // 수정 — 바꿀 칸만 넘기면 나머지는 그대로 (id는 바꿀 수 없음)
        async update(name, id, changes) {
            checkCollection(name);
            const items = load(name);
            const index = findIndex(items, id);
            if (index === -1) throw new Error(`찾을 수 없는 항목입니다: ${id}`);
            const updated = { ...items[index], ...copy(changes), id };
            items[index] = updated;
            persist(name, items);
            return copy(updated);
        },

        // 삭제
        async remove(name, id) {
            checkCollection(name);
            const items = load(name);
            const index = findIndex(items, id);
            if (index === -1) throw new Error(`찾을 수 없는 항목입니다: ${id}`);
            items.splice(index, 1);
            persist(name, items);
        },

        // 기본값으로 되돌리기 — 이 브라우저에서 수정한 내용을 지우고 원본으로 (11단계 화면에서 사용)
        async reset(name) {
            checkCollection(name);
            localStorage.removeItem(KEY_PREFIX + name);
        },

        // 이 브라우저에서 수정한 적이 있는지 (11단계 "수정됨" 표시용)
        async isModified(name) {
            checkCollection(name);
            return localStorage.getItem(KEY_PREFIX + name) !== null;
        },
    };
})();
