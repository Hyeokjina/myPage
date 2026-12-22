// 숙소 기본 데이터 — 저장소에 커밋되는 원본 (관리자가 수정한 내용은 localStorage에 따로 저장됨)
// 칸 설명은 docs/admin/plan.md 의 "lodgings (숙소)" 표 참고
// 별 개수(★)와 할인율(% OFF)은 rating, priceOriginal/priceSale로 화면에서 계산하므로 저장하지 않음
// 3-1단계(2026-12-22)에 lodging.html의 카드 20개에서 스크립트로 꺼내 만듦

window.SITE_DATA = window.SITE_DATA || {};

window.SITE_DATA.lodgings = [
    // 인천
    {
        id: 'lodging-01', regionId: 'incheon', name: '송도 뷰 호텔',
        image: './images/lo1.png', emoji: '🏨', bannerColor: 'linear-gradient(135deg,#1E3A5F,#0EA5C9)',
        tag: '오늘특가', rating: 4.2,
        desc: '송도 센트럴파크 인근 위치. 탁 트인 공원 뷰와 현대적인 시설을 갖춘 비즈니스 호텔입니다.',
        amenities: ['🅿️ 주차', '🍳 조식', '🏊 수영장'],
        priceOriginal: 150000, priceSale: 99000,
    },
    {
        id: 'lodging-02', regionId: 'incheon', name: '월미도 씨사이드 펜션',
        image: './images/lo2.png', emoji: '🌊', bannerColor: 'linear-gradient(135deg,#0369a1,#38bdf8)',
        tag: '한정특가', rating: 4.0,
        desc: '월미도 해안가에 위치한 오션뷰 펜션. 싱그러운 바다 향기와 함께하는 힐링 숙소입니다.',
        amenities: ['🅿️ 주차', '🌊 오션뷰', '🔥 바비큐'],
        priceOriginal: 200000, priceSale: 139000,
    },
    {
        id: 'lodging-03', regionId: 'incheon', name: '차이나타운 게스트하우스',
        image: './images/lo3.png', emoji: '🏠', bannerColor: 'linear-gradient(135deg,#be185d,#f472b6)',
        tag: null, rating: 3.8,
        desc: '차이나타운 중심부에 위치한 감성 게스트하우스. 인천의 역사와 문화를 가까이서 즐길 수 있습니다.',
        amenities: ['☕ 조식포함', '📶 무료Wifi'],
        priceOriginal: 80000, priceSale: 55000,
    },
    {
        id: 'lodging-04', regionId: 'incheon', name: '영종도 씨사이드 리조트',
        image: './images/wolmido.png', emoji: '🌅', bannerColor: 'linear-gradient(135deg,#0369a1,#7dd3fc)',
        tag: '한정특가', rating: 4.6,
        desc: '인천공항 인근 영종도 해변에 위치한 리조트. 탁 트인 서해 낙조와 함께하는 특별한 휴식을 선사합니다.',
        amenities: ['🌅 낙조뷰', '🏊 수영장', '🚗 공항 셔틀'],
        priceOriginal: 340000, priceSale: 229000,
    },
    // 서울
    {
        id: 'lodging-05', regionId: 'seoul', name: '광화문 시티 호텔',
        image: './images/seoul.png', emoji: '🏙️', bannerColor: 'linear-gradient(135deg,#6d28d9,#a78bfa)',
        tag: '얼리버드', rating: 4.7,
        desc: '경복궁·광화문 도보 5분 거리. 서울 도심의 핵심 위치에서 역사와 현대가 공존하는 여행을 즐기세요.',
        amenities: ['🍳 조식', '💆 스파', '🏋️ 피트니스'],
        priceOriginal: 280000, priceSale: 189000,
    },
    {
        id: 'lodging-06', regionId: 'seoul', name: '홍대 감성 호스텔',
        image: './images/seoul.png', emoji: '🎵', bannerColor: 'linear-gradient(135deg,#92400e,#f59e0b)',
        tag: '오늘특가', rating: 4.3,
        desc: '홍대 클럽거리 도보 3분. 젊고 감각적인 인테리어와 합리적인 가격이 매력인 트렌디 숙소입니다.',
        amenities: ['📶 무료Wifi', '☕ 카페', '🎮 라운지'],
        priceOriginal: 75000, priceSale: 49000,
    },
    {
        id: 'lodging-07', regionId: 'seoul', name: '강남 비즈니스 호텔',
        image: './images/seoul.png', emoji: '🏢', bannerColor: 'linear-gradient(135deg,#4f46e5,#818cf8)',
        tag: null, rating: 4.1,
        desc: '강남역 도보 2분 거리의 깔끔한 비즈니스 호텔. 교통이 편리하고 합리적인 가격이 강점입니다.',
        amenities: ['📶 무료Wifi', '🅿️ 주차', '🍳 조식'],
        priceOriginal: 230000, priceSale: 159000,
    },
    // 부산
    {
        id: 'lodging-08', regionId: 'busan', name: '해운대 오션 리조트',
        image: './images/busan.png', emoji: '🏖️', bannerColor: 'linear-gradient(135deg,#0369a1,#38bdf8)',
        tag: '한정특가', rating: 4.8,
        desc: '해운대 해수욕장 앞 프리미엄 리조트. 객실에서 바로 바다가 보이는 오션뷰와 최고급 시설을 자랑합니다.',
        amenities: ['🌊 오션뷰', '🏊 수영장', '🍳 조식'],
        priceOriginal: 450000, priceSale: 299000,
    },
    {
        id: 'lodging-09', regionId: 'busan', name: '광안리 브릿지 호텔',
        image: './images/busan.png', emoji: '🌉', bannerColor: 'linear-gradient(135deg,#1E3A5F,#0EA5C9)',
        tag: null, rating: 4.4,
        desc: '광안대교 야경이 한눈에 보이는 호텔. 낭만적인 야경과 함께 부산의 밤을 즐기기에 최고입니다.',
        amenities: ['🌉 브릿지뷰', '🅿️ 주차', '📶 무료Wifi'],
        priceOriginal: 180000, priceSale: 125000,
    },
    {
        id: 'lodging-10', regionId: 'busan', name: '부산역 감성 게스트하우스',
        image: './images/busan.png', emoji: '🏠', bannerColor: 'linear-gradient(135deg,#be185d,#f472b6)',
        tag: '오늘특가', rating: 4.1,
        desc: '부산역 도보 5분 거리의 아늑한 게스트하우스. 깔끔한 공용 공간과 친절한 호스트로 여행자들에게 인기입니다.',
        amenities: ['📶 무료Wifi', '☕ 조식포함', '🧳 수화물보관'],
        priceOriginal: 100000, priceSale: 69000,
    },
    {
        id: 'lodging-11', regionId: 'busan', name: '남포동 부티크 호텔',
        image: './images/busan.png', emoji: '🌃', bannerColor: 'linear-gradient(135deg,#1e40af,#60a5fa)',
        tag: null, rating: 4.3,
        desc: 'BIFF 광장·국제시장 바로 옆 부티크 호텔. 부산 명소를 도보로 즐기기에 최적의 위치입니다.',
        amenities: ['🅿️ 주차', '📶 무료Wifi', '🍳 조식'],
        priceOriginal: 260000, priceSale: 179000,
    },
    // 제주
    {
        id: 'lodging-12', regionId: 'jeju', name: '제주 한라 풀빌라',
        image: './images/jeju.png', emoji: '🌿', bannerColor: 'linear-gradient(135deg,#065f46,#34d399)',
        tag: '얼리버드', rating: 4.9,
        desc: '한라산 뷰를 품은 독채 풀빌라. 프라이빗 수영장과 감귤밭이 어우러진 제주만의 특별한 숙소입니다.',
        amenities: ['🏊 프라이빗풀', '🍊 감귤밭', '🚗 렌터카 연계'],
        priceOriginal: 550000, priceSale: 369000,
    },
    {
        id: 'lodging-13', regionId: 'jeju', name: '제주 성산 오션 호텔',
        image: './images/jeju.png', emoji: '🌊', bannerColor: 'linear-gradient(135deg,#0369a1,#38bdf8)',
        tag: '한정특가', rating: 4.7,
        desc: '성산일출봉이 보이는 오션뷰 호텔. 일출을 객실에서 감상하며 제주의 아침을 특별하게 시작하세요.',
        amenities: ['🌅 일출뷰', '🌊 오션뷰', '🍳 조식'],
        priceOriginal: 360000, priceSale: 245000,
    },
    {
        id: 'lodging-14', regionId: 'jeju', name: '제주 감귤 펜션',
        image: './images/jeju.png', emoji: '🍊', bannerColor: 'linear-gradient(135deg,#d97706,#fbbf24)',
        tag: '오늘특가', rating: 4.2,
        desc: '감귤밭 한가운데 자리한 아담한 펜션. 직접 감귤을 따먹는 체험과 함께 제주 시골의 정취를 만끽하세요.',
        amenities: ['🍊 감귤체험', '🔥 바비큐', '🅿️ 주차'],
        priceOriginal: 130000, priceSale: 85000,
    },
    // 강원
    {
        id: 'lodging-15', regionId: 'gangwon', name: '설악 포레스트 리조트',
        image: './images/gangwon.png', emoji: '🏔️', bannerColor: 'linear-gradient(135deg,#92400e,#f59e0b)',
        tag: '오늘특가', rating: 4.5,
        desc: '설악산 자락에 자리한 자연 친화 리조트. 울창한 숲속에서 즐기는 힐링 여행과 스키장 접근성이 뛰어납니다.',
        amenities: ['🎿 스키장 연계', '♨️ 온천', '🍳 조식'],
        priceOriginal: 220000, priceSale: 149000,
    },
    {
        id: 'lodging-16', regionId: 'gangwon', name: '강릉 바다 펜션',
        image: './images/gangwon.png', emoji: '🌊', bannerColor: 'linear-gradient(135deg,#0369a1,#38bdf8)',
        tag: '얼리버드', rating: 4.6,
        desc: '경포해변 바로 앞 오션뷰 펜션. 파도 소리를 들으며 잠드는 낭만과 맛있는 강릉 커피까지 즐기세요.',
        amenities: ['🌊 오션뷰', '☕ 커피거리', '🔥 바비큐'],
        priceOriginal: 290000, priceSale: 195000,
    },
    {
        id: 'lodging-17', regionId: 'gangwon', name: '춘천 호수 게스트하우스',
        image: './images/gangwon.png', emoji: '🏞️', bannerColor: 'linear-gradient(135deg,#065f46,#34d399)',
        tag: null, rating: 4.0,
        desc: '의암호 호수뷰를 즐길 수 있는 아담한 숙소. 닭갈비 명소와 가깝고 자전거 대여도 가능합니다.',
        amenities: ['🚲 자전거대여', '🌊 호수뷰', '📶 무료Wifi'],
        priceOriginal: 150000, priceSale: 99000,
    },
    // 경주
    {
        id: 'lodging-18', regionId: 'gyeongju', name: '경주 보문 한옥 호텔',
        image: './images/gyeongju.png', emoji: '🛕', bannerColor: 'linear-gradient(135deg,#92400e,#f59e0b)',
        tag: '한정특가', rating: 4.6,
        desc: '보문호 인근 전통 한옥 호텔. 기와지붕 아래서 즐기는 신라 천년의 정취와 현대적 편의시설이 조화롭습니다.',
        amenities: ['🏛️ 한옥체험', '🌸 보문호뷰', '🍵 전통차'],
        priceOriginal: 320000, priceSale: 219000,
    },
    {
        id: 'lodging-19', regionId: 'gyeongju', name: '황리단길 감성 게스트하우스',
        image: './images/gyeongju.png', emoji: '🏮', bannerColor: 'linear-gradient(135deg,#be185d,#f472b6)',
        tag: '오늘특가', rating: 4.3,
        desc: '경주 핫플 황리단길 바로 옆 감성 숙소. 한옥 인테리어와 트렌디한 카페·맛집이 공존하는 특별한 거리입니다.',
        amenities: ['☕ 카페거리', '📶 무료Wifi', '🏛️ 문화유산'],
        priceOriginal: 140000, priceSale: 95000,
    },
    {
        id: 'lodging-20', regionId: 'gyeongju', name: '불국사 뷰 호텔',
        image: './images/gyeongju.png', emoji: '🛕', bannerColor: 'linear-gradient(135deg,#92400e,#d97706)',
        tag: null, rating: 4.4,
        desc: '불국사·석굴암 도보권의 아늑한 호텔. 유네스코 세계유산을 가장 가까이서 즐길 수 있는 최적의 위치입니다.',
        amenities: ['🏛️ 불국사 인근', '🍳 조식', '🅿️ 주차'],
        priceOriginal: 230000, priceSale: 159000,
    },
];
