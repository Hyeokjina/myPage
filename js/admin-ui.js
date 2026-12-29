// ── 관리자 모드 화면 ─────────────────────────────────
// 모든 페이지 공통: 푸터의 전환 버튼, PIN 입력 창, 상단 "관리자 모드" 표시.
// 로그인 판단은 admin-auth.js(AdminAuth)가 하고, 이 파일은 보여주는 일만 한다.
//
// 관리자 모드일 때 <body>에 admin 클래스가 붙는다.
// 각 페이지의 추가·수정·삭제 버튼(4단계부터)은 AdminAuth.isAdmin()으로 확인하고,
// 'adminchange' 이벤트를 들어 모드가 바뀔 때 다시 그리면 된다.
//
// 필요 조건: common.js(showToast, trapFocus, releaseFocus), admin-auth.js 다음에 불러온다.

(function initAdminUI() {
    // 모바일 미리보기 창(iframe) 안에서는 만들지 않음 (화면 전환 버튼과 같은 규칙)
    if (window.self !== window.top) return;
    // admin-auth.js를 못 불러온 경우(오프라인 등)에는 관리자 화면을 만들지 않음
    if (typeof AdminAuth === 'undefined') return;

    // ── 상단 표시 ("🔧 관리자 모드 · 종료") ──
    const bar = document.createElement('div');
    bar.className = 'admin-bar';
    bar.setAttribute('role', 'status');
    const barText = document.createElement('span');
    barText.textContent = '🔧 관리자 모드';
    const barExit = document.createElement('button');
    barExit.type = 'button';
    barExit.className = 'admin-bar-exit';
    barExit.textContent = '종료';
    barExit.addEventListener('click', logout);
    bar.append(barText, barExit);
    document.body.appendChild(bar);

    // ── 푸터 전환 버튼 (화면 전환 버튼 옆) ──
    const footer = document.querySelector('footer');
    let switchBtn = null;
    if (footer) {
        switchBtn = document.createElement('button');
        switchBtn.type = 'button';
        switchBtn.className = 'view-switch-btn admin-switch-btn';
        switchBtn.addEventListener('click', () => {
            if (AdminAuth.isAdmin()) logout();
            else openLogin();
        });
        footer.appendChild(switchBtn);
    }

    // ── PIN 입력 창 ──
    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay admin-login-overlay';
    overlay.innerHTML = `
        <div class="modal admin-login" role="dialog" aria-modal="true" aria-labelledby="admin-login-title">
            <h3 id="admin-login-title">🔧 관리자 모드</h3>
            <p class="admin-login-desc">사이트 내용을 추가·수정·삭제하려면 관리자 PIN을 입력하세요.</p>
            <form class="admin-login-form">
                <label for="admin-pin" class="sr-only">관리자 PIN</label>
                <input type="password" id="admin-pin" inputmode="numeric" autocomplete="off" maxlength="12" placeholder="PIN" required>
                <p class="admin-login-error" aria-live="polite"></p>
                <div class="admin-login-actions">
                    <button type="button" class="admin-login-cancel">취소</button>
                    <button type="submit" class="admin-login-submit">확인</button>
                </div>
            </form>
        </div>`;
    document.body.appendChild(overlay);

    const modal = overlay.querySelector('.admin-login');
    const form = overlay.querySelector('.admin-login-form');
    const pinInput = overlay.querySelector('#admin-pin');
    const errorEl = overlay.querySelector('.admin-login-error');
    const submitBtn = overlay.querySelector('.admin-login-submit');

    function openLogin() {
        pinInput.value = '';
        errorEl.textContent = '';
        overlay.classList.add('open');
        document.body.style.overflow = 'hidden';
        trapFocus(modal);
        pinInput.focus();
    }

    function closeLogin() {
        overlay.classList.remove('open');
        document.body.style.overflow = '';
        releaseFocus(modal);
    }

    form.addEventListener('submit', async e => {
        e.preventDefault();
        submitBtn.disabled = true; // 확인 중에 여러 번 눌려서 실패 횟수가 한꺼번에 늘어나는 것 방지
        try {
            if (await AdminAuth.login(pinInput.value)) {
                closeLogin();
                showToast('관리자 모드로 전환했어요.');
            } else {
                const left = AdminAuth.lockSecondsLeft();
                errorEl.textContent = left > 0
                    ? `너무 많이 틀렸어요. ${left}초 뒤에 다시 시도해 주세요.`
                    : `PIN이 맞지 않아요. (남은 기회 ${AdminAuth.triesLeft()}번)`;
                pinInput.value = '';
                pinInput.focus();
            }
        } catch (err) {
            errorEl.textContent = err.message; // 잠김, 보안 연결이 아님 등
        } finally {
            submitBtn.disabled = false;
        }
    });

    overlay.querySelector('.admin-login-cancel').addEventListener('click', closeLogin);
    overlay.addEventListener('click', e => { if (e.target === overlay) closeLogin(); });
    document.addEventListener('keydown', e => {
        if (e.key === 'Escape' && overlay.classList.contains('open')) closeLogin();
    });

    async function logout() {
        await AdminAuth.logout();
        showToast('관리자 모드를 종료했어요.');
    }

    // ── 지금 상태를 화면에 반영 ──
    function render() {
        const isAdmin = AdminAuth.isAdmin();
        document.body.classList.toggle('admin', isAdmin);
        if (switchBtn) switchBtn.textContent = isAdmin ? '🔧 관리자 모드 종료' : '🔧 관리자';
    }

    document.addEventListener('adminchange', render);
    render();
})();

// ── 관리자 입력 창 (공통) ─────────────────────────────
// 추가·수정에 쓰는 입력 창을 "칸 목록"만 받아서 만들어 줌 → 숙소·관광지·지역·맛집·축제가 함께 사용
//
// 사용법:
//   AdminForm.open({
//     title: '새 숙소 추가',
//     fields: [{ name: 'name', label: '이름', type: 'text', required: true, maxlength: 30 }, ...],
//     values: { name: '송도 뷰 호텔', ... },   // 수정할 때 원래 값 (추가면 생략)
//     submitText: '추가',
//     onSubmit: async values => { ... }       // 오류가 있으면 { 칸이름: '안내 문구' }를 돌려주면 창이 안 닫힘
//   });
//
// 칸 type: text | textarea | number | select | list(쉼표로 구분한 목록 → 배열)
//          | image(사진 선택 → common.js의 resizeImage로 줄인 data URL, 사진 없음은 '')
// 입력값 검사(올바른 값인지)는 각 페이지가 onSubmit에서 함 — 이 창은 받은 오류를 보여주기만 함

const AdminForm = (() => {
    let overlay, modal, form, titleEl, fieldsEl, errorEl, submitBtn;
    let current = null; // 지금 열린 창의 설정

    // 창 틀은 처음 열 때 한 번만 만듦
    function build() {
        overlay = document.createElement('div');
        overlay.className = 'modal-overlay admin-form-overlay';
        overlay.innerHTML = `
            <div class="modal admin-form" role="dialog" aria-modal="true" aria-labelledby="admin-form-title">
                <h3 id="admin-form-title"></h3>
                <form novalidate>
                    <div class="admin-form-fields"></div>
                    <p class="admin-form-error" aria-live="polite"></p>
                    <div class="admin-login-actions">
                        <button type="button" class="admin-login-cancel">취소</button>
                        <button type="submit" class="admin-login-submit"></button>
                    </div>
                </form>
            </div>`;
        document.body.appendChild(overlay);
        modal = overlay.querySelector('.admin-form');
        form = overlay.querySelector('form');
        titleEl = overlay.querySelector('#admin-form-title');
        fieldsEl = overlay.querySelector('.admin-form-fields');
        errorEl = overlay.querySelector('.admin-form-error');
        submitBtn = overlay.querySelector('.admin-login-submit');

        form.addEventListener('submit', onSubmit);
        overlay.querySelector('.admin-login-cancel').addEventListener('click', close);
        overlay.addEventListener('click', e => { if (e.target === overlay) close(); });
        document.addEventListener('keydown', e => {
            if (e.key === 'Escape' && overlay.classList.contains('open')) close();
        });
    }

    // 사진 칸 — 실제 값은 숨은 칸(hidden)에 data URL로 담고, 화면엔 미리보기와 버튼만 보임
    // (파일 선택 칸 자체에는 값을 넣을 수 없어서, 수정할 때 원래 사진을 유지하려면 따로 담아 둘 곳이 필요함)
    function createImageInput(field, value, id, wrap) {
        const hidden = document.createElement('input');
        hidden.type = 'hidden';
        hidden.name = field.name;
        hidden.value = value || '';

        const file = document.createElement('input');
        file.type = 'file';
        file.id = id;
        file.accept = 'image/jpeg,image/png,image/webp';

        const preview = document.createElement('img');
        preview.className = 'admin-image-preview';
        preview.alt = '선택한 사진 미리보기';
        const empty = document.createElement('p');
        empty.className = 'admin-field-hint';
        empty.textContent = field.emptyText || '사진 없음';
        const removeBtn = document.createElement('button');
        removeBtn.type = 'button';
        removeBtn.className = 'admin-image-remove';
        removeBtn.textContent = '사진 빼기';

        const err = () => wrap.querySelector('.admin-field-error');
        const render = () => {
            const has = !!hidden.value;
            preview.src = has ? hidden.value : '';
            preview.hidden = !has;
            removeBtn.hidden = !has;
            empty.hidden = has;
        };

        file.addEventListener('change', async () => {
            const picked = file.files[0];
            if (!picked) return;
            wrap.classList.remove('has-error');
            err().textContent = '';
            const msg = checkImageFile(picked); // 종류·크기 확인 (common.js)
            if (msg) {
                wrap.classList.add('has-error');
                err().textContent = msg;
                file.value = '';
                return;
            }
            submitBtn.disabled = true; // 사진을 줄이는 동안 저장하면 사진이 빠진 채로 저장되므로 잠깐 잠금
            try {
                hidden.value = await resizeImage(picked);
                render();
            } catch {
                wrap.classList.add('has-error');
                err().textContent = '사진 파일을 읽을 수 없습니다. 다른 사진을 골라주세요.';
                file.value = '';
            } finally {
                submitBtn.disabled = false;
            }
        });
        removeBtn.addEventListener('click', () => {
            hidden.value = '';
            file.value = '';
            render();
        });

        render();
        const box = document.createElement('div');
        box.className = 'admin-image-box';
        box.append(preview, empty, removeBtn);
        return { input: file, extra: [hidden, box] };
    }

    // 칸 하나 만들기 (이름표 + 입력칸 + 안내 + 오류 자리)
    function createField(field, value) {
        const id = `admin-field-${field.name}`;
        const wrap = document.createElement('div');
        wrap.className = 'admin-field';

        const label = document.createElement('label');
        label.htmlFor = id;
        label.textContent = field.label + (field.required ? ' *' : '');

        let input;
        let extra = [];
        if (field.type === 'image') {
            ({ input, extra } = createImageInput(field, value, id, wrap));
        } else if (field.type === 'textarea') {
            input = document.createElement('textarea');
            input.rows = field.rows || 3;
        } else if (field.type === 'select') {
            input = document.createElement('select');
            field.options.forEach(opt => {
                const o = document.createElement('option');
                o.value = opt.value;
                o.textContent = opt.label;
                input.append(o);
            });
        } else {
            input = document.createElement('input');
            input.type = field.type === 'number' ? 'number' : 'text';
            if (field.type === 'number') {
                input.inputMode = 'decimal';
                if (field.min !== undefined) input.min = field.min;
                if (field.max !== undefined) input.max = field.max;
                if (field.step !== undefined) input.step = field.step;
            }
        }
        input.id = id;
        // 사진 칸은 값이 숨은 칸에 있으므로 이름·값 넣기를 건너뜀 (파일 칸에 값을 넣으면 오류가 남)
        if (field.type !== 'image') {
            input.name = field.name;
            if (field.maxlength) input.maxLength = field.maxlength;
            if (field.placeholder) input.placeholder = field.placeholder;
            // 목록(list)은 배열을 "a, b, c" 글자로 바꿔서 보여줌
            const shown = field.type === 'list' && Array.isArray(value) ? value.join(', ') : value;
            input.value = shown ?? (field.type === 'select' ? field.options[0].value : '');
        }

        wrap.append(label, ...extra, input);
        if (field.hint) {
            const hint = document.createElement('p');
            hint.className = 'admin-field-hint';
            hint.textContent = field.hint;
            wrap.append(hint);
        }
        const err = document.createElement('p');
        err.className = 'admin-field-error';
        err.id = `${id}-error`;
        input.setAttribute('aria-describedby', err.id);
        wrap.append(err);
        return wrap;
    }

    // 입력칸 값 모으기 — 목록은 쉼표로 나눠 배열로, 나머지는 앞뒤 공백만 정리한 글자 그대로
    // (숫자로 바꾸고 올바른지 확인하는 일은 각 페이지의 검사 함수가 함)
    function collect() {
        const values = {};
        current.fields.forEach(field => {
            const raw = form.elements[field.name].value;
            values[field.name] = field.type === 'list'
                ? raw.split(',').map(v => v.trim()).filter(Boolean)
                : raw.trim();
        });
        return values;
    }

    function showErrors(errors) {
        fieldsEl.querySelectorAll('.admin-field').forEach(wrap => wrap.classList.remove('has-error'));
        fieldsEl.querySelectorAll('.admin-field-error').forEach(p => { p.textContent = ''; });
        let first = null;
        Object.entries(errors).forEach(([name, msg]) => {
            // 칸 이름이 아니라 id로 찾음 — 사진 칸은 값(숨은 칸)과 화면의 칸(파일 선택)이 따로라서
            const input = document.getElementById(`admin-field-${name}`);
            if (!input) return;
            input.closest('.admin-field').classList.add('has-error');
            document.getElementById(`${input.id}-error`).textContent = msg;
            first = first || input;
        });
        first?.focus(); // 첫 번째로 틀린 칸으로 이동
    }

    async function onSubmit(e) {
        e.preventDefault();
        errorEl.textContent = '';
        submitBtn.disabled = true; // 저장 중에 두 번 눌려 같은 항목이 두 번 추가되는 것 방지
        try {
            const errors = await current.onSubmit(collect());
            if (errors && Object.keys(errors).length) {
                showErrors(errors);
                return;
            }
            close();
        } catch (err) {
            errorEl.textContent = err.message; // 저장 공간 부족, 이미 있는 id 등
        } finally {
            submitBtn.disabled = false;
        }
    }

    function open(options) {
        if (!overlay) build();
        current = options;
        titleEl.textContent = options.title;
        submitBtn.textContent = options.submitText || '저장';
        errorEl.textContent = '';
        fieldsEl.replaceChildren(...options.fields.map(f => createField(f, options.values?.[f.name])));
        overlay.classList.add('open');
        document.body.style.overflow = 'hidden';
        modal.scrollTop = 0;
        trapFocus(modal);
    }

    function close() {
        overlay.classList.remove('open');
        document.body.style.overflow = '';
        releaseFocus(modal);
        current = null;
    }

    return { open, close };
})();
