const STORAGE_KEY = 'travel_reviews';
const LIKED_KEY = 'review_liked_ids';
const PAGE_SIZE = 5;
let currentPage = 1;
let filterRegion = '전체';
let filterRating = 0;

function getLikedIds() {
  return readJSON(LIKED_KEY, []);
}
function saveLikedIds(ids) {
  writeJSON(LIKED_KEY, ids, true); // 좋아요 저장 실패는 saveReviews의 토스트와 중복되지 않게 조용히 처리
}

function toggleLike(id) {
  let liked = getLikedIds();
  const isLiked = liked.includes(id);
  const reviews = getReviews().map(r => {
    if (r.id !== id) return r;
    return { ...r, likes: Math.max(0, (r.likes || 0) + (isLiked ? -1 : 1)) };
  });
  liked = isLiked ? liked.filter(x => x !== id) : [...liked, id];
  saveReviews(reviews);
  saveLikedIds(liked);
  renderList();
}

function getReviews() {
  return readJSON(STORAGE_KEY, []);
}

function saveReviews(reviews) {
  writeJSON(STORAGE_KEY, reviews);
}

// 별점 UI
const starSpans = document.querySelectorAll('#star-input span');
const ratingInput = document.getElementById('rating');

starSpans.forEach(span => {
  span.addEventListener('mouseover', () => highlightStars(+span.dataset.val));
  span.addEventListener('mouseout', () => highlightStars(+ratingInput.value));
  span.addEventListener('click', () => {
    ratingInput.value = span.dataset.val;
    highlightStars(+span.dataset.val);
  });
});

function highlightStars(val) {
  starSpans.forEach(s => {
    s.classList.toggle('on', +s.dataset.val <= val);
  });
}

// 글자수 카운터 (common.js 공통 함수 사용) — maxlength로 막혀있어 도달 즉시 경고 표시
bindCharCounter(document.getElementById('title'), document.getElementById('title-counter'), 50, { warnAtMax: true });
bindCharCounter(document.getElementById('content'), document.getElementById('content-counter'), 500, { warnAtMax: true });

// 이미지 첨부
// 원본은 10MB까지 받고, 저장할 때는 canvas로 줄여서 보통 100KB 안팎으로 만듦
// (localStorage는 보통 5MB뿐이라 원본을 그대로 저장하면 사진 후기 몇 개면 가득 참)
const MAX_IMG_BYTES = 10 * 1024 * 1024; // 원본 최대 10MB
const ALLOWED_IMG_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_IMG_SIDE = 800;   // 긴 변 최대 800px — 후기 카드에서 보기엔 충분한 크기
const IMG_QUALITY = 0.8;    // JPEG 화질(0~1) — 0.8이면 눈으로 차이가 거의 없음
let pendingImageBase64 = null;

const imgInput = document.getElementById('img-input');
const imgPreviewWrap = document.getElementById('img-preview-wrap');
const imgPreview = document.getElementById('img-preview');
const imgError = document.getElementById('img-error');
const imgUploadLabel = document.getElementById('img-upload-label');
const imgUploadText = document.getElementById('img-upload-text');

function clearImage() {
  pendingImageBase64 = null;
  imgInput.value = '';
  imgPreviewWrap.style.display = 'none';
  imgPreview.src = '';
  imgUploadText.textContent = '📷 사진 선택하기';
  imgError.style.display = 'none';
}

function showImageError(msg) {
  imgError.textContent = msg;
  imgError.style.display = 'block';
  imgInput.value = '';
}

// 사진을 긴 변 MAX_IMG_SIDE 이하로 줄이고 JPEG data URL로 바꿈
function resizeImage(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file); // 파일을 임시 주소로 만들어 <img>에 읽힘
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      const scale = Math.min(1, MAX_IMG_SIDE / Math.max(img.width, img.height)); // 작은 사진은 키우지 않음
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#fff'; // JPEG엔 투명이 없어서 PNG의 투명한 부분이 검게 나오지 않도록 흰 바탕을 먼저 칠함
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      resolve(canvas.toDataURL('image/jpeg', IMG_QUALITY));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('이미지를 읽을 수 없음'));
    };
    img.src = url;
  });
}

imgInput.addEventListener('change', async () => {
  const file = imgInput.files[0];
  if (!file) return;

  // accept 속성은 파일 선택 창의 기본 필터일 뿐이라 "모든 파일"로 바꾸면 우회됨 → 여기서 한 번 더 확인
  if (!ALLOWED_IMG_TYPES.includes(file.type)) {
    showImageError('JPG, PNG, WEBP 사진만 첨부할 수 있습니다.');
    return;
  }
  if (file.size > MAX_IMG_BYTES) {
    showImageError('파일 크기가 10MB를 초과합니다.');
    return;
  }
  imgError.style.display = 'none';

  try {
    pendingImageBase64 = await resizeImage(file);
  } catch {
    // 확장자만 .jpg로 바꾼 가짜 이미지처럼 실제로 그릴 수 없는 파일
    showImageError('사진 파일을 읽을 수 없습니다. 다른 사진을 골라주세요.');
    return;
  }
  imgPreview.src = pendingImageBase64;
  imgPreviewWrap.style.display = 'block';
  imgUploadText.textContent = '📷 ' + file.name;
});

document.getElementById('img-remove-btn').addEventListener('click', clearImage);

// 폼 제출
document.getElementById('review-form').addEventListener('submit', e => {
  e.preventDefault();

  const rating = +ratingInput.value;
  const starWarn = document.getElementById('star-warn');
  if (rating === 0) {
    starWarn.style.display = 'block';
    return;
  }
  starWarn.style.display = 'none';

  const review = {
    id: Date.now(),
    nickname: document.getElementById('nickname').value.trim() || '익명',
    region: document.getElementById('region').value,
    rating,
    title: document.getElementById('title').value.trim(),
    content: document.getElementById('content').value.trim(),
    date: new Date().toLocaleDateString('ko-KR'),
    image: pendingImageBase64 || null
  };

  const reviews = getReviews();
  reviews.unshift(review);
  saveReviews(reviews);

  currentPage = 1;
  renderList();
  e.target.reset();
  ratingInput.value = 0;
  highlightStars(0);
  document.getElementById('star-warn').style.display = 'none';
  clearImage();
});

// 삭제
function deleteReview(id) {
  const reviews = getReviews().filter(r => r.id !== id);
  saveReviews(reviews);
  renderList();
}

// 수정 모달 별점 UI
const editStarSpans = document.querySelectorAll('#edit-star-input span');
const editRatingInput = document.getElementById('edit-rating');

editStarSpans.forEach(span => {
  span.addEventListener('mouseover', () => highlightEditStars(+span.dataset.val));
  span.addEventListener('mouseout', () => highlightEditStars(+editRatingInput.value));
  span.addEventListener('click', () => {
    editRatingInput.value = span.dataset.val;
    highlightEditStars(+span.dataset.val);
  });
});

function highlightEditStars(val) {
  editStarSpans.forEach(s => s.classList.toggle('on', +s.dataset.val <= val));
}

// 수정 모달 열기/닫기
function openEditReviewModal(review) {
  document.getElementById('edit-review-id').value = review.id;
  document.getElementById('edit-nickname').value = review.nickname || '';
  document.getElementById('edit-region').value = review.region;
  editRatingInput.value = review.rating;
  highlightEditStars(review.rating);
  document.getElementById('edit-title').value = review.title;
  document.getElementById('edit-content').value = review.content;
  document.getElementById('edit-star-warn').style.display = 'none';
  const modal = document.getElementById('edit-review-modal');
  modal.classList.add('open');
  trapFocus(modal);
}

function closeEditReviewModal() {
  const modal = document.getElementById('edit-review-modal');
  modal.classList.remove('open');
  releaseFocus(modal);
}

// 수정 저장
document.getElementById('edit-review-form').addEventListener('submit', e => {
  e.preventDefault();
  const rating = +editRatingInput.value;
  if (rating === 0) {
    document.getElementById('edit-star-warn').style.display = 'block';
    return;
  }
  document.getElementById('edit-star-warn').style.display = 'none';

  const id = Number(document.getElementById('edit-review-id').value);
  const reviews = getReviews().map(r =>
    r.id === id ? {
      ...r,
      nickname: document.getElementById('edit-nickname').value.trim() || '익명',
      region:   document.getElementById('edit-region').value,
      rating,
      title:    document.getElementById('edit-title').value.trim(),
      content:  document.getElementById('edit-content').value.trim(),
    } : r
  );
  saveReviews(reviews);
  closeEditReviewModal();
  renderList();
});

// 별점 분포 요약
function renderRatingSummary() {
  const all = getReviews();
  const el = {
    avg: document.getElementById('rating-avg-num'),
    stars: document.getElementById('rating-avg-stars'),
    label: document.getElementById('rating-avg-label'),
  };
  if (!el.avg) return;

  if (all.length === 0) {
    el.avg.textContent = '-';
    el.stars.textContent = '☆☆☆☆☆';
    el.label.textContent = '아직 후기가 없습니다';
    [1,2,3,4,5].forEach(n => {
      document.getElementById(`bar-${n}`).style.width = '0%';
      document.getElementById(`cnt-${n}`).textContent = '0';
    });
    return;
  }

  const total = all.length;
  const avg = all.reduce((s, r) => s + r.rating, 0) / total;
  el.avg.textContent = avg.toFixed(1);
  el.label.textContent = `총 ${total}개 후기`;

  const filled = Math.round(avg);
  el.stars.textContent = '★'.repeat(filled) + '☆'.repeat(5 - filled);

  const counts = {1:0, 2:0, 3:0, 4:0, 5:0};
  all.forEach(r => counts[r.rating]++);
  const max = Math.max(...Object.values(counts), 1);
  [1,2,3,4,5].forEach(n => {
    document.getElementById(`bar-${n}`).style.width = `${(counts[n] / max) * 100}%`;
    document.getElementById(`cnt-${n}`).textContent = counts[n];
  });
}

// 렌더링
function renderList() {
  const sortVal = document.getElementById('sort-order').value;
  const query = document.getElementById('review-search').value.trim().toLowerCase();
  const all = getReviews();

  let filtered = filterRegion === '전체' ? all : all.filter(r => r.region === filterRegion);
  if (filterRating > 0) filtered = filtered.filter(r => r.rating === filterRating);

  if (query) {
    filtered = filtered.filter(r =>
      r.title.toLowerCase().includes(query) ||
      r.content.toLowerCase().includes(query) ||
      (r.nickname || '').toLowerCase().includes(query)
    );
  }

  if (sortVal === 'rating') {
    filtered = [...filtered].sort((a, b) => b.rating - a.rating);
  }

  document.getElementById('review-search-clear').style.display = query ? 'block' : 'none';

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  if (currentPage > totalPages) currentPage = totalPages;
  const start = (currentPage - 1) * PAGE_SIZE;
  const paginated = filtered.slice(start, start + PAGE_SIZE);

  const list = document.getElementById('review-list');
  const emptyMsg = document.getElementById('empty-msg');
  const countEl = document.getElementById('review-count');

  list.innerHTML = '';
  countEl.textContent = filtered.length;

  if (filtered.length === 0) {
    emptyMsg.style.display = 'block';
    renderReviewPagination(0);
    return;
  }
  emptyMsg.style.display = 'none';

  paginated.forEach(review => {
    const li = document.createElement('li');
    li.className = 'review-card reveal';

    const stars = '★'.repeat(review.rating) + '☆'.repeat(5 - review.rating);

    const top = document.createElement('div');
    top.className = 'card-top';

    const badge = document.createElement('span');
    badge.className = `region-badge region-${review.region}`;
    badge.textContent = review.region;

    const starEl = document.createElement('span');
    starEl.className = 'card-stars';
    starEl.textContent = stars;

    const nicknameEl = document.createElement('span');
    nicknameEl.className = 'card-nickname';
    nicknameEl.textContent = review.nickname || '익명';

    const dateEl = document.createElement('span');
    dateEl.className = 'card-date';
    dateEl.textContent = review.date;

    top.appendChild(badge);
    top.appendChild(starEl);
    top.appendChild(nicknameEl);
    top.appendChild(dateEl);

    if (review.image) {
      const cardImg = document.createElement('img');
      cardImg.src = review.image;
      cardImg.className = 'card-img';
      cardImg.alt = review.title;
      cardImg.loading = 'lazy';
      li.appendChild(top);
      li.appendChild(cardImg);
    } else {
      li.appendChild(top);
    }

    const titleEl = document.createElement('p');
    titleEl.className = 'card-title';
    titleEl.textContent = review.title;

    const contentEl = document.createElement('p');
    contentEl.className = 'card-content';
    contentEl.textContent = review.content;

    const bottomRow = document.createElement('div');
    bottomRow.className = 'card-bottom-row';

    const likeBtn = document.createElement('button');
    const isLiked = getLikedIds().includes(review.id);
    likeBtn.className = 'like-btn' + (isLiked ? ' liked' : '');
    likeBtn.setAttribute('aria-label', '좋아요');
    // innerHTML 대신 textContent — 저장된 값은 가져오기 파일에서 올 수도 있어 HTML로 해석하지 않음
    const likeIcon = document.createElement('span');
    likeIcon.className = 'like-icon';
    likeIcon.textContent = isLiked ? '♥' : '♡';
    const likeCount = document.createElement('span');
    likeCount.className = 'like-count';
    likeCount.textContent = review.likes || 0;
    likeBtn.append(likeIcon, likeCount);
    likeBtn.addEventListener('click', () => toggleLike(review.id));

    const editBtn = document.createElement('button');
    editBtn.className = 'edit-btn';
    editBtn.textContent = '✏️';
    editBtn.setAttribute('aria-label', '후기 수정');
    editBtn.addEventListener('click', () => openEditReviewModal(review));

    const delBtn = document.createElement('button');
    delBtn.className = 'delete-btn';
    delBtn.textContent = '✕';
    delBtn.setAttribute('aria-label', '후기 삭제');
    delBtn.addEventListener('click', () => {
      if (!confirm('후기를 삭제할까요?')) return;
      deleteReview(review.id);
    });

    bottomRow.appendChild(likeBtn);
    bottomRow.appendChild(editBtn);
    bottomRow.appendChild(delBtn);

    li.appendChild(titleEl);
    li.appendChild(contentEl);
    li.appendChild(bottomRow);

    list.appendChild(li);
  });

  renderReviewPagination(totalPages);
  renderRatingSummary();
}

// 페이지 버튼 그리기는 common.js의 공통 renderPagination 사용
function renderReviewPagination(totalPages) {
  renderPagination(document.getElementById('pagination'), {
    current: currentPage,
    total: totalPages,
    onChange: page => { currentPage = page; renderList(); },
    scrollTo: document.getElementById('review-list'),
  });
}

// 데이터 내보내기 / 가져오기
function exportReviewsData() {
  const data = { reviews: getReviews(), likedIds: getLikedIds() };
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `reviews-backup-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

document.getElementById('export-reviews-btn')?.addEventListener('click', exportReviewsData);

// 가져오기 파일 검사 — 바깥에서 온 데이터라 후기 하나하나를 확인하고 정리한 뒤에만 저장
// 형식이 틀린 후기는 버리고(null), 쓸 수 있는 후기는 필요한 칸만 올바른 형태로 다시 만듦
const REVIEW_REGIONS = ['인천', '서울', '부산', '제주', '강원', '경주', '기타'];

function cleanReview(r) {
  if (!r || typeof r !== 'object') return null;
  if (!Number.isFinite(r.id)) return null;                       // 수정·삭제·좋아요가 숫자 id로 찾음
  if (typeof r.title !== 'string' || !r.title.trim()) return null;
  if (typeof r.content !== 'string' || !r.content.trim()) return null;
  const rating = Number(r.rating);
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) return null; // ★ 개수 계산에 쓰여 1~5만 허용

  return {
    id: r.id,
    nickname: typeof r.nickname === 'string' && r.nickname.trim() ? r.nickname.slice(0, 15) : '익명',
    region: REVIEW_REGIONS.includes(r.region) ? r.region : '기타',
    rating,
    title: r.title.slice(0, 50),       // 작성 폼의 maxlength와 같은 길이로 자름
    content: r.content.slice(0, 500),
    date: typeof r.date === 'string' ? r.date : '',
    // 사진은 이 사이트에서 만든 data:image 형식만 허용 (외부 주소로 몰래 요청을 보내는 것 방지)
    image: typeof r.image === 'string' && r.image.startsWith('data:image/') ? r.image : null,
    likes: Number.isInteger(r.likes) && r.likes > 0 ? r.likes : 0,
  };
}

document.getElementById('import-reviews-input')?.addEventListener('change', e => {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = ev => {
    try {
      const parsed = JSON.parse(ev.target.result);
      // 구버전 백업(배열만) / 신버전 백업({reviews, likedIds}) 모두 지원
      const reviews = Array.isArray(parsed) ? parsed : parsed.reviews;
      const likedIds = Array.isArray(parsed) ? null : parsed.likedIds;
      if (!Array.isArray(reviews)) {
        showToast('올바른 후기 백업 파일이 아닙니다.');
        return;
      }
      const cleaned = reviews.map(cleanReview).filter(Boolean);
      const skipped = reviews.length - cleaned.length;
      if (cleaned.length === 0) {
        showToast('가져올 수 있는 후기가 없습니다.');
        return;
      }
      const skipNote = skipped ? `\n(형식이 맞지 않는 ${skipped}건은 제외돼요.)` : '';
      if (!confirm(`후기 ${cleaned.length}건을 가져옵니다. 기존 데이터가 덮어씌워집니다. 계속할까요?${skipNote}`)) return;
      saveReviews(cleaned);
      if (Array.isArray(likedIds)) saveLikedIds(likedIds.filter(Number.isFinite));
      currentPage = 1;
      renderList();
      showToast('데이터를 성공적으로 가져왔습니다.');
    } catch {
      showToast('파일을 읽는 중 오류가 발생했습니다.');
    }
  };
  reader.readAsText(file);
  e.target.value = '';
});

// 지역 pill 필터
initFilterGroup('#region-pills', '.review-pill', ds => {
  filterRegion = ds.region;
  currentPage = 1;
  renderList();
});

// 별점 pill 필터
initFilterGroup('#rating-pills', '.review-pill', ds => {
  filterRating = Number(ds.rating);
  currentPage = 1;
  renderList();
});

document.getElementById('sort-order').addEventListener('change', () => { currentPage = 1; renderList(); });
document.getElementById('review-search').addEventListener('input', () => { currentPage = 1; renderList(); });
document.getElementById('review-search-clear').addEventListener('click', () => {
  document.getElementById('review-search').value = '';
  currentPage = 1;
  renderList();
  document.getElementById('review-search').focus();
});

document.getElementById('edit-review-cancel').addEventListener('click', closeEditReviewModal);
document.getElementById('edit-review-modal').addEventListener('click', e => {
  if (e.target === document.getElementById('edit-review-modal')) closeEditReviewModal();
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && document.getElementById('edit-review-modal').classList.contains('open')) {
    closeEditReviewModal();
  }
});

renderList();
