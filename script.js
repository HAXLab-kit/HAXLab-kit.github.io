// ===== Elements =====
const navToggle = document.getElementById('navToggle');
const navMenu = document.getElementById('navMenu');
const navbar = document.getElementById('navbar');
const navLinks = document.querySelectorAll('[data-section]');
const homeParts = document.querySelectorAll('.hero-section, .home-part');
const pageSections = document.querySelectorAll('.page-section');
const courses = document.getElementById('courses');
const courseVideoDialog = document.getElementById('course-video-dialog');
const courseVideoPlayer = courseVideoDialog?.querySelector('.course-video-player');
const courseVideoTitle = document.getElementById('course-video-title');
const courseVideoVersions = courseVideoDialog?.querySelector('.course-video-versions');
const youtubeVideoId = /^[a-zA-Z0-9_-]{11}$/;
let activeCourseVideos = null;

// Mobile menu toggle
navToggle.addEventListener('click', () => navMenu.classList.toggle('open'));

// Hash-based routing - enables browser back/forward
function showSection(id, pushState) {
    if (courseVideoDialog?.open) courseVideoDialog.close();
    const target = document.getElementById(id);
    const courseShowcase = target?.classList.contains('course-showcase') && courses?.contains(target) ? target : null;
    const pageId = courseShowcase ? 'courses' : id;

    if (id === 'home') {
        homeParts.forEach(s => s.style.display = '');
        pageSections.forEach(s => s.style.display = 'none');
    } else {
        homeParts.forEach(s => s.style.display = 'none');
        pageSections.forEach(s => s.style.display = 'none');
        const page = courseShowcase ? courses : target;
        if (page) page.style.display = '';
    }

    document.querySelectorAll('.nav-link').forEach(l => {
        const sec = l.dataset.section;
        l.classList.toggle('active', sec === pageId || (pageId === 'person-detail' && sec === 'people'));
    });

    navMenu.classList.remove('open');
    if (courseShowcase) {
        courseShowcase.focus({ preventScroll: true });
        courseShowcase.scrollIntoView();
    } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    // Update URL hash (pushState=false when handling popstate to avoid duplicate entries)
    if (pushState !== false) {
        const hash = id === 'home' ? '' : '#' + id;
        if (window.location.hash !== hash) {
            history.pushState({ section: id }, '', hash || './');
        }
    }

    // Re-trigger animations
    setTimeout(() => {
        document.querySelectorAll('.fade-in').forEach(el => el.classList.remove('visible'));
        initObserver();
    }, 100);
}

// Handle browser back/forward
window.addEventListener('popstate', (e) => {
    if (e.state?.person) {
        showPersonDetail(e.state.person);
        return;
    }
    const hash = window.location.hash.replace('#', '');
    if (hash.startsWith('person/')) {
        showPersonDetail(hash.replace('person/', ''));
        return;
    }
    const id = e.state?.section || hash || 'home';
    showSection(id, false);
});

// Nav link clicks
navLinks.forEach(link => {
    link.addEventListener('click', e => {
        e.preventDefault();
        showSection(link.dataset.section);
    });
});

courseVideoDialog?.addEventListener('close', () => {
    if (!courseVideoDialog.open) {
        courseVideoPlayer.replaceChildren();
        activeCourseVideos = null;
    }
});

courseVideoDialog?.addEventListener('click', event => {
    if (event.target !== courseVideoDialog) return;
    const box = courseVideoDialog.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right ||
        event.clientY < box.top || event.clientY > box.bottom) courseVideoDialog.close();
});

courses?.addEventListener('click', event => {
    const link = event.target.closest('.course-video-preview, .course-video-launch');
    if (!link || !courseVideoDialog?.showModal || window.location.protocol === 'file:' || event.defaultPrevented ||
        event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const id = new URL(link.href).searchParams.get('v');
    if (!youtubeVideoId.test(id)) return;

    event.preventDefault();
    const fullId = link.closest('.course-project')?.dataset.fullVideo;
    activeCourseVideos = { highlight: id, full: youtubeVideoId.test(fullId) ? fullId : null };
    courseVideoTitle.textContent = document.getElementById(link.getAttribute('aria-labelledby')).textContent;
    courseVideoVersions.hidden = !activeCourseVideos.full;
    courseVideoDialog.showModal();
    playCourseVersion('highlight');
});

courseVideoVersions?.addEventListener('click', event => {
    const button = event.target.closest('[data-video-version]');
    if (button && button.getAttribute('aria-pressed') !== 'true') playCourseVersion(button.dataset.videoVersion);
});

function playCourseVersion(version) {
    const id = activeCourseVideos?.[version];
    if (!id) return;
    courseVideoVersions.querySelectorAll('[data-video-version]').forEach(button => {
        button.setAttribute('aria-pressed', String(button.dataset.videoVersion === version));
    });
    const frame = document.createElement('iframe');
    frame.src = `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`;
    frame.title = courseVideoTitle.textContent;
    frame.allow = 'autoplay; encrypted-media; picture-in-picture';
    frame.allowFullscreen = true;
    frame.referrerPolicy = 'strict-origin-when-cross-origin';
    courseVideoPlayer.replaceChildren(frame);
}

// Load correct section on page load from URL hash
function initRoute() {
    const hash = window.location.hash.replace('#', '');
    if (hash.startsWith('person/')) {
        const personId = hash.replace('person/', '');
        if (personData[personId]) {
            showPersonDetail(personId);
            history.replaceState({ section: 'person-detail', person: personId }, '');
            return;
        }
    }
    if (hash && document.getElementById(hash)) {
        showSection(hash, false);
    }
    history.replaceState({ section: hash || 'home' }, '');
}

// Navbar scroll
window.addEventListener('scroll', () => {
    navbar.classList.toggle('scrolled', window.scrollY > 30);
});

// Publication tabs
document.querySelectorAll('.pub-tab').forEach(tab => {
    tab.addEventListener('click', () => {
        document.querySelectorAll('.pub-tab').forEach(t => t.classList.remove('active'));
        document.querySelectorAll('.pub-content').forEach(c => c.classList.remove('active'));
        tab.classList.add('active');
        const t = document.getElementById(tab.dataset.tab);
        if (t) t.classList.add('active');
    });
});

// Scroll animations
function initObserver() {
    const obs = new IntersectionObserver(entries => {
        entries.forEach(e => { if (e.isIntersecting) e.target.classList.add('visible'); });
    }, { threshold: 0.08 });
    document.querySelectorAll('.fade-in').forEach(el => obs.observe(el));
}

// Lightbox
function initLightbox() {
    const lb = document.getElementById('lightbox');
    const lbImg = document.getElementById('lbImg');
    const items = document.querySelectorAll('#gallery .gallery-item img');
    let idx = 0;

    items.forEach((img, i) => {
        img.addEventListener('click', () => {
            idx = i;
            const src = img.src;
            lbImg.src = src.includes('googleusercontent') ? src.replace(/=w\d+/, '=w1600') : src;
            lb.style.display = 'flex';
        });
    });

    document.getElementById('lbClose').addEventListener('click', () => lb.style.display = 'none');
    function getLbSrc(img) {
        const s = img.src;
        return s.includes('googleusercontent') ? s.replace(/=w\d+/, '=w1600') : s;
    }
    document.getElementById('lbPrev').addEventListener('click', () => {
        idx = (idx - 1 + items.length) % items.length;
        lbImg.src = getLbSrc(items[idx]);
    });
    document.getElementById('lbNext').addEventListener('click', () => {
        idx = (idx + 1) % items.length;
        lbImg.src = getLbSrc(items[idx]);
    });
    lb.addEventListener('click', (e) => { if (e.target === lb) lb.style.display = 'none'; });
    document.addEventListener('keydown', (e) => {
        if (lb.style.display === 'none') return;
        if (e.key === 'Escape') lb.style.display = 'none';
        if (e.key === 'ArrowLeft') document.getElementById('lbPrev').click();
        if (e.key === 'ArrowRight') document.getElementById('lbNext').click();
    });
}

function initGalleryCarousels() {
    document.querySelectorAll('.gallery-carousel').forEach(carousel => {
        const slides = Array.from(carousel.querySelectorAll('.gallery-carousel-slide'));
        const dotsContainer = carousel.querySelector('.gallery-carousel-dots');
        const count = carousel.querySelector('.gallery-carousel-count');
        let current = 0;
        let touchStartX = null;

        const dots = slides.map((_, index) => {
            const dot = document.createElement('button');
            dot.className = 'gallery-carousel-dot';
            dot.type = 'button';
            dot.setAttribute('aria-label', `Show photo ${index + 1} of ${slides.length}`);
            dot.addEventListener('click', event => {
                event.stopPropagation();
                showSlide(index);
            });
            dotsContainer.appendChild(dot);
            return dot;
        });

        function showSlide(index) {
            current = (index + slides.length) % slides.length;
            slides.forEach((slide, slideIndex) => {
                const active = slideIndex === current;
                slide.classList.toggle('is-active', active);
                slide.setAttribute('aria-hidden', active ? 'false' : 'true');
            });
            dots.forEach((dot, dotIndex) => {
                const active = dotIndex === current;
                dot.classList.toggle('is-active', active);
                dot.setAttribute('aria-current', active ? 'true' : 'false');
            });
            count.textContent = `${current + 1} / ${slides.length}`;
        }

        carousel.querySelector('.gallery-carousel-prev').addEventListener('click', event => {
            event.stopPropagation();
            showSlide(current - 1);
        });
        carousel.querySelector('.gallery-carousel-next').addEventListener('click', event => {
            event.stopPropagation();
            showSlide(current + 1);
        });
        carousel.addEventListener('touchstart', event => {
            touchStartX = event.changedTouches[0].clientX;
        }, { passive: true });
        carousel.addEventListener('touchend', event => {
            if (touchStartX === null) return;
            const distance = event.changedTouches[0].clientX - touchStartX;
            if (Math.abs(distance) > 40) showSlide(current + (distance < 0 ? 1 : -1));
            touchStartX = null;
        }, { passive: true });

        showSlide(0);
    });
}

// ===== Person Detail Profiles =====
const personData = {
    prof_kim: {
        name: 'Youngwon Kim', nameKr: '김영원',
        photo: 'images/people/prof_kim.jpg',
        role: 'Assistant Professor, Director',
        dept: 'Department of Computer Software Engineering',
        affil: 'Kumoh National Institute of Technology, South Korea',
        email: 'kim01@kumoh.ac.kr',
        phone: '054-478-7542 (domestic) / +82-54-478-7542 (Int\'l)',
        office: 'B112, Digital Building, Kumoh National Institute of Technology, 61 Daehak-ro, Gumi-si, Gyeongsangbuk-do, Republic of Korea',
        tags: ['XR','VR','AR','MR','HCI','Metaverse'],
        education: [
            'Ph.D., Computer Science and Engineering, Korea University, 2018 (Advisor: Gerard Jounghyun Kim, Digital eXPerience Laboratory)',
            'B.S., Computer and Communication Engineering, Korea University, 2012'
        ],
        workExperience: [
            '2024.1. ~ Present: Assistant Professor, Department of Computer Software Engineering, Kumoh National Institute of Technology (KIT)',
            '2019.10. ~ 2023.12.: Senior Researcher (Team Leader) at Korea Electronics Technology Institute (KETI)',
            '2018.9. ~ 2019.9.: Research Professor at Korea University',
            '2019.3. ~ 2019.8.: Lecturer at Ewha Womans University'
        ],
        academicActivities: {
            reviewer: [
                'IEEE Transactions on Visualization and Computer Graphics (IEEE TVCG)',
                'IEEE Transactions on Consumer Electronics (IEEE TCE)',
                'IEEE Virtual Reality (IEEE VR)',
                'IEEE International Symposium on Mixed and Augmented Reality (IEEE ISMAR)',
                'IEEE Asia-Pacific Workshop on Mixed and Augmented Reality (IEEE APMAR)',
                'Springer Nature, Virtual Reality',
                'Springer Nature, Journal on Multimodal User Interfaces',
                'Springer Nature, Scientific Reports',
                'Springer Nature, Universal Access in the Information Society',
                'ACM Conference on Human Factors in Computing Systems (ACM CHI)',
                'ACM Symposium on Virtual Reality Software and Technology (ACM VRST)',
                'Smart Media Journal',
                'Journal of the Korea Computer Graphics Society',
                'Journal of Digital Contents Society (Lifetime member)'
            ],
            programCommittee: [
                'Asia-Pacific Workshop on Mixed and Augmented Reality (IEEE APMAR 2026) Program Chair',
                'IEEE Conference on Virtual Reality and 3D User Interfaces (IEEE VR 2026) Finance Chair',
                'Asia-Pacific Workshop on Mixed and Augmented Reality (IEEE APMAR 2025) Local Organization Chair',
                'IEEE International Symposium on Mixed and Augmented Reality (IEEE ISMAR 2025) Doctoral Consortium Chair'
            ],
            associateEditor: [
                'Journal of Information and Communication Convergence Engineering (JICCE)',
                'Journal of Digital Contents Society'
            ],
        },
        awards: [
            'Outstanding Teaching Professor 2026-1',
            'Outstanding Teaching Professor 2025-2',
            'Outstanding Teaching Professor 2024-2',
            'Outstanding Employee Award (KETI) 2022'
        ]
    },
    lee_jemin: {
        name: 'Jemin Lee', nameKr: '이제민',
        photo: 'images/people/lee_jemin.jpg',
        role: 'M.S. Student',
        dept: 'Department of Computer Software Engineering',
        affil: 'Kumoh National Institute of Technology',
        email: 'char3941@kumoh.ac.kr',
        tags: ['VR','Digital Human','HCI'],
        links: {
            github: 'https://github.com/GJeMin',
            scholar: 'https://scholar.google.co.kr/citations?user=APmOfhkAAAAJ&hl=ko'
        },
        bio: 'I am Jemin (이제민), a student in the Department of Computer Software Engineering at Kumoh National Institute of Technology. My current research interests are Interaction in VR, Digital Human and HCI.',
        education: [
            '2020.03 - | Kumoh National Institute of Technology, Department of Computer Software Engineering'
        ],
        research: ['VR 기반 게임 인터랙션', '가상 환경에서의 물체 파지(Grasping) 기법', 'Digital Human', 'HCI'],
        publications: [
            {title: 'Jeonghyeon Kim, Jemin Lee, Hyeongjun Kang, Taewan Kim, Jungsik Koo, Jiyong Park, Byungwoo Cho, Yun Young Hwa, Bumki Kim, Daeun Kim, and Youngwon Kim. "Multi-User VR Assembly and Manufacture Design: Multimodal Object Modeling and High-Fidelity Gesture Interaction with WebGL Integration"', venue: 'Demonstration at ACM VRST 2025 (Canada)'},
            {title: 'Jemin Lee*, Jeonghyeon Kim*, Hyeongjun Kang, Hoon Ryu and Youngwon Kim. "Trade-offs in Virtual Grasping: The Interplay of Interaction Fidelity and Object Affordance"', venue: 'ACM VRST 2025 (CS분야 우수 국제학술대회, Canada)'},
            {title: 'Jeonghyeon Kim, Jemin Lee and Youngwon Kim. "What Makes Object Referencing Clear? Multimodal Strategies for Shared Understanding in XR Collaboration"', venue: 'IEEE ISMAR 2025 (CS분야 우수 국제학술대회, South Korea)'},
            {title: 'Jemin Lee, Jeonghyeon Kim, and Youngwon Kim. "A Head-Driven Algorithm for Estimating Upper and Lower Body Motion in Virtual Reality Environments."', venue: 'IEEE Access vol. 13, pp. 76627-76637, 2025'},
            {title: 'Jeonghyeon Kim, Jemin Lee, Jung-Hoon Ahn, and Youngwon Kim. "ITap: Index Finger Tap Interaction by Gaze and Tabletop Integration."', venue: 'Sensors 25.9 (2025): 2833'},
            {title: 'Jemin Lee, Kikong Lee, Youngwoo Kim, and Youngwon Kim. "User\'s controller and elbow-based calibration technique for realistic avatar creation in a extended reality environment."', venue: 'Journal of Digital Contents Society, Vol25, No8, pp.2597-2605, 2024'},
            {title: 'Kikong Lee, Jemin Lee, Youngwoo Kim, and Youngwon Kim. "XR-Based Magnifying Display for Low Vision Users: Spread Interaction Approach."', venue: 'Journal of Digital Contents Society, Vol25, No9, pp.2607-2616, 2024'}
        ],
        awards: ['AI 캡스톤디자인 경진대회 우수상 (24.12.)', '한국디지털콘텐츠학회 대학생논문경진대회 (24.11.)'],
        skills: {
            languages: 'Korean (Native), English',
            programming: 'Java, C#, C++, Python'
        }
    },
    kim_jeonghyeon: {
        name: 'Jeonghyeon Kim', nameKr: '김정현',
        photo: 'images/people/kim_jeonghyeon.jpg',
        role: 'Integrated M.S./Ph.D. Student',
        dept: 'Department of Computer Software Engineering',
        affil: 'Kumoh National Institute of Technology',
        email: 'dnrgusrla1@kumoh.ac.kr',
        tags: ['AI Spatial Intelligence', 'Digital Twin', 'XR Interaction'],
        links: {
            github: 'https://github.com/JeongHyeon2',
            scholar: 'https://scholar.google.co.kr/citations?user=k_uM_U0AAAAJ&hl=ko',
            website: 'https://jeonghyeon2.github.io/'
        },
        bio: 'I am Jeonghyeon (김정현), a student in the Department of Computer Software Engineering at Kumoh National Institute of Technology. My current research interests are AI spatial intelligence, digital twins, and XR interaction.',
        education: [
            '2026.09 - Present | Kumoh National Institute of Technology - Integrated M.S./Ph.D. Program in Software Engineering',
            '2025.09 - 2026.08 | Kumoh National Institute of Technology - M.S. Program in Software Engineering (Integrated B.S./M.S. Program)',
            '2020.03 - 2025.08 | Kumoh National Institute of Technology - B.S. in Computer Software Engineering'
        ],
        research: ['AI Spatial Intelligence', 'Digital Twin', 'XR Interaction'],
        publications: [
            {title: '이주영, 강형준, 김정현, 이동희, 이제민, 최동수, 김영원. "공정별 수행 기록과 연습배정을 연계한 가상현실 훈련 시스템(BrewQuest VR)의 설계 및 평가"', venue: '멀티미디어학회논문지, 2026 (KCI, 게재 승인)'},
            {title: 'Hyeongjun Kang, Jeonghyeon Kim, Jemin Lee, Donghee Lee, Seungwoo Woo, Jungsik Koo, Sunyoung Son, Byungwoo Cho, Jung-Hoon Ahn, Giwon Ku, and Youngwon Kim. "Phonaze: Gaze-Hover with Torso-Supported Phone Confirmation for Ergonomic Interaction in Supine Mixed Reality"', venue: 'IEEE ISMAR 2026, pp. 251-260 (CS분야 우수 국제학술대회, Italy)', url: 'https://doi.org/10.1109/ISMAR70079.2026.00039'},
            {title: '김정현, 이제민, 강형준, 이동희, 이주영, 김지형, 류훈, 최동수, 김영원. "패스스루 혼합현실에서 가려진 실객체의 외형과 위치 정보를 유지하는 객체 단위 3D Gaussian Splatting 전환 파이프라인"', venue: '멀티미디어학회논문지, 29(10), 1931-1941, 2026 (KCI)'},
            {title: '이제민, 김정현, 강형준, 이동희, 이주영, 김지형, 류훈, 최동수, 김영원. "3D Gaussian Splatting 장면의 지지면 기하 편집을 통한 경사 지형 생성"', venue: '디지털콘텐츠학회논문지, 27(10), 3023-3035, 2026 (KCI)', url: 'http://journal.dcs.or.kr/_PR/view/index.php?aidx=51474&amp;bidx=4593'},
            {title: '강형준, 이동희, 이주영, 김정현, 이제민, 김지형, 류훈, 최동수, 김영원. "크로스플랫폼 원격협업에서의 공간 주석 고정 방식 비교: 구현 및 측정 절차를 중심으로"', venue: '멀티미디어학회논문지, 29(10), 1702-1712, 2026 (KCI)'},
            {title: '이동희, 강형준, 이주영, 김정현, 이제민, 김지형, 류훈, 최동수, 김영원. "스마트글래스 기반 보행환경 인식을 위한 경량 Semantic Segmentation 모델의 온디바이스 성능 분석"', venue: '멀티미디어학회논문지, 29(10), 1713-1725, 2026 (KCI)'},
            {title: '김정현, 이제민, 강형준, 이동희, 이주영, 김지형, 류훈, 최동수, 김영원. "상용 스마트글래스-스마트폰 연동형 단안 RGB 기반 근접 위험 인지 시스템"', venue: '디지털콘텐츠학회논문지, 27(9), 2453-2462, 2026 (KCI)', url: 'https://www.dbpia.co.kr/journal/articleDetail?nodeId=NODE12997621'},
            {title: '강형준, 김정현, 이동희, 이제민, 이주영, 김영원. "LiDAR-GS: iPhone LiDAR 깊이 기반 COLMAP-free 3D Gaussian Splatting 파이프라인"', venue: '한국디지털콘텐츠학회 하계종합학술대회 및 대학생논문경진대회, 2026'},
            {title: '이동희, 강형준, 김정현, 이제민, 이주영, 김영원. "XR 협업 환경을 위한 PC-XR 연동 공간 포인팅 및 디바이스 관리 시스템 설계"', venue: '한국디지털콘텐츠학회 하계종합학술대회 및 대학생논문경진대회, 2026'},
            {title: '이주영, 강형준, 김정현, 이동희, 이제민, 김영원. "RFR, 햅틱 피드백 및 사용자 행동 분석을 결합한 통합형 VR 주행 시뮬레이터 구조 제안"', venue: '한국디지털콘텐츠학회 하계종합학술대회 및 대학생논문경진대회, 2026'},
            {title: '김정현, 이제민, 강형준, 이동희, 류훈, 김영원. "XR 스마트글래스를 이용한 3D Gaussian Splatting 기반 디지털 트윈의 재관측을 통한 모델 정밀화 파이프라인"', venue: '디지털콘텐츠학회논문지, 27(6), 1477-1486, 2026 (KCI)', url: 'https://www.kci.go.kr/kciportal/ci/sereArticleSearch/ciSereArtiView.kci?sereArticleSearchBean.artiId=ART003347532'},
            {title: 'Jeonghyeon Kim, Jemin Lee, Hyeongjun Kang, Taewan Kim, Jungsik Koo, Jiyong Park, Byungwoo Cho, Yun Young Hwa, Bumki Kim, Daeun Kim, and Youngwon Kim. "Multi-User VR Assembly and Manufacture Design: Multimodal Object Modeling and High-Fidelity Gesture Interaction with WebGL Integration"', venue: 'Demonstration at ACM VRST 2025 (Canada)'},
            {title: 'Jemin Lee*, Jeonghyeon Kim*, Hyeongjun Kang, Hoon Ryu and Youngwon Kim. "Trade-offs in Virtual Grasping: The Interplay of Interaction Fidelity and Object Affordance"', venue: 'ACM VRST 2025 (CS분야 우수 국제학술대회, Canada)'},
            {title: 'Jeonghyeon Kim, Jemin Lee and Youngwon Kim. "What Makes Object Referencing Clear? Multimodal Strategies for Shared Understanding in XR Collaboration"', venue: 'IEEE ISMAR 2025 (CS분야 우수 국제학술대회, South Korea)'},
            {title: 'Jeonghyeon Kim, Jemin Lee, Jung-Hoon Ahn, and Youngwon Kim. "ITap: Index Finger Tap Interaction by Gaze and Tabletop Integration."', venue: 'Sensors 25.9 (2025): 2833'},
            {title: 'Jemin Lee, Jeonghyeon Kim, and Youngwon Kim. "A Head-Driven Algorithm for Estimating Upper and Lower Body Motion in Virtual Reality Environments."', venue: 'IEEE Access vol. 13, pp. 76627-76637, 2025'},
            {title: 'Jeonghyeon Kim, Jung-Hoon Ahn, and Youngwon Kim. "Immersive Interaction for Inclusive Virtual Reality Navigation: Enhancing Accessibility for Socially Underprivileged Users."', venue: 'Electronics 14.5 (2025): 1046'},
            {title: '김정현, 이제민, 김영원. "Speech와 Gaze를 결합한 제조 환경에서의 멀티모달 인터랙션"', venue: '한국디지털콘텐츠학회 추계종합학술대회 대학생논문경진대회, 2024'}
        ],
        awards: [
            '2026.12.10 | 창업중심대학 G-Bridge 챌린지 창업 아이디어 경진대회 장려상',
            '2026.12.04 | 제1회 대경권 캠퍼스 IR 챔피언십 특별상',
            '2026.09.15 | 대구·경북 스타트업 페스티벌 DGU-IR Contest 최우수상',
            '2026.07 | 대학원 대통령과학장학금',
            '2026.07.03 | 한국디지털콘텐츠학회 대학생논문경진대회 동상 3건',
            '2025.08.22 | 강명구 국회의원 표창',
            '2024.12.21 | 영남대학교 AI 캡스톤디자인 경진대회 장려상',
            '2024.11.08 | 한국디지털콘텐츠학회 대학생논문경진대회 동상'
        ],
        skills: {
            gpa: '4.31 / 4.5 (Summa Cum Laude)',
            languages: 'Korean (Native), English',
            programming: 'Java, C#, Kotlin, Dart'
        }
    },
    kang_hyeongjun: {
        name: 'Hyeongjun Kang', nameKr: '강형준',
        photo: 'images/people/kang_hyeongjun.jpg',
        role: 'Undergraduate Student',
        dept: 'Department of Computer Software Engineering',
        affil: 'Kumoh National Institute of Technology',
        email: 'joh0816@gmail.com',
        tags: ['Immersive Technologies','XR Contents'],
        links: {
            github: 'https://github.com/Facical'
        },
        bio: 'I am Hyeongjun (강형준), Department of Computer Software Engineering student at Kumoh National Institute of Technology. My current research interests are Interaction in Immersive Technologies and XR Contents.',
        education: [
            '2023.03 - | Kumoh National Institute of Technology, Department of Computer Software Engineering'
        ],
        research: ['몰입형 XR 콘텐츠 개발', 'XR 인터랙션 기술'],
        skills: {
            languages: 'Korean (Native), English',
            programming: 'Java, C#, Swift'
        }
    },
    lee_donghee: {
        name: 'Donghee Lee', nameKr: '이동희',
        photo: 'images/people/lee_donghee.jpg',
        role: 'Undergraduate Student',
        dept: 'Department of Computer Software Engineering',
        affil: 'Kumoh National Institute of Technology',
        email: 'furyburst@naver.com',
        tags: ['VR','HCI','Games'],
        links: {
            github: 'https://github.com/Insazor'
        },
        bio: 'I am Donghee Lee (이동희), a student in the Department of Computer Software Engineering at Kumoh National Institute of Technology. My current research interests are VR, HCI, Games.',
        education: [
            '2021.03 - | Kumoh National Institute of Technology, Department of Computer Software Engineering'
        ],
        research: ['VR 기반 게임 개발', 'HCI 연구'],
        awards: ['Kit Engineering Fair 2025 장려상 (25.11)'],
        experiences: [
            '2026-ICPC Asia Korea National First Round (25.10)',
            '2025 핵테온 세종(HackTheon Sejong) 국제 대학생 사이버보안 경진대회 (25.04)'
        ],
        skills: {
            languages: 'Korean (Native), English',
            programming: 'Python, Java, C++, FastAPI Framework',
            others: 'Docker, Linux, MySQL, Proxmox VE'
        }
    },
    lee_juyoung: {
        name: 'Juyoung Lee', nameKr: '이주영',
        photo: 'images/people/주영.jpg',
        role: 'Undergraduate Student',
        dept: 'Department of Computer Software Engineering',
        affil: 'Kumoh National Institute of Technology',
        email: 'adelinewtro@gmail.com',
        tags: ['VR','Games'],
        links: {
            github: 'https://github.com/IIwnla'
        },
        bio: 'I am Juyoung Lee (이주영), a student in the Department of Computer Software Engineering at Kumoh National Institute of Technology. My current research interests are VR and Games, with a focus on VR-based game development.',
        education: [
            'Kumoh National Institute of Technology, Department of Computer Software Engineering'
        ],
        research: ['VR 기반의 게임 개발', 'VR', 'Games'],
        skills: {
            languages: 'Korean (Native), English',
            programming: 'Java'
        }
    },
};

function showPersonDetail(personId) {
    const p = personData[personId];
    if (!p) return;
    if (courseVideoDialog?.open) courseVideoDialog.close();

    const emphasizeName = personId === 'kim_jeonghyeon';
    let html = `
    <div class="pd-header">
        <div class="pd-photo"><img src="${p.photo}" alt="${p.name}"></div>
        <div class="pd-info">
            <h2${emphasizeName ? ' class="pd-name-emphasized"' : ''}>${p.name} <span class="name-kr">${p.nameKr}</span></h2>
            <p class="pd-role">${p.role}</p>
            ${p.dept ? `<p class="pd-affil">${p.dept}</p>` : ''}
            <p class="pd-affil">${p.affil}</p>
            <p class="pd-email"><i class="fas fa-envelope"></i> ${p.email}</p>
            ${p.phone ? `<p class="pd-email"><i class="fas fa-phone"></i> ${p.phone}</p>` : ''}
            ${p.office ? `<p class="pd-email"><i class="fas fa-map-marker-alt"></i> ${p.office}</p>` : ''}
            <div class="pd-tags">${p.tags.map(t => `<span>${t}</span>`).join('')}</div>
            ${p.links ? `<div class="pd-links">
                ${p.links.github ? `<a href="${p.links.github}" target="_blank"><i class="fab fa-github"></i> GitHub</a>` : ''}
                ${p.links.scholar ? `<a href="${p.links.scholar}" target="_blank"><i class="fas fa-graduation-cap"></i> Google Scholar</a>` : ''}
                ${p.links.website ? `<a href="${p.links.website}" target="_blank" rel="noopener"><i class="fas fa-globe" aria-hidden="true"></i> Website</a>` : ''}
            </div>` : ''}
        </div>
    </div>`;

    if (p.bio) html += `<div class="pd-section"><h3><i class="fas fa-user"></i> About</h3><p>${p.bio}</p></div>`;

    if (p.education && p.education.length) html += `<div class="pd-section"><h3><i class="fas fa-graduation-cap"></i> Education</h3><ul>${p.education.map(e => `<li>${e}</li>`).join('')}</ul></div>`;

    if (p.workExperience && p.workExperience.length) html += `<div class="pd-section"><h3><i class="fas fa-briefcase"></i> Work Experience</h3><ul>${p.workExperience.map(w => `<li>${w}</li>`).join('')}</ul></div>`;

    if (p.research) html += `<div class="pd-section"><h3><i class="fas fa-flask"></i> Research Interests</h3><ul>${p.research.map(r => `<li>${r}</li>`).join('')}</ul></div>`;

    if (p.publications && p.publications.length) {
        const entries = p.publications.map(pub => {
            const link = pub.url ? `<a class="pub-link" href="${pub.url}" target="_blank" rel="noopener">Paper</a>` : '';
            const authorsEnd = emphasizeName ? pub.title.indexOf('. "') : -1;
            const citation = authorsEnd === -1 ? pub.title :
                pub.title.slice(0, authorsEnd).replace(/Jeonghyeon Kim|김정현/g, '<b class="pd-author-self">$&</b>') + pub.title.slice(authorsEnd);
            return `<div class="pd-pub-item"><strong>${citation}</strong><br><span class="pub-venue">${pub.venue}</span>${link}</div>`;
        });
        html += `<div class="pd-section"><h3><i class="fas fa-file-alt"></i> Publications</h3>${entries.join('')}</div>`;
    }

    if (p.awards && p.awards.length) html += `<div class="pd-section"><h3><i class="fas fa-trophy"></i> Awards & Honors</h3><ul>${p.awards.map(a => `<li>${a}</li>`).join('')}</ul></div>`;

    if (p.patents && p.patents.length) html += `<div class="pd-section"><h3><i class="fas fa-lightbulb"></i> Patents</h3><ul>${p.patents.map(pt => `<li>${pt}</li>`).join('')}</ul></div>`;

    if (p.experiences && p.experiences.length) html += `<div class="pd-section"><h3><i class="fas fa-star"></i> Experiences</h3><ul>${p.experiences.map(ex => `<li>${ex}</li>`).join('')}</ul></div>`;

    if (p.academicActivities) {
        html += `<div class="pd-section"><h3><i class="fas fa-university"></i> Academic Activities</h3>`;
        if (p.academicActivities.reviewer && p.academicActivities.reviewer.length) {
            html += `<h4>Reviewer</h4><ul>${p.academicActivities.reviewer.map(r => `<li>${r}</li>`).join('')}</ul>`;
        }
        if (p.academicActivities.programCommittee && p.academicActivities.programCommittee.length) {
            html += `<h4>Program Committee</h4><ul>${p.academicActivities.programCommittee.map(r => `<li>${r}</li>`).join('')}</ul>`;
        }
        if (p.academicActivities.associateEditor && p.academicActivities.associateEditor.length) {
            html += `<h4>Associate Editor</h4><ul>${p.academicActivities.associateEditor.map(r => `<li>${r}</li>`).join('')}</ul>`;
        }
        if (p.academicActivities.talks && p.academicActivities.talks.length) {
            html += `<h4>Invited Talks</h4><ul>${p.academicActivities.talks.map(r => `<li>${r}</li>`).join('')}</ul>`;
        }
        html += `</div>`;
    }

    if (p.skills) {
        html += `<div class="pd-section"><h3><i class="fas fa-code"></i> Skills</h3><ul>`;
        if (p.skills.gpa) html += `<li><strong>GPA:</strong> ${p.skills.gpa}</li>`;
        if (p.skills.languages) html += `<li><strong>Languages:</strong> ${p.skills.languages}</li>`;
        if (p.skills.programming) html += `<li><strong>Programming:</strong> ${p.skills.programming}</li>`;
        if (p.skills.others) html += `<li><strong>Others:</strong> ${p.skills.others}</li>`;
        html += `</ul></div>`;
    }

    document.getElementById('profileDetail').innerHTML = html;
    window.HAX_I18N?.apply();

    // Show section without pushing state (we push our own with person id)
    homeParts.forEach(s => s.style.display = 'none');
    pageSections.forEach(s => s.style.display = 'none');
    document.getElementById('person-detail').style.display = '';
    document.querySelectorAll('.nav-link').forEach(l => {
        l.classList.toggle('active', l.dataset.section === 'people');
    });
    navMenu.classList.remove('open');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    animateProfileDetailIn();

    // Push hash with person ID so back button works
    const hash = '#person/' + personId;
    if (window.location.hash !== hash) {
        history.pushState({ section: 'person-detail', person: personId }, '', hash);
    }

    setTimeout(() => {
        document.querySelectorAll('.fade-in').forEach(el => el.classList.remove('visible'));
        initObserver();
    }, 100);
}

function prefersReducedMotion() {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function getAnime() {
    return prefersReducedMotion() ? null : window.anime;
}

function setProfileCardHover(card, active) {
    const anime = getAnime();
    const isDirector = card.classList.contains('director-card');
    card.classList.toggle('is-profile-hovered', active);

    if (!anime) return;

    anime.remove(card);
    anime({
        targets: card,
        scale: active ? (isDirector ? 1.035 : 1.045) : 1,
        duration: active ? 80 : 70,
        easing: active ? 'easeOutCubic' : 'easeOutQuad'
    });
}

function openPersonDetailFromCard(card) {
    const personId = card.dataset.person;
    if (!personId || card.dataset.opening === 'true') return;

    const anime = getAnime();
    if (!anime) {
        showPersonDetail(personId);
        return;
    }

    card.dataset.opening = 'true';
    anime.remove(card);
    anime.timeline({
        complete() {
            delete card.dataset.opening;
            card.style.transform = '';
            showPersonDetail(personId);
        }
    })
        .add({
            targets: card,
            scale: 0.985,
            duration: 45,
            easing: 'easeOutQuad'
        })
        .add({
            targets: card,
            scale: card.classList.contains('director-card') ? 1.035 : 1.04,
            duration: 65,
            easing: 'easeOutCubic'
        });
}

function animateProfileDetailIn() {
    const anime = getAnime();
    if (!anime) return;

    const items = document.querySelectorAll('#profileDetail .pd-header, #profileDetail .pd-section');
    anime.remove(items);
    anime.set(items, { opacity: 0, translateY: 16 });
    anime({
        targets: items,
        opacity: 1,
        translateY: 0,
        delay: anime.stagger(55),
        duration: 520,
        easing: 'easeOutCubic'
    });
}

function initPersonCards() {
    document.querySelectorAll('[data-person]').forEach(card => {
        card.setAttribute('role', 'button');
        card.setAttribute('tabindex', '0');
        const label = card.querySelector('h3,h4')?.textContent.trim().replace(/\s+/g, ' ');
        if (label) card.setAttribute('aria-label', `${label} profile`);

        card.addEventListener('mouseenter', () => setProfileCardHover(card, true));
        card.addEventListener('mouseleave', () => setProfileCardHover(card, false));
        card.addEventListener('focus', () => setProfileCardHover(card, true));
        card.addEventListener('blur', () => setProfileCardHover(card, false));
        card.addEventListener('click', () => openPersonDetailFromCard(card));
        card.addEventListener('keydown', e => {
            if (e.key !== 'Enter' && e.key !== ' ') return;
            e.preventDefault();
            openPersonDetailFromCard(card);
        });
    });
    document.getElementById('backToPeople').addEventListener('click', () => showSection('people'));
}

function getNewsTagClass(row) {
    const tagEl = row.querySelector('.news-tag');
    return tagEl ? (Array.from(tagEl.classList).find(c => c !== 'news-tag') || '') : '';
}

function isImportantNews(row) {
    if (row.dataset.highlight === 'true') return true;
    if (row.dataset.highlight === 'false') return false;

    const tagClass = getNewsTagClass(row);
    const text = row.textContent.trim().replace(/\s+/g, ' ');
    if (text.toLowerCase().includes('conditionally accepted')) return false;

    const importantKeywords = [
        'top-tier BK21 conference in Computer Science',
        'IEEE ISMAR',
        'ACM VRST',
        'ACM Symposium on Virtual Reality Software and Technology',
        'published in IEEE Access',
        'published in Sensors',
        'published in Electronics'
    ];

    return tagClass === 'grant' || importantKeywords.some(keyword => text.includes(keyword));
}

function markImportantNews() {
    document.querySelectorAll('#news .news-row').forEach(row => {
        row.classList.toggle('is-highlight', isImportantNews(row));
    });
}

const LAB_AUTHOR_EMPHASIS_PATTERNS = [
    'Youngwon Kim',
    'Jemin Lee',
    'Jeonghyeon Kim',
    'Hyeongjun Kang',
    'Donghee Lee',
    'Juyoung Lee',
    'Kikong Lee',
    'Taewan Kim',
    'Gu Kim',
    'Yoongi Nam',
    'Junseok Im',
    '김영원',
    '이제민',
    '김정현',
    '강형준',
    '이동희',
    '이주영',
    '이기공',
    '김태완',
    '김구',
    '남윤기',
    '임준석'
];
const MEMBER_NEWS_EMPHASIS_PATTERNS = [
    'Juyoung Lee',
    'Donghee Lee',
    'Taewan Kim',
    'Hyeongjun Kang',
    'Gu Kim',
    'Jeonghyeon Kim',
    'Junseok Im',
    'Kikong Lee',
    'Jemin Lee',
    '이주영',
    '이동희',
    '김태완',
    '강형준',
    '김구',
    '김정현',
    '임준석',
    '이기공',
    '이제민'
];
const NEWS_DETAIL_EMPHASIS_PATTERNS = [
    /top-tier\s+BK21\s+conference\s+in\s+Computer\s+Science/g,
    /BK21\s+컴퓨터과학\s+분야\s+우수\s+국제학술대회/g,
    /CS\s+우수\s+국제학술대회/g,
    /IEEE\s+ISMAR\s+2026/g,
    /IEEE\s+ISMAR\s+2025/g,
    /ACM\s+VRST\s+2025/g,
    /ACM\s+Symposium\s+on\s+Virtual\s+Reality\s+Software\s+and\s+Technology\s+\(VRST\)\s+2025/g,
    /\(?Acceptance\s+Rate:\s*\d+(?:\.\d+)?%\)?/g,
    /\(?채택률\s*\d+(?:\.\d+)?%\)?/g
];
const NEWS_EMPHASIS_PATTERNS = [
    ...LAB_AUTHOR_EMPHASIS_PATTERNS,
    ...NEWS_DETAIL_EMPHASIS_PATTERNS
];
const PUBLICATION_EMPHASIS_PATTERNS = [
    ...LAB_AUTHOR_EMPHASIS_PATTERNS,
    /CS(?:\s*분야)?\s+우수\s+국제\s*학술대회/g,
    /\(?Acceptance\s+Rate:\s*\d+(?:\.\d+)?%\)?/g,
    /\(?채택률\s*\d+(?:\.\d+)?%\)?/g
];
const GRANT_EMPHASIS_PATTERNS = [
    /NRF\s+Basic\s+Research\s+Laboratory\s+Support\s+Program/g,
    /NRF\s+Young\s+Investigator\s+Research\s+Program/g,
    /RISE\s+Manufacturing\s+Industry\s+AX\s+Transformation\s+Partnership\s+Program/g,
    /Regional\s+Innovation\s+System\s*&\s*Education\s+\(RISE\)\s+Program/g,
    /Korea\s+Radio\s+Promotion\s+Association\s+\(RAPA\)/g,
    /Ministry\s+of\s+SMEs\s+and\s+Startups'?/g,
    /2026\s+Startup-Leading\s+University\s+Support\s+Program\s+\(University\s+Track\)/g,
    /National\s+Forensic\s+Service/g,
    /Korea\s+Electronics\s+Technology\s+Institute\s+\(KETI\)/g,
    /Korea\s+Insurance\s+Development\s+Institute/g,
    /한국연구재단/g,
    /기초연구실지원사업/g,
    /신진연구\s*A/g,
    /RISE\s+제조산업\s+AX\s+전환\s+협업\s+프로그램/g,
    /RISE\s+프로그램/g,
    /한국전파진흥협회\s*\(RAPA\)/g,
    /중소벤처기업부/g,
    /2026\s+창업중심대학\s+지원사업\s*\(대학\s*트랙\)/g,
    /국립과학수사연구원/g,
    /한국전자기술연구원\s*\(KETI\)/g,
    /보험개발원/g,
    /"[^"]+"/g
];
const newsContentOriginals = new WeakMap();
const highlightContentOriginals = new WeakMap();
const publicationContentOriginals = new WeakMap();
const awardContentOriginals = new WeakMap();

function escapeRegExp(value) {
    return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function flexibleTextRegExp(value) {
    return new RegExp(value.trim().split(/\s+/).map(escapeRegExp).join('\\s+'), 'g');
}

function getNewsContentElement(row) {
    return row.querySelector('.news-content p') || row.querySelector('.news-content') || row.querySelector('span:last-child');
}

function getNewsContentElements() {
    return Array.from(document.querySelectorAll('#news .news-row'))
        .map(getNewsContentElement)
        .filter(Boolean);
}

function getHighlightContentElements() {
    return Array.from(document.querySelectorAll('#highlightsGrid .highlight-card p'));
}

function getPublicationContentElements() {
    return Array.from(document.querySelectorAll('#publications .pub-table td:nth-child(2)'));
}

function getAwardContentElements() {
    return Array.from(document.querySelectorAll('#awards .award-info p'));
}

function rememberNewsContentOriginal(contentEl) {
    if (!newsContentOriginals.has(contentEl)) {
        newsContentOriginals.set(contentEl, contentEl.innerHTML);
    }
}

function rememberHighlightContentOriginal(contentEl) {
    if (!highlightContentOriginals.has(contentEl)) {
        highlightContentOriginals.set(contentEl, contentEl.innerHTML);
    }
}

function rememberPublicationContentOriginal(contentEl) {
    if (!publicationContentOriginals.has(contentEl)) {
        publicationContentOriginals.set(contentEl, contentEl.innerHTML);
    }
}

function rememberAwardContentOriginal(contentEl) {
    if (!awardContentOriginals.has(contentEl)) {
        awardContentOriginals.set(contentEl, contentEl.innerHTML);
    }
}

function restoreNewsContentOriginals() {
    getNewsContentElements().forEach(contentEl => {
        const original = newsContentOriginals.get(contentEl);
        if (original !== undefined) contentEl.innerHTML = original;
    });
}

function restoreHighlightContentOriginals() {
    getHighlightContentElements().forEach(contentEl => {
        const original = highlightContentOriginals.get(contentEl);
        if (original !== undefined) contentEl.innerHTML = original;
    });
}

function restorePublicationContentOriginals() {
    getPublicationContentElements().forEach(contentEl => {
        const original = publicationContentOriginals.get(contentEl);
        if (original !== undefined) contentEl.innerHTML = original;
    });
}

function restoreAwardContentOriginals() {
    getAwardContentElements().forEach(contentEl => {
        const original = awardContentOriginals.get(contentEl);
        if (original !== undefined) contentEl.innerHTML = original;
    });
}

function restoreEmphasisOriginals() {
    restoreNewsContentOriginals();
    restoreHighlightContentOriginals();
    restorePublicationContentOriginals();
    restoreAwardContentOriginals();
}

function unwrapNewsEmphasis() {
    document.querySelectorAll('.news-emphasis').forEach(el => {
        const text = document.createTextNode(el.textContent);
        el.replaceWith(text);
        text.parentElement?.normalize();
    });
}

function getEmphasisMatches(text, extraPatterns = [], basePatterns = NEWS_EMPHASIS_PATTERNS) {
    const matches = [];

    [...basePatterns, ...extraPatterns].forEach(pattern => {
        const regex = pattern instanceof RegExp
            ? new RegExp(pattern.source, pattern.flags.includes('g') ? pattern.flags : `${pattern.flags}g`)
            : flexibleTextRegExp(pattern);

        let match;
        while ((match = regex.exec(text)) !== null) {
            matches.push({
                start: match.index,
                end: match.index + match[0].length
            });
        }
    });

    return matches
        .sort((a, b) => a.start - b.start || (b.end - b.start) - (a.end - a.start))
        .filter((match, index, sorted) => index === 0 || match.start >= sorted[index - 1].end);
}

function emphasizeTextNode(node, extraPatterns = [], basePatterns = NEWS_EMPHASIS_PATTERNS) {
    const text = node.nodeValue;
    const matches = getEmphasisMatches(text, extraPatterns, basePatterns);
    if (!matches.length) return;

    const fragment = document.createDocumentFragment();
    let cursor = 0;

    matches.forEach(match => {
        if (match.start > cursor) {
            fragment.appendChild(document.createTextNode(text.slice(cursor, match.start)));
        }

        const strong = document.createElement('strong');
        strong.className = 'news-emphasis';
        strong.textContent = text.slice(match.start, match.end);
        fragment.appendChild(strong);
        cursor = match.end;
    });

    if (cursor < text.length) {
        fragment.appendChild(document.createTextNode(text.slice(cursor)));
    }

    node.replaceWith(fragment);
}

function emphasizeContentElement(
    contentEl,
    rememberOriginal,
    extraPatterns = [],
    skipSelector = '',
    basePatterns = NEWS_EMPHASIS_PATTERNS
) {
    rememberOriginal(contentEl);

    const walker = document.createTreeWalker(contentEl, NodeFilter.SHOW_TEXT, {
        acceptNode(node) {
            if (!node.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
            if (node.parentElement?.closest('.news-emphasis')) return NodeFilter.FILTER_REJECT;
            if (skipSelector && node.parentElement?.closest(skipSelector)) return NodeFilter.FILTER_REJECT;
            return NodeFilter.FILTER_ACCEPT;
        }
    });

    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach(node => emphasizeTextNode(node, extraPatterns, basePatterns));
}

function applyNewsEmphasis() {
    document.querySelectorAll('#news .news-row').forEach(row => {
        const contentEl = getNewsContentElement(row);
        if (!contentEl) return;
        const tagClass = getNewsTagClass(row);
        const basePatterns = tagClass === 'member'
            ? MEMBER_NEWS_EMPHASIS_PATTERNS
            : LAB_AUTHOR_EMPHASIS_PATTERNS;
        const extraPatterns = row.classList.contains('is-highlight') ? [...NEWS_DETAIL_EMPHASIS_PATTERNS] : [];
        if (tagClass === 'grant') extraPatterns.push(...GRANT_EMPHASIS_PATTERNS);
        emphasizeContentElement(
            contentEl,
            rememberNewsContentOriginal,
            extraPatterns,
            '',
            basePatterns
        );
    });
}

function applyHighlightEmphasis() {
    getHighlightContentElements().forEach(contentEl => {
        const card = contentEl.closest('.highlight-card');
        const extraPatterns = card?.dataset.tag === 'grant' ? GRANT_EMPHASIS_PATTERNS : [];
        emphasizeContentElement(contentEl, rememberHighlightContentOriginal, extraPatterns);
    });
}

function applyPublicationEmphasis() {
    getPublicationContentElements().forEach(contentEl => {
        emphasizeContentElement(
            contentEl,
            rememberPublicationContentOriginal,
            [],
            'strong:not(.news-emphasis)',
            PUBLICATION_EMPHASIS_PATTERNS
        );
    });
}

function applyAwardEmphasis() {
    getAwardContentElements().forEach(contentEl => {
        emphasizeContentElement(
            contentEl,
            rememberAwardContentOriginal,
            [],
            '',
            LAB_AUTHOR_EMPHASIS_PATTERNS
        );
    });
}

function applyImportantNewsEmphasis() {
    unwrapNewsEmphasis();
    applyNewsEmphasis();
    applyHighlightEmphasis();
    applyPublicationEmphasis();
    applyAwardEmphasis();
}

function populateHighlights(limit = 5) {
    const grid = document.getElementById('highlightsGrid');
    if (!grid) return;
    grid.textContent = '';
    const rows = document.querySelectorAll('#news .news-row.is-highlight');
    const tagLabels = { grant: 'Grant', conf: 'Conference', paper: 'Paper', member: 'Member', award: 'Award', lab: 'Lab' };

    Array.from(rows).slice(0, limit).forEach(row => {
        const date = row.querySelector('.news-date')?.textContent.trim() || '';
        const tagEl = row.querySelector('.news-tag');
        const tagClass = getNewsTagClass(row);
        const tagLabel = tagLabels[tagClass] || (tagEl?.textContent.trim() || '');
        const contentEl = getNewsContentElement(row);
        const text = contentEl ? contentEl.textContent.trim().replace(/\s+/g, ' ') : '';

        const card = document.createElement('div');
        card.className = 'highlight-card';
        card.dataset.tag = tagClass;

        const tag = document.createElement('span');
        tag.className = `hl-tag ${tagClass}`;
        tag.textContent = tagLabel;

        const body = document.createElement('p');
        body.textContent = text;

        const dateEl = document.createElement('span');
        dateEl.className = 'hl-date';
        dateEl.textContent = date;

        card.append(tag, body, dateEl);
        grid.appendChild(card);
    });
}

document.addEventListener('DOMContentLoaded', () => {
    markImportantNews();
    populateHighlights(5);
    applyImportantNewsEmphasis();
    const selectors = '.highlight-card,.rp-card,.news-row,.person-card,.director-card,.research-block,.project-card,.pub-table tr,.awards-table tr,.contact-item,.gallery-item';
    document.querySelectorAll(selectors).forEach((el, i) => {
        el.classList.add('fade-in');
        const isProfileCard = el.matches('.director-card.clickable,.person-card.clickable');
        el.style.transitionDelay = isProfileCard ? '0s' : `${Math.min(i * 0.03, 0.5)}s`;
    });
    initObserver();
    initGalleryCarousels();
    initLightbox();
    initPersonCards();
    initRoute();
});

document.addEventListener('hax:i18n-before-apply', restoreEmphasisOriginals);
document.addEventListener('hax:i18n-applied', applyImportantNewsEmphasis);
