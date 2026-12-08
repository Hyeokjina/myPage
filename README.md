# 인천 여행지 소개

인천을 중심으로 국내 주요 여행지를 소개하는 **순수 HTML/CSS/JS 정적 웹사이트**입니다.  
백엔드 없이 `localStorage`만으로 즐겨찾기, 여행 플래너, 후기 등 다양한 기능을 구현했습니다.

> 이 프로젝트는 실무용 완성도보다 **HTML/CSS/JS 기본기를 익히고 유지보수를 연습하기 위한 개인 학습용 프로젝트**입니다.

---

## 페이지 구성 

| 파일 | 설명 |
|------|------|
| `index.html` | 메인 홈 — 검색, 대표 여행지, 인기 지역, 여행 팁, 숙소 세일, 최근 본 여행지 |
| `about.html` | 인천 소개 — 차이나타운, 송도, 월미도 등 명소 상세 정보 |
| `guide.html` | 여행 팁 — 교통·계절·짐 싸기·예산·매너·포토스팟 등 실전 가이드 |
| `regions.html` | 인기 지역 목록 — 테마 필터(역사·자연·해변·도시) |
| `seoul.html` | 서울 — 경복궁, N서울타워, 명동, 홍대 등 |
| `busan.html` | 부산 — 해운대, 감천문화마을, 자갈치시장 등 |
| `jeju.html` | 제주 — 한라산, 성산일출봉, 협재해수욕장 등 |
| `gangwon.html` | 강원 — 설악산, 정동진, 춘천 의암호 등 |
| `gyeongju.html` | 경주 — 불국사, 첨성대, 동궁과 월지 등 |
| `lodging.html` | 숙소 세일 — 지역·가격 필터, 정렬, 즐겨찾기 |
| `food.html` | 맛집 — 지역·카테고리별 맛집 검색, 카카오맵 연동 |
| `festival.html` | 축제·이벤트 — 계절·지역별 축제 검색, 카카오맵 연동 |
| `reviews.html` | 여행 후기 — 작성·수정·삭제, 별점, 좋아요, 사진 첨부, 검색, 데이터 백업 |
| `planner.html` | 여행 플래너 — 일정 관리, D-day, 진행률, 체크리스트 |
| `contact.html` | 문의하기 — 실시간 유효성 검사, 글자수 카운터 |
| `404.html` | 404 에러 페이지 |
| `offline.html` | 오프라인 안내 페이지 — 인터넷 연결 없이 캐시에도 없는 페이지 접근 시 서비스워커가 대신 표시 |

---

## 주요 기능 

### 공통
- **다크모드** — OS 설정 자동 연동 + 수동 토글, 새로고침 후에도 유지
- **반응형 레이아웃** — 모바일 하단 탭바, 햄버거 메뉴
- **스크롤 애니메이션** — 카드가 화면에 들어올 때 부드럽게 등장
- **스크롤 진행률 바** — 상단에 읽기 진행도 표시 
- **이미지 라이트박스** — 카드 이미지 클릭 시 전체화면 확대
- **페이지 공유** — Web Share API활용 (지원 브라우저에서만 표시)
- **맨 위로 버튼** — 일정 스크롤 이상 시 노출
- **즐겨찾기(찜)** — index/about/지역 상세(서울·부산·제주·강원·경주)/숙소/맛집/축제 페이지에서 하트 버튼으로 찜, 헤더 배지에 개수 표시, 모달에서 목록 관리
- **관광지 상세 모달** — about.html·지역 상세 페이지 공통, 설명·정보·카카오맵 링크 표시 + 사이드 목차 스크롤 스파이 연동
- **PWA (설치 가능한 웹앱)** — 홈 화면에 추가해 앱처럼 실행 가능, 서비스워커가 핵심 자산을 미리 캐싱하고 방문한 페이지는 점진적으로 캐싱해 오프라인에서도 열람 가능. 캐시에 없는 페이지 접근 시 오프라인 안내 페이지로 대체

### 홈 (index.html)
- **검색 + 자동완성** — 여행지/숙소 이름이나 맛집·축제·플래너·후기·여행 팁 입력 시 후보 목록 표시, 선택하면 해당 페이지로 이동
- **최근 본 여행지** — 방문한 페이지 자동 기록, 뒤로가기 후에도 정상 표시

### 여행 팁 (guide.html)
- **여행 예산 계산기** — 총 예산을 입력하면 숙박·식비·교통·기타 항목별 예상 금액을 실시간 계산
- 항목별 비중을 막대 그래프로 표시 (입력 전에도 평균 비율로 항상 노출)
- 초기화 버튼, 금액 변경 시 스크린 리더 알림(aria-live)

### 숙소 (lodging.html)
- 지역·가격대 필터 + 가격순 정렬
- 카드별 즐겨찾기(찜) + 헤더 배지 및 모달

### 맛집 (food.html)
- 지역·카테고리(한식/중식/해산물/분식/디저트/양식·기타) 필터 + 검색
- 카카오맵 바로가기

### 축제 (festival.html)
- 계절 탭(봄/여름/가을/겨울, 접속 시 현재 계절 자동 선택) + 지역 필터 + 검색
- 카카오맵 바로가기

### 후기 (reviews.html)
- 별점·지역·키워드 필터, 최신순/별점순 정렬
- 후기 작성·수정·삭제·좋아요, 사진 첨부(최대 1MB)
- JSON 파일로 데이터 내보내기/가져오기 (좋아요 기록 포함)

### 여행 플래너 (planner.html)
- 여행 플랜 생성·수정·삭제 (이름, 날짜 범위)
- D-day 배지 및 일정 완료율 진행 바
- 일정 카드 — 날짜·시간·장소·카테고리·메모, 드래그로 순서 변경
- 날짜별 타임라인 그룹핑
- 준비물 체크리스트 (기본 항목 제공, 직접 추가 가능)
- 일정 클립보드 복사 / 공유 / 저장(.txt) / 인쇄
- JSON 파일로 데이터 내보내기/가져오기 (체크리스트 포함)

---

## 데이터 저장 방식

백엔드 없이 브라우저 **`localStorage`** 에만 저장합니다.

| 키 | 저장 내용 |
|----|-----------|
| `incheon_favorites` | 즐겨찾기 목록 |
| `recently_viewed` | 최근 본 여행지 (최대 5개) |
| `travel_plans` | 여행 플랜 목록 |
| `active_plan_id` | 현재 선택된 플랜 ID |
| `travel_schedules` | 플랜별 일정 |
| `travel_checklists` | 플랜별 체크리스트 |
| `travel_reviews` | 여행 후기 목록 |
| `review_liked_ids` | 좋아요 누른 후기 ID |
| `dark` | 다크모드 설정값 |

---

## 기술 스택

- **HTML5 / CSS3 / Vanilla JavaScript (ES6+)**
- **Pretendard Variable** — 웹폰트 (CDN)
- **PWA** — Web App Manifest + Service Worker (오프라인 캐싱, 홈 화면 설치)
- 별도 프레임워크, 빌드 도구, 백엔드 없음

---

## 파일 구조

```
mypage/
├── index.html
├── about.html
├── guide.html
├── regions.html
├── seoul.html / busan.html / jeju.html / gangwon.html / gyeongju.html
├── lodging.html
├── food.html
├── festival.html
├── reviews.html
├── planner.html
├── contact.html
├── 404.html
├── offline.html         # 오프라인 안내 페이지 (서비스워커 전용)
├── manifest.json        # PWA 매니페스트 (앱 이름, 아이콘, 테마색 등)
├── sw.js                # 서비스워커 (오프라인 캐싱)
├── css/
│   ├── common.css       # 공통 스타일 (헤더, 푸터, 다크모드, 모달 등)
│   ├── index.css
│   ├── about.css
│   ├── guide.css
│   ├── region-detail.css
│   ├── regions.css
│   ├── lodging.css
│   ├── food.css
│   ├── festival.css
│   ├── reviews.css
│   ├── planner.css
│   └── contact.css
├── js/
│   ├── common.js        # 공통 동작 (다크모드, 네비, 즐겨찾기, 라이트박스, 최근 본 여행지, 필터 버튼, 글자수 카운터, localStorage 헬퍼, 서비스워커 등록 등)
│   ├── index.js
│   ├── about.js
│   ├── guide.js
│   ├── region-detail.js
│   ├── regions.js
│   ├── lodging.js
│   ├── food.js
│   ├── festival.js
│   ├── reviews.js
│   ├── planner.js
│   └── contact.js
├── images/              # 여행지 이미지
└── icon/                # 로고(bridge.png 512px, bridge-192.png 192px — PWA 아이콘 겸용), SNS, 검색 아이콘
```
