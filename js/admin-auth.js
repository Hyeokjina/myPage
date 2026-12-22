// ── 관리자 인증 ──────────────────────────────────────
// 관리자 로그인·로그아웃·상태 확인을 담당하는 유일한 곳.
// 화면(admin-ui.js)과 페이지는 AdminAuth 함수만 사용한다.
//
// [지금 — 학습용]
//   PIN을 SHA-256 해시로 바꿔 아래 PIN_HASH와 비교한다.
//   ⚠️ JS 파일은 누구나 볼 수 있어서 진짜 보안이 아니다 ("막는 시늉").
//      해시라서 PIN 숫자 자체가 바로 보이지는 않지만, 코드를 고치면 우회할 수 있다.
//   로그인 상태는 sessionStorage에 저장 → 탭을 닫으면 자동으로 로그아웃
//
// [나중에 — 서버 전환 (12단계)]
//   login()은 서버에 아이디·비밀번호를 보내 토큰을 받고, logout()은 토큰을 지우는 식으로
//   이 파일 내부만 바꾼다. login/logout이 처음부터 async인 이유.
//
// PIN 바꾸는 법: 터미널에서 아래 명령의 결과(64글자)를 PIN_HASH에 붙여넣기 ('1234' 자리에 새 PIN)
//   node -p "require('crypto').createHash('sha256').update('1234').digest('hex')"

const AdminAuth = (() => {
    const PIN_HASH = '03ac674216f3e15c761ee1a5e255f067953623c8b388b4459e13f978d7c846f4'; // 임시 PIN: 1234
    const SESSION_KEY = 'admin_session';
    const FAIL_KEY = 'admin_login_fail';
    const MAX_TRIES = 5;            // 연속으로 이만큼 틀리면
    const LOCK_MS = 30 * 1000;      // 30초 동안 로그인 막기 (아무 숫자나 계속 넣어보는 것 방지)

    function readSession(key) {
        try { return JSON.parse(sessionStorage.getItem(key)); } catch { return null; }
    }

    // 상태가 바뀌면 페이지에 알림 → 관리자 버튼을 그리는 쪽이 이 이벤트를 듣고 다시 그린다
    function notify() {
        document.dispatchEvent(new CustomEvent('adminchange', { detail: { isAdmin: AdminAuth.isAdmin() } }));
    }

    // 글자 → SHA-256 해시(16진수 64글자)
    // crypto.subtle은 보안 연결(https, localhost, 127.0.0.1)에서만 동작함
    async function sha256(text) {
        if (!window.crypto?.subtle) {
            throw new Error('보안 연결(https 또는 로컬 서버)에서만 로그인할 수 있습니다.');
        }
        const bytes = new TextEncoder().encode(text);
        const hash = await crypto.subtle.digest('SHA-256', bytes);
        return Array.from(new Uint8Array(hash), b => b.toString(16).padStart(2, '0')).join('');
    }

    return {
        // 지금 관리자 모드인지 (화면을 그릴 때마다 바로 확인해야 해서 async가 아님)
        isAdmin() {
            return readSession(SESSION_KEY) !== null;
        },

        // 로그인이 잠겨 있으면 남은 초, 아니면 0
        lockSecondsLeft() {
            const fail = readSession(FAIL_KEY);
            if (!fail || !fail.lockedUntil) return 0;
            return Math.max(0, Math.ceil((fail.lockedUntil - Date.now()) / 1000));
        },

        // PIN 확인 → 맞으면 true, 틀리면 false. 잠겨 있으면 Error
        async login(pin) {
            const left = this.lockSecondsLeft();
            if (left > 0) throw new Error(`너무 많이 틀렸어요. ${left}초 뒤에 다시 시도해 주세요.`);

            const ok = (await sha256(String(pin))) === PIN_HASH;
            if (!ok) {
                const fail = readSession(FAIL_KEY) || { count: 0 };
                fail.count = (fail.lockedUntil ? 0 : fail.count) + 1; // 잠금이 풀린 뒤엔 다시 0부터
                fail.lockedUntil = fail.count >= MAX_TRIES ? Date.now() + LOCK_MS : null;
                sessionStorage.setItem(FAIL_KEY, JSON.stringify(fail));
                return false;
            }
            sessionStorage.removeItem(FAIL_KEY);
            sessionStorage.setItem(SESSION_KEY, JSON.stringify({ since: Date.now() }));
            notify();
            return true;
        },

        async logout() {
            sessionStorage.removeItem(SESSION_KEY);
            notify();
        },

        // 남은 실패 가능 횟수 (안내 문구용)
        triesLeft() {
            const fail = readSession(FAIL_KEY);
            return MAX_TRIES - (fail && !fail.lockedUntil ? fail.count : 0);
        },
    };
})();
