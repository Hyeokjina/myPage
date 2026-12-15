const PLANS_KEY = 'travel_plans';
const SCHEDULES_KEY = 'travel_schedules';
const CHECKLISTS_KEY = 'travel_checklists';

const DEFAULT_CHECKLIST = [
  { category: '서류·소지품', items: ['신분증/여권', '지갑·현금', '충전기', '보조배터리'] },
  { category: '의류·용품',   items: ['옷·속옷·양말', '우산/우비', '편한 신발'] },
  { category: '세면·위생',   items: ['칫솔·치약', '세면도구', '선크림', '상비약'] },
  { category: '여행 준비',   items: ['숙소 예약 확인', '교통 예약 확인', '여행 일정 저장'] },
];
let activeCatFilter = '전체';
let dragSrcId = null;

// ── 플랜 관리 ──────────────────────────────────────

function getPlans() {
  return readJSON(PLANS_KEY, []);
}

function getAllSchedules() {
  return readJSON(SCHEDULES_KEY, {});
}

function savePlans(plans) {
  writeJSON(PLANS_KEY, plans);
}

function getActivePlanId() {
  return localStorage.getItem('active_plan_id') || null;
}

function setActivePlanId(id) {
  localStorage.setItem('active_plan_id', id);
}

// 모달 열기/닫기
function openPlanModal() {
  const modal = document.getElementById('plan-modal');
  modal.classList.add('open');
  trapFocus(modal);
}

function closePlanModal() {
  const modal = document.getElementById('plan-modal');
  modal.classList.remove('open');
  document.getElementById('plan-form').reset();
  releaseFocus(modal);
}

function closePlanModalOutside(e) {
  if (e.target === document.getElementById('plan-modal')) closePlanModal();
}

// 플랜 생성
document.getElementById('plan-form').addEventListener('submit', e => {
  e.preventDefault();

  const name = document.getElementById('p-name').value.trim();
  const start = document.getElementById('p-start').value;
  const end = document.getElementById('p-end').value;

  if (start > end) {
    alert('종료일은 시작일 이후여야 합니다.');
    return;
  }

  const plan = { id: Date.now(), name, start, end };
  const plans = getPlans();
  plans.push(plan);
  savePlans(plans);

  closePlanModal();
  renderPlanList();
  selectPlan(plan.id);
});

// 플랜 삭제
function deletePlan(id) {
  if (!confirm('플랜을 삭제하면 해당 일정도 모두 삭제됩니다. 계속할까요?')) return;

  const plans = getPlans().filter(p => String(p.id) !== String(id));
  savePlans(plans);

  // 해당 플랜 일정 삭제
  const all = getAllSchedules();
  delete all[id];
  writeJSON(SCHEDULES_KEY, all);

  // 해당 플랜 체크리스트 삭제
  const allChecklists = getAllChecklists();
  delete allChecklists[id];
  writeJSON(CHECKLISTS_KEY, allChecklists, true);

  // 활성 플랜이 삭제된 경우 초기화
  if (String(getActivePlanId()) === String(id)) {
    localStorage.removeItem('active_plan_id');
    document.getElementById('schedule-section').style.display = 'none';
    document.getElementById('list-section').style.display = 'none';
    document.getElementById('schedule-stats').style.display = 'none';
    document.getElementById('checklist-section').style.display = 'none';
  }

  renderPlanList();
}

// 플랜 수정 모달
function openRenameModal(plan) {
  document.getElementById('r-id').value = plan.id;
  document.getElementById('r-name').value = plan.name;
  document.getElementById('r-start').value = plan.start;
  document.getElementById('r-end').value = plan.end;
  const modal = document.getElementById('rename-modal');
  modal.classList.add('open');
  trapFocus(modal);
}

function closeRenameModal() {
  const modal = document.getElementById('rename-modal');
  modal.classList.remove('open');
  document.getElementById('rename-form').reset();
  releaseFocus(modal);
}

function closeRenameModalOutside(e) {
  if (e.target === document.getElementById('rename-modal')) closeRenameModal();
}

document.getElementById('rename-form').addEventListener('submit', e => {
  e.preventDefault();

  const id = Number(document.getElementById('r-id').value);
  const name = document.getElementById('r-name').value.trim();
  const start = document.getElementById('r-start').value;
  const end = document.getElementById('r-end').value;

  if (start > end) {
    alert('종료일은 시작일 이후여야 합니다.');
    return;
  }

  const plans = getPlans().map(p =>
    p.id === id ? { ...p, name, start, end } : p
  );
  savePlans(plans);
  closeRenameModal();
  renderPlanList();

  if (String(getActivePlanId()) === String(id)) renderScheduleList();
});

// 플랜 선택
function selectPlan(id) {
  setActivePlanId(id);
  renderPlanList();
  renderScheduleList();

  document.getElementById('schedule-section').style.display = 'block';
  document.getElementById('list-section').style.display = 'block';
  document.getElementById('checklist-section').style.display = 'block';
  renderChecklist();
}

// 플랜 목록 렌더링
function renderPlanList() {
  const plans = getPlans();
  const list = document.getElementById('plan-list');
  const emptyMsg = document.getElementById('plan-empty-msg');
  const activePlanId = getActivePlanId();

  list.innerHTML = '';

  if (plans.length === 0) {
    emptyMsg.style.display = 'block';
    document.getElementById('schedule-section').style.display = 'none';
    document.getElementById('list-section').style.display = 'none';
    document.getElementById('schedule-stats').style.display = 'none';
    document.getElementById('checklist-section').style.display = 'none';
    return;
  }
  emptyMsg.style.display = 'none';

  plans.forEach(plan => {
    const li = document.createElement('li');
    li.className = 'plan-card' + (String(plan.id) === String(activePlanId) ? ' active' : '');
    li.addEventListener('click', () => selectPlan(plan.id));

    // D-day 계산
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const startDate = new Date(plan.start + 'T00:00:00');
    const endDate = new Date(plan.end + 'T00:00:00');
    const diffStart = Math.round((startDate - today) / (1000 * 60 * 60 * 24));
    const diffEnd = Math.round((endDate - today) / (1000 * 60 * 60 * 24));

    let ddayText, ddayClass;
    if (diffStart > 0) {
      ddayText = `D-${diffStart}`;
      ddayClass = 'dday-upcoming';
    } else if (diffEnd >= 0) {
      ddayText = '여행 중';
      ddayClass = 'dday-active';
    } else {
      ddayText = `D+${Math.abs(diffEnd)}`;
      ddayClass = 'dday-past';
    }

    const icon = document.createElement('div');
    icon.className = 'plan-icon';
    icon.textContent = '✈️';

    const info = document.createElement('div');
    info.className = 'plan-info';

    const nameEl = document.createElement('div');
    nameEl.className = 'plan-name';
    nameEl.textContent = plan.name;

    const periodEl = document.createElement('div');
    periodEl.className = 'plan-period';
    periodEl.textContent = `${plan.start} ~ ${plan.end}`;

    // 진행률 계산
    const allSchedules = getAllSchedules();
    const planSchedules = allSchedules[plan.id] || [];
    const total = planSchedules.length;
    const done = planSchedules.filter(s => s.done).length;
    const pct = total === 0 ? 0 : Math.round((done / total) * 100);

    const progressWrap = document.createElement('div');
    progressWrap.className = 'plan-progress-wrap';

    const bar = document.createElement('div');
    bar.className = 'plan-progress-bar';

    const fill = document.createElement('div');
    fill.className = 'plan-progress-fill';
    fill.style.width = pct + '%';

    const label = document.createElement('span');
    label.className = 'plan-progress-label' + (total > 0 && done === total ? ' done-all' : '');
    label.textContent = total === 0 ? '일정 없음' : (done === total ? '완료!' : `${done}/${total}`);

    bar.appendChild(fill);
    progressWrap.appendChild(bar);
    progressWrap.appendChild(label);

    const ddayEl = document.createElement('span');
    ddayEl.className = `dday-badge ${ddayClass}`;
    ddayEl.textContent = ddayText;

    const nameRow = document.createElement('div');
    nameRow.className = 'plan-name-row';
    nameRow.appendChild(nameEl);
    nameRow.appendChild(ddayEl);

    info.appendChild(nameRow);
    info.appendChild(periodEl);
    info.appendChild(progressWrap);

    const planActions = document.createElement('div');
    planActions.className = 'plan-actions';

    const editBtn = document.createElement('button');
    editBtn.className = 'plan-edit-btn';
    editBtn.textContent = '✏️';
    editBtn.setAttribute('aria-label', '플랜 수정');
    editBtn.addEventListener('click', ev => {
      ev.stopPropagation();
      openRenameModal(plan);
    });

    const delBtn = document.createElement('button');
    delBtn.className = 'plan-del-btn';
    delBtn.textContent = '🗑️';
    delBtn.setAttribute('aria-label', '플랜 삭제');
    delBtn.addEventListener('click', ev => {
      ev.stopPropagation();
      deletePlan(plan.id);
    });

    planActions.appendChild(editBtn);
    planActions.appendChild(delBtn);

    li.appendChild(icon);
    li.appendChild(info);
    li.appendChild(planActions);
    list.appendChild(li);
  });
}

// ── 일정 관리 ──────────────────────────────────────

function getSchedules() {
  const all = getAllSchedules();
  const id = getActivePlanId();
  return id ? (all[id] || []) : [];
}

function saveSchedules(schedules) {
  const all = getAllSchedules();
  const id = getActivePlanId();
  if (!id) return;
  all[id] = schedules;
  writeJSON(SCHEDULES_KEY, all);
}

// 카테고리 버튼 클릭 처리
function initCategorySelector(selectorId) {
  const selector = document.getElementById(selectorId);
  selector.querySelectorAll('.cat-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      selector.querySelectorAll('.cat-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
    });
  });
}

function getSelectedCategory(selectorId) {
  const active = document.querySelector(`#${selectorId} .cat-btn.active`);
  return active ? active.dataset.value : '기타';
}

function setSelectedCategory(selectorId, value) {
  const selector = document.getElementById(selectorId);
  selector.querySelectorAll('.cat-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.value === value);
  });
}

initCategorySelector('s-category');
initCategorySelector('e-category');

document.getElementById('schedule-form').addEventListener('submit', e => {
  e.preventDefault();
  if (!getActivePlanId()) return;

  const schedule = {
    id: Date.now(),
    date: document.getElementById('s-date').value,
    time: document.getElementById('s-time').value,
    place: document.getElementById('s-place').value.trim(),
    memo: document.getElementById('s-memo').value.trim(),
    category: getSelectedCategory('s-category'),
    done: false
  };

  const schedules = getSchedules();
  schedules.push(schedule);
  schedules.sort((a, b) => {
    const da = a.date + (a.time || '00:00');
    const db = b.date + (b.time || '00:00');
    return da.localeCompare(db);
  });
  saveSchedules(schedules);

  renderScheduleList();
  renderPlanList();
  e.target.reset();

  const newEl = document.querySelector(`[data-id="${schedule.id}"]`);
  if (newEl) newEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
});

// 일정 수정 모달 열기/닫기
function openEditModal(schedule) {
  document.getElementById('e-id').value = schedule.id;
  document.getElementById('e-date').value = schedule.date;
  document.getElementById('e-time').value = schedule.time || '';
  document.getElementById('e-place').value = schedule.place;
  document.getElementById('e-memo').value = schedule.memo || '';
  setSelectedCategory('e-category', schedule.category || '관광');
  document.getElementById('e-warn').style.display = 'none';
  const editModal = document.getElementById('edit-modal');
  editModal.classList.add('open');
  trapFocus(editModal);
}

function closeEditModal() {
  const editModal = document.getElementById('edit-modal');
  editModal.classList.remove('open');
  document.getElementById('edit-form').reset();
  releaseFocus(editModal);
}

function closeEditModalOutside(e) {
  if (e.target === document.getElementById('edit-modal')) closeEditModal();
}

// 날짜 범위 벗어남 경고 헬퍼
function checkDateInRange(date, warnElId) {
  const activePlanId = getActivePlanId();
  const plan = getPlans().find(p => String(p.id) === String(activePlanId));
  const warnEl = document.getElementById(warnElId);
  if (!plan || !date || !warnEl) return;

  if (date < plan.start || date > plan.end) {
    warnEl.textContent = `⚠️ 선택한 날짜(${date})가 플랜 기간(${plan.start} ~ ${plan.end}) 밖입니다.`;
    warnEl.style.display = 'block';
  } else {
    warnEl.style.display = 'none';
  }
}

// 일정 추가 폼 날짜 변경 시 경고
document.getElementById('s-date').addEventListener('change', e => {
  checkDateInRange(e.target.value, 's-warn');
});

// 일정 수정 저장
document.getElementById('edit-form').addEventListener('submit', e => {
  e.preventDefault();

  const id = Number(document.getElementById('e-id').value);
  const date = document.getElementById('e-date').value;
  const time = document.getElementById('e-time').value;
  const place = document.getElementById('e-place').value.trim();
  const memo = document.getElementById('e-memo').value.trim();

  const category = getSelectedCategory('e-category');
  const schedules = getSchedules().map(s =>
    s.id === id ? { ...s, date, time, place, memo, category } : s
  );
  schedules.sort((a, b) => {
    const da = a.date + (a.time || '00:00');
    const db = b.date + (b.time || '00:00');
    return da.localeCompare(db);
  });
  saveSchedules(schedules);

  closeEditModal();
  renderScheduleList();
  renderPlanList();
});

// 수정 모달 날짜 변경 시 경고
document.getElementById('e-date').addEventListener('change', e => {
  checkDateInRange(e.target.value, 'e-warn');
});

function toggleDone(id) {
  const schedules = getSchedules().map(s =>
    s.id === id ? { ...s, done: !s.done } : s
  );
  saveSchedules(schedules);
  renderScheduleList();
  renderPlanList();
}

function deleteSchedule(id) {
  saveSchedules(getSchedules().filter(s => s.id !== id));
  renderScheduleList();
  renderPlanList();
}

// ▲▼ 버튼으로 일정 순서 바꾸기 — 드래그가 안 되는 휴대폰(터치)·키보드 사용자용
// 화면에서 바로 위/아래에 보이는 일정(neighborId)과 저장 배열 속 자리를 맞바꿈
function swapSchedules(id, neighborId) {
  const all = getSchedules();
  const a = all.findIndex(s => s.id === id);
  const b = all.findIndex(s => s.id === neighborId);
  if (a === -1 || b === -1) return;
  [all[a], all[b]] = [all[b], all[a]];
  saveSchedules(all);
  renderScheduleList();
  renderPlanList();
  // 다시 그리면 버튼이 새로 만들어져 포커스가 사라지므로, 키보드로 연속 이동할 수 있게 같은 일정의 버튼에 포커스 복원
  const dir = b < a ? 'up' : 'down';
  document.querySelector(`.schedule-card[data-id="${id}"] .move-btn[data-dir="${dir}"]`)?.focus();
}

function renderScheduleList() {
  const schedules = getSchedules();
  const list = document.getElementById('schedule-list');
  const emptyMsg = document.getElementById('empty-msg');
  const countEl = document.getElementById('schedule-count');

  // 현재 플랜명을 섹션 제목에 반영
  const activePlanId = getActivePlanId();
  const plan = getPlans().find(p => String(p.id) === String(activePlanId));
  if (plan) {
    document.querySelector('#schedule-section h2').textContent = `${plan.name} — 일정 추가`;
    countEl.closest('h2').firstChild.textContent = `${plan.name} 일정 `;
  }

  const filtered = activeCatFilter === '전체'
    ? schedules
    : schedules.filter(s => (s.category || '기타') === activeCatFilter);

  list.innerHTML = '';
  countEl.textContent = filtered.length;

  if (filtered.length === 0) {
    emptyMsg.style.display = 'block';
    return;
  }
  emptyMsg.style.display = 'none';

  // 날짜별 그룹핑
  // dateOrder는 일정이 추가/드래그된 순서가 아니라 항상 날짜 오름차순으로 정렬
  // (예: Day 3 일정을 Day 1보다 먼저 추가하면 그 순서 그대로 표시되던 문제 방지)
  // 날짜 input은 "YYYY-MM-DD" 형식이라 문자열 정렬 = 날짜순 정렬
  const grouped = {};
  const dateOrder = [];
  filtered.forEach(s => {
    if (!grouped[s.date]) { grouped[s.date] = []; dateOrder.push(s.date); }
    grouped[s.date].push(s);
  });
  dateOrder.sort();

  const DAY_NAMES = ['일', '월', '화', '수', '목', '금', '토'];

  dateOrder.forEach(date => {
    const headerLi = document.createElement('li');
    headerLi.className = 'schedule-date-header';
    const d = new Date(date + 'T00:00:00');
    const span = document.createElement('span');
    span.className = 'schedule-date-header-text';
    span.textContent = `${d.getFullYear()}년 ${d.getMonth() + 1}월 ${d.getDate()}일 (${DAY_NAMES[d.getDay()]})`;
    headerLi.appendChild(span);
    list.appendChild(headerLi);

    grouped[date].forEach((s, i, group) => {
    const dateObj = new Date(s.date + 'T00:00:00');
    const month = dateObj.toLocaleString('ko-KR', { month: 'short' });
    const day = dateObj.getDate();

    const cat = s.category || '기타';
    const li = document.createElement('li');
    li.className = 'schedule-card reveal' + (s.done ? ' done' : '');
    li.dataset.id = s.id;
    li.dataset.category = cat;

    const catBar = document.createElement('div');
    catBar.className = `cat-bar cat-${cat}`;

    const dateBlock = document.createElement('div');
    dateBlock.className = 's-date-block';

    const monthEl = document.createElement('div');
    monthEl.className = 's-month';
    monthEl.textContent = month;

    const dayEl = document.createElement('div');
    dayEl.className = 's-day';
    dayEl.textContent = day;

    dateBlock.appendChild(monthEl);
    dateBlock.appendChild(dayEl);

    const divider = document.createElement('div');
    divider.className = 's-divider';

    const info = document.createElement('div');
    info.className = 's-info';

    const placeRow = document.createElement('div');
    placeRow.className = 's-place-row';

    const placeEl = document.createElement('div');
    placeEl.className = 's-place';
    placeEl.textContent = s.place;

    const catBadge = document.createElement('span');
    catBadge.className = `cat-badge cat-badge-${cat}`;
    catBadge.textContent = cat;

    placeRow.appendChild(placeEl);
    placeRow.appendChild(catBadge);
    info.appendChild(placeRow);

    if (s.time) {
      const timeEl = document.createElement('div');
      timeEl.className = 's-time';
      timeEl.textContent = s.time;
      info.appendChild(timeEl);
    }

    if (s.memo) {
      const memoEl = document.createElement('div');
      memoEl.className = 's-memo';
      memoEl.textContent = s.memo;
      info.appendChild(memoEl);
    }

    const actions = document.createElement('div');
    actions.className = 's-actions';

    const checkBtn = document.createElement('button');
    checkBtn.className = 'check-btn' + (s.done ? ' checked' : '');
    checkBtn.textContent = s.done ? '✓' : '○';
    checkBtn.setAttribute('aria-label', '완료 토글');
    checkBtn.addEventListener('click', () => toggleDone(s.id));

    const delBtn = document.createElement('button');
    delBtn.className = 'delete-btn';
    delBtn.textContent = '✕';
    delBtn.setAttribute('aria-label', '일정 삭제');
    delBtn.addEventListener('click', () => {
      if (!confirm('일정을 삭제할까요?')) return;
      deleteSchedule(s.id);
    });

    actions.appendChild(checkBtn);
    actions.appendChild(delBtn);

    // 카드 클릭 → 수정 모달 (버튼 클릭은 제외)
    li.addEventListener('click', ev => {
      if (ev.target.closest('.s-actions, .move-btns')) return;
      openEditModal(s);
    });

    const dragHandle = document.createElement('div');
    dragHandle.className = 'drag-handle';
    dragHandle.textContent = '⠿';
    dragHandle.setAttribute('aria-hidden', 'true');

    // ▲ 드래그 핸들 ▼ 를 세로로 묶음 — 같은 날짜 안에서 맨 위/맨 아래면 해당 버튼 비활성화
    const moveBtns = document.createElement('div');
    moveBtns.className = 'move-btns';
    const prev = group[i - 1];
    const next = group[i + 1];
    [['up', '▲', '위로 이동', prev], ['down', '▼', '아래로 이동', next]].forEach(([dir, icon, label, neighbor]) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'move-btn';
      btn.dataset.dir = dir;
      btn.textContent = icon;
      btn.setAttribute('aria-label', `${s.place} ${label}`);
      btn.title = label;
      btn.disabled = !neighbor;
      if (neighbor) btn.addEventListener('click', () => swapSchedules(s.id, neighbor.id));
      moveBtns.appendChild(btn);
      if (dir === 'up') moveBtns.appendChild(dragHandle);
    });

    li.draggable = true;
    li.addEventListener('dragstart', e => {
      dragSrcId = s.id;
      li.classList.add('dragging');
      e.dataTransfer.effectAllowed = 'move';
    });
    li.addEventListener('dragend', () => {
      li.classList.remove('dragging');
      document.querySelectorAll('.schedule-card').forEach(el => el.classList.remove('drag-over'));
    });
    li.addEventListener('dragover', e => {
      e.preventDefault();
      e.dataTransfer.dropEffect = 'move';
      document.querySelectorAll('.schedule-card').forEach(el => el.classList.remove('drag-over'));
      if (dragSrcId !== s.id) li.classList.add('drag-over');
    });
    li.addEventListener('drop', e => {
      e.preventDefault();
      li.classList.remove('drag-over');
      if (dragSrcId === null || dragSrcId === s.id) return;
      const all = getSchedules();
      const fromIdx = all.findIndex(sc => sc.id === dragSrcId);
      const toIdx = all.findIndex(sc => sc.id === s.id);
      if (fromIdx === -1 || toIdx === -1) return;
      const [moved] = all.splice(fromIdx, 1);
      all.splice(toIdx, 0, moved);
      saveSchedules(all);
      renderScheduleList();
      renderPlanList();
    });

    li.appendChild(moveBtns);
    li.appendChild(catBar);
    li.appendChild(dateBlock);
    li.appendChild(divider);
    li.appendChild(info);
    li.appendChild(actions);

    list.appendChild(li);
    }); // grouped[date].forEach 끝
  }); // dateOrder.forEach 끝

  renderStats();
}

// ── 복사 / 공유 / 저장 / 인쇄 ──────────────────────────

function buildScheduleText() {
  const schedules = getSchedules();
  if (schedules.length === 0) return null;
  const activePlanId = getActivePlanId();
  const plan = getPlans().find(p => String(p.id) === String(activePlanId));
  const title = plan ? `[${plan.name}] ${plan.start} ~ ${plan.end}` : '여행 일정';
  // 화면의 날짜별 타임라인과 동일하게 날짜 오름차순으로 — 같은 날짜 안에서의 순서(드래그 순서)는 그대로 유지 (stable sort)
  const lines = schedules.slice().sort((a, b) => a.date.localeCompare(b.date)).map(s => {
    const time = s.time ? ` ${s.time}` : '';
    const memo = s.memo ? ` (${s.memo})` : '';
    const done = s.done ? ' ✓' : '';
    return `${s.date}${time}  ${s.place}${memo}${done}`;
  });
  return `${title}\n${'─'.repeat(30)}\n${lines.join('\n')}`;
}

// 공유 버튼이 Web Share API 미지원 환경에서 클립보드 복사로 자동 대체하므로
// 별도 "복사" 버튼은 완전히 중복이라 제거함 (shareSchedule()의 else 분기 참고)
function shareSchedule() {
  const text = buildScheduleText();
  if (!text) { showToast('일정이 없습니다.'); return; }
  if (navigator.share) {
    navigator.share({ title: '내 여행 일정', text }).catch(() => {});
  } else {
    navigator.clipboard.writeText(text)
      .then(() => showToast('공유를 지원하지 않는 환경입니다. 텍스트를 복사했습니다.'))
      .catch(() => showToast('복사에 실패했습니다.'));
  }
}

function downloadSchedule() {
  const text = buildScheduleText();
  if (!text) { showToast('일정이 없습니다.'); return; }
  const activePlanId = getActivePlanId();
  const plan = getPlans().find(p => String(p.id) === String(activePlanId));
  const filename = plan ? `${plan.name}-일정.txt` : '여행일정.txt';
  const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

// ── ESC 키로 모달 닫기 ──────────────────────────────

document.addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  if (document.getElementById('edit-modal').classList.contains('open')) {
    closeEditModal();
  } else if (document.getElementById('rename-modal').classList.contains('open')) {
    closeRenameModal();
  } else if (document.getElementById('plan-modal').classList.contains('open')) {
    closePlanModal();
  }
});

// ── 통계 렌더링 ────────────────────────────────────

function setStatItem(id, label, value) {
  const el = document.getElementById(id);
  el.textContent = '';
  const strong = document.createElement('strong');
  strong.textContent = value;
  el.append(label + ' ', strong);
}

function renderStats() {
  const schedules = getSchedules();
  const statsEl = document.getElementById('schedule-stats');

  if (schedules.length === 0) {
    statsEl.style.display = 'none';
    return;
  }
  statsEl.style.display = 'flex';

  const total = schedules.length;
  const done = schedules.filter(s => s.done).length;
  const rate = Math.round((done / total) * 100);

  setStatItem('stat-total', '전체', `${total}개`);
  setStatItem('stat-done', '완료', `${done}개`);
  setStatItem('stat-rate', '완료율', `${rate}%`);

  const catOrder = ['관광', '식사', '숙박', '교통', '쇼핑', '기타'];
  const catCount = {};
  schedules.forEach(s => {
    const cat = s.category || '기타';
    catCount[cat] = (catCount[cat] || 0) + 1;
  });

  const catsEl = document.getElementById('stats-cats');
  catsEl.innerHTML = '';
  catOrder.forEach(cat => {
    if (!catCount[cat]) return;
    const badge = document.createElement('span');
    badge.className = `stats-cat-badge cat-badge-${cat}`;
    badge.textContent = `${cat} ${catCount[cat]}`;
    catsEl.appendChild(badge);
  });
}

// ── 이벤트 리스너 ──────────────────────────────────

document.querySelectorAll('.cat-filter-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.cat-filter-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    activeCatFilter = btn.dataset.cat;
    renderScheduleList();
  });
});

// ── 데이터 내보내기 / 가져오기 ────────────────────────

function exportPlannerData() {
  const data = { plans: getPlans(), schedules: getAllSchedules(), checklists: getAllChecklists() };
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `planner-backup-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

document.getElementById('export-plan-btn')?.addEventListener('click', exportPlannerData);

// 가져오기 파일 검사 — 바깥에서 온 데이터라 플랜·일정·체크리스트를 하나하나 확인하고 정리한 뒤에만 저장
// 형식이 틀린 항목은 버리고(null), 쓸 수 있는 항목은 필요한 칸만 올바른 형태로 다시 만듦
const SCHEDULE_CATEGORIES = ['관광', '식사', '숙박', '교통', '쇼핑', '기타'];
const isDateText = v => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v); // date input 형식 YYYY-MM-DD
const textOrEmpty = (v, max) => (typeof v === 'string' ? v.slice(0, max) : '');

function cleanPlan(p) {
  if (!p || typeof p !== 'object' || !Number.isFinite(p.id)) return null;
  if (typeof p.name !== 'string' || !p.name.trim()) return null;
  if (!isDateText(p.start) || !isDateText(p.end) || p.start > p.end) return null;
  return { id: p.id, name: p.name.slice(0, 30), start: p.start, end: p.end };
}

function cleanSchedule(s) {
  if (!s || typeof s !== 'object' || !Number.isFinite(s.id)) return null;
  if (!isDateText(s.date)) return null;
  if (typeof s.place !== 'string' || !s.place.trim()) return null;
  return {
    id: s.id,
    date: s.date,
    time: typeof s.time === 'string' && /^\d{2}:\d{2}$/.test(s.time) ? s.time : '',
    place: s.place.slice(0, 30),
    memo: textOrEmpty(s.memo, 80),
    category: SCHEDULE_CATEGORIES.includes(s.category) ? s.category : '기타',
    done: s.done === true,
  };
}

function cleanChecklistItem(i) {
  if (!i || typeof i !== 'object' || !Number.isFinite(i.id)) return null;
  if (typeof i.text !== 'string' || !i.text.trim()) return null;
  return {
    id: i.id,
    text: i.text.slice(0, 30),
    checked: i.checked === true,
    category: typeof i.category === 'string' && i.category ? i.category.slice(0, 30) : '직접 추가',
  };
}

// 플랜 id별로 묶인 객체({ 플랜id: [항목, ...] })를 정리 — 남아 있는 플랜의 것만 남김
function cleanByPlan(obj, planIds, cleanItem) {
  const result = {};
  if (!obj || typeof obj !== 'object') return result;
  planIds.forEach(id => {
    if (Array.isArray(obj[id])) result[id] = obj[id].map(cleanItem).filter(Boolean);
  });
  return result;
}

document.getElementById('import-plan-input')?.addEventListener('change', e => {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = ev => {
    try {
      const data = JSON.parse(ev.target.result);
      if (!data || !Array.isArray(data.plans) || !data.schedules || typeof data.schedules !== 'object') {
        showToast('올바른 플래너 백업 파일이 아닙니다.');
        return;
      }
      const plans = data.plans.map(cleanPlan).filter(Boolean);
      const skipped = data.plans.length - plans.length;
      if (plans.length === 0) {
        showToast('가져올 수 있는 플랜이 없습니다.');
        return;
      }
      const planIds = plans.map(p => String(p.id)); // 객체의 키는 항상 문자열
      const schedules = cleanByPlan(data.schedules, planIds, cleanSchedule);
      const checklists = cleanByPlan(data.checklists, planIds, cleanChecklistItem);

      const skipNote = skipped ? `\n(형식이 맞지 않는 플랜 ${skipped}개는 제외돼요.)` : '';
      if (!confirm(`플랜 ${plans.length}개를 가져옵니다. 기존 데이터가 덮어씌워집니다. 계속할까요?${skipNote}`)) return;
      savePlans(plans);
      if (!writeJSON(SCHEDULES_KEY, schedules)) return;
      writeJSON(CHECKLISTS_KEY, checklists);
      localStorage.removeItem('active_plan_id');
      document.getElementById('schedule-section').style.display = 'none';
      document.getElementById('list-section').style.display = 'none';
      document.getElementById('schedule-stats').style.display = 'none';
      document.getElementById('checklist-section').style.display = 'none';
      renderPlanList();
      showToast('데이터를 성공적으로 가져왔습니다.');
    } catch {
      showToast('파일을 읽는 중 오류가 발생했습니다.');
    }
  };
  reader.readAsText(file);
  e.target.value = '';
});

document.getElementById('new-plan-btn')?.addEventListener('click', openPlanModal);
document.getElementById('plan-modal')?.addEventListener('click', closePlanModalOutside);
document.getElementById('plan-cancel-btn')?.addEventListener('click', closePlanModal);
document.getElementById('rename-modal')?.addEventListener('click', closeRenameModalOutside);
document.getElementById('rename-cancel-btn')?.addEventListener('click', closeRenameModal);
document.getElementById('edit-modal')?.addEventListener('click', closeEditModalOutside);
document.getElementById('edit-cancel-btn')?.addEventListener('click', closeEditModal);
document.getElementById('share-schedule-btn')?.addEventListener('click', shareSchedule);
document.getElementById('download-btn')?.addEventListener('click', downloadSchedule);
document.getElementById('print-btn')?.addEventListener('click', () => {
  const activePlanId = getActivePlanId();
  const plan = getPlans().find(p => String(p.id) === String(activePlanId));
  const header = document.getElementById('print-header');
  if (header && plan) {
    header.innerHTML = '';
    const titleSpan = document.createElement('span');
    titleSpan.className = 'ph-title';
    titleSpan.textContent = plan.name;
    const periodSpan = document.createElement('span');
    periodSpan.className = 'ph-period';
    periodSpan.textContent = `${plan.start} ~ ${plan.end}`;
    header.appendChild(titleSpan);
    header.appendChild(periodSpan);
  }
  window.print();
});

// ── 여행 준비물 체크리스트 ─────────────────────────────

function getAllChecklists() {
  return readJSON(CHECKLISTS_KEY, {});
}

function getChecklist() {
  const id = getActivePlanId();
  if (!id) return [];
  const all = getAllChecklists();
  if (!all[id]) {
    all[id] = DEFAULT_CHECKLIST.flatMap(group =>
      group.items.map(text => ({ id: Date.now() + Math.random(), text, checked: false, category: group.category }))
    );
    writeJSON(CHECKLISTS_KEY, all, true);
  }
  return all[id];
}

function saveChecklist(items) {
  const id = getActivePlanId();
  if (!id) return;
  const all = getAllChecklists();
  all[id] = items;
  writeJSON(CHECKLISTS_KEY, all);
}

function renderChecklist() {
  const items = getChecklist();
  const body = document.getElementById('checklist-body');
  if (!body) return;

  const checked = items.filter(i => i.checked).length;
  const total = items.length;
  document.getElementById('checklist-progress-text').textContent = `${checked} / ${total}`;
  document.getElementById('checklist-progress-fill').style.width = total ? `${(checked / total) * 100}%` : '0%';

  const categories = [...new Set(items.map(i => i.category))];
  body.innerHTML = '';

  categories.forEach(cat => {
    const group = document.createElement('div');
    group.className = 'checklist-group';

    const title = document.createElement('div');
    title.className = 'checklist-group-title';
    title.textContent = cat;
    group.appendChild(title);

    const list = document.createElement('div');
    list.className = 'checklist-items';

    items.filter(i => i.category === cat).forEach(item => {
      const row = document.createElement('div');
      row.className = 'checklist-item' + (item.checked ? ' checked' : '');

      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.className = 'checklist-checkbox';
      checkbox.checked = item.checked;
      checkbox.addEventListener('change', () => {
        const updated = getChecklist().map(i => i.id === item.id ? { ...i, checked: checkbox.checked } : i);
        saveChecklist(updated);
        renderChecklist();
        if (checkbox.checked && updated.length > 0 && updated.every(i => i.checked)) {
          showToast('🎉 모든 준비물 체크 완료!');
        }
      });

      const label = document.createElement('span');
      label.className = 'checklist-item-text';
      label.textContent = item.text;

      const delBtn = document.createElement('button');
      delBtn.className = 'checklist-item-del';
      delBtn.textContent = '✕';
      delBtn.setAttribute('aria-label', '항목 삭제');
      delBtn.addEventListener('click', () => {
        saveChecklist(getChecklist().filter(i => i.id !== item.id));
        renderChecklist();
      });

      row.appendChild(checkbox);
      row.appendChild(label);
      row.appendChild(delBtn);
      list.appendChild(row);
    });

    group.appendChild(list);
    body.appendChild(group);
  });
}

document.getElementById('checklist-add-btn')?.addEventListener('click', () => {
  const input = document.getElementById('checklist-input');
  const text = input.value.trim();
  if (!text) return;
  const items = getChecklist();
  items.push({ id: Date.now(), text, checked: false, category: '직접 추가' });
  saveChecklist(items);
  renderChecklist();
  input.value = '';
});

document.getElementById('checklist-input')?.addEventListener('keydown', e => {
  if (e.key === 'Enter') document.getElementById('checklist-add-btn').click();
});

document.getElementById('checklist-reset-btn')?.addEventListener('click', () => {
  if (!confirm('기본 항목으로 초기화할까요? 현재 목록이 모두 삭제됩니다.')) return;
  const id = getActivePlanId();
  if (!id) return;
  const all = getAllChecklists();
  all[id] = DEFAULT_CHECKLIST.flatMap(group =>
    group.items.map(text => ({ id: Date.now() + Math.random(), text, checked: false, category: group.category }))
  );
  writeJSON(CHECKLISTS_KEY, all, true);
  renderChecklist();
});

// ── 초기화 ─────────────────────────────────────────

renderPlanList();

// 마지막으로 선택했던 플랜 복원
const savedPlanId = getActivePlanId();
if (savedPlanId && getPlans().some(p => String(p.id) === String(savedPlanId))) {
  selectPlan(savedPlanId);
}
