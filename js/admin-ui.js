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
