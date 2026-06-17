// ===== 谷种五阶进化配置 =====
const seedEvolution = [
    { name: '干谷种子', svgId: 'seed-dry', chapter: 'chapter1' },
    { name: '发芽种子', svgId: 'seed-sprouting', chapter: 'chapter2' },
    { name: '青嫩稻苗', svgId: 'seedling', chapter: 'chapter3' },
    { name: '抽穗稻株', svgId: 'growing-plant', chapter: 'chapter4' },
    { name: '成熟金穗', svgId: 'mature-golden', chapter: 'chapter5' }
];

// ===== DOM元素 =====
const seedProgress = document.getElementById('seedProgress');
const seedIcon = document.getElementById('seedIcon');
const seedTooltip = document.getElementById('seedTooltip');
const progressFill = document.getElementById('progressFill');
const progressPercent = document.getElementById('progressPercent');
const stageMarks = document.querySelectorAll('.stage-mark');
const progressLine = document.querySelector('.progress-line');
const progressTrack = document.querySelector('.progress-track');
const progressContainer = document.querySelector('.progress-container');

let lastStage = -1;
let scrollPercent = 0;
let currentChapter = 0;
let iconChangeTimer = null;
let seedBounceTimer = null;
let lastParallaxY = 0;
let rafId = null;

// 章节配置 - 用于精准定位
const chapters = [
    { id: 'chapter1', el: null, top: 0, bottom: 0 },
    { id: 'chapter2', el: null, top: 0, bottom: 0 },
    { id: 'chapter3', el: null, top: 0, bottom: 0 },
    { id: 'chapter4', el: null, top: 0, bottom: 0 },
    { id: 'chapter5', el: null, top: 0, bottom: 0 }
];

// ===== 初始化 =====
document.addEventListener('DOMContentLoaded', () => {
    initChapters();
    initSeedProgress();

    initTabSwitching();
    initSeasonSwitching();
    initDataAnimation();
    initMessageCards();
    initFallingSeeds();
    initGoldenHarvest();
    initMessageSubmit();
    initStageMarkNav();
    initBackToTop();
    initChapterDividerAnim();
    initHeroEnter();
    initRippleSound();
    window.addEventListener('resize', onResize);
    // 图片/字体等资源加载完成后，重新校准章节位置
    window.addEventListener('load', () => {
        updateChapterBounds();
        updateScrollMetrics();
        applyScrollMetrics();
    });
});

// ===== 章节位置初始化 =====
function initChapters() {
    chapters.forEach(c => {
        c.el = document.getElementById(c.id);
    });
    updateChapterBounds();
}

function updateChapterBounds() {
    const docTop = window.scrollY;
    chapters.forEach(c => {
        if (!c.el) return;
        const rect = c.el.getBoundingClientRect();
        c.top = rect.top + docTop;
        c.bottom = rect.bottom + docTop;
    });
}

function onResize() {
    updateChapterBounds();
    updateScrollMetrics();
    applyScrollMetrics();
}

// ===== 谷种动态生长进度轴 =====
function initSeedProgress() {
    updateChapterBounds();
    updateScrollMetrics();
    applyScrollMetrics();

    // 悬停显示tooltip
    seedProgress.addEventListener('mouseenter', () => {
        seedProgress.classList.add('show-tooltip');
    });
    seedProgress.addEventListener('mouseleave', () => {
        seedProgress.classList.remove('show-tooltip');
    });

    // rAF 节流滚动监听
    window.addEventListener('scroll', onScrollRaf, { passive: true });
}

function onScrollRaf() {
    if (rafId) return;
    rafId = requestAnimationFrame(() => {
        updateScrollMetrics();
        applyScrollMetrics();
        updateHeroParallax();
        updateChapterDividers();
        rafId = null;
    });
}

function updateScrollMetrics() {
    const scrollY = window.scrollY;
    // 以视口顶部作为唯一参考线：章节检测与种子位置完全一致
    const refY = scrollY;

    // 1) 当前章节：章节顶部 ≤ 视口顶
    let activeIdx = 0;
    for (let i = 0; i < chapters.length; i++) {
        if (chapters[i].top <= refY) {
            activeIdx = i;
        } else {
            break;
        }
    }
    currentChapter = activeIdx;

    // 2) 谷种位置：严格按章节边界计算
    // chapter[i].top 对齐种子位置 i*20%
    // chapter[i+1].top 对齐种子位置 (i+1)*20%
    // 终章使用 maxScrollY 作为 100% 终点（保证能完整填满）
    let seedPercent = 0;
    if (activeIdx < chapters.length - 1) {
        const startTop = chapters[activeIdx].top;
        const endTop = chapters[activeIdx + 1].top;
        const range = endTop - startTop;
        const t = range > 0 ? (refY - startTop) / range : 0;
        const clampedT = Math.min(1, Math.max(0, t));
        seedPercent = (activeIdx + clampedT) * 20;
    } else {
        // 终章：从 chapter5 顶部（80%）到页面最底（100%）
        const startTop = chapters[activeIdx].top;
        const maxScrollY = document.documentElement.scrollHeight - window.innerHeight;
        const endTop = maxScrollY;
        const range = endTop - startTop;
        const t = range > 0 ? (refY - startTop) / range : 0;
        const clampedT = Math.min(1, Math.max(0, t));
        seedPercent = 80 + clampedT * 20;
    }

    scrollPercent = Math.min(100, Math.max(0, seedPercent));
}

function applyScrollMetrics() {
    updateSeedPosition(scrollPercent);
    updateSeedIcon();
    updateStageMarks();
    updateProgressFill(scrollPercent);
    checkFinaleReached(scrollPercent);
}

function updateSeedPosition(percent) {
    if (!progressContainer) return;

    const containerHeight = progressContainer.offsetHeight;
    // 轨道在容器内的位置 (与CSS保持一致: top: 30px, height: calc(100% - 60px))
    const trackTopInContainer = 30;
    const trackHeight = containerHeight - 60;
    const seedSize = seedProgress.offsetHeight;

    // 谷种中心Y = 轨道顶部 + (percent/100) * 轨道高度
    // 这样谷种中心严格在轨道上滑动
    const seedCenterY = trackTopInContainer + (percent / 100) * trackHeight;
    // 谷种元素的top = 中心Y - 自身高度/2
    const seedTop = seedCenterY - seedSize / 2;

    // 直接用 top 属性，无 transition，紧跟滚动
    seedProgress.style.top = `${seedTop}px`;
}

function updateSeedIcon() {
    // icon 切换 = 当前章节（章节驱动）
    const stage = currentChapter;

    if (stage === lastStage) return;
    lastStage = stage;

    const currentSeed = seedEvolution[stage];

    // 取消上一次未完成的图标更新（避免快速滚动时图标卡在旧状态）
    if (iconChangeTimer) {
        clearTimeout(iconChangeTimer);
    }
    if (seedBounceTimer) {
        clearTimeout(seedBounceTimer);
    }

    // 切换动画
    seedIcon.classList.add('changing');
    iconChangeTimer = setTimeout(() => {
        seedIcon.innerHTML = `
            <svg viewBox="0 0 80 80" style="width: 100%; height: 100%;">
                <use href="#${currentSeed.svgId}"></use>
            </svg>
        `;
        seedIcon.title = currentSeed.name;
        seedTooltip.textContent = currentSeed.name;
        seedIcon.classList.remove('changing');
        iconChangeTimer = null;
    }, 180);

    // 谷种弹跳
    seedProgress.classList.add('bounce');
    seedBounceTimer = setTimeout(() => {
        seedProgress.classList.remove('bounce');
        seedBounceTimer = null;
    }, 450);
}

function updateStageMarks() {
    // 5 个标记位于 0% / 20% / 40% / 60% / 80%，共 5 个
    // 谷种位置严格越过标记百分比时激活
    const stages = stageMarks.length; // 5
    if (stages === 0) return;

    const step = 100 / stages; // 20
    // activeIndex = 谷种已越过的标记数（0~stages-1）
    const activeIndex = Math.min(stages - 1, Math.floor(scrollPercent / step));

    stageMarks.forEach((mark, index) => {
        const wasActive = mark.classList.contains('active');
        if (index <= activeIndex) {
            if (!wasActive) {
                mark.classList.add('active');
                if (index === activeIndex) {
                    mark.classList.add('activated');
                    setTimeout(() => mark.classList.remove('activated'), 650);
                }
            }
        } else {
            mark.classList.remove('active');
        }
    });
}

function updateProgressFill(percent) {
    if (!progressContainer) return;

    const containerHeight = progressContainer.offsetHeight;
    const trackHeight = containerHeight - 60;

    // 填充条高度 = 谷种中心Y（从轨道顶部量起），与谷种位置严格同步
    const fillHeight = (percent / 100) * trackHeight;
    if (progressFill) {
        progressFill.style.height = `${fillHeight}px`;
    }
    if (progressPercent) {
        progressPercent.textContent = `${Math.round(percent)}%`;
    }
}

function checkFinaleReached(percent) {
    if (percent >= 99 && !seedProgress.classList.contains('golden')) {
        seedProgress.classList.add('golden');
        // 触发金穗绽放
        triggerGoldenBloom();
    } else if (percent < 95 && seedProgress.classList.contains('golden')) {
        seedProgress.classList.remove('golden');
    }
}

function triggerGoldenBloom() {
    const goldenHarvest = document.getElementById('seed5');
    if (goldenHarvest && !goldenHarvest.classList.contains('bloom')) {
        goldenHarvest.classList.add('bloom');
        // 拟声词特效
        showFinaleSoundEffect('绽放！');
    }
}

// 阶段标记点击导航
function initStageMarkNav() {
    stageMarks.forEach(mark => {
        mark.addEventListener('click', () => {
            const target = mark.dataset.target;
            const targetEl = document.getElementById(target);
            if (targetEl) {
                targetEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
        });
    });
}
// ===== Tab切换 =====
// ===== 滚动效果（由 rAF 统一处理）=====
function updateHeroParallax() {
    const seedIllustration = document.querySelector('.seed-illustration');
    const riceFar = document.querySelector('.rice-far');
    const riceMid = document.querySelector('.rice-mid');
    const riceNear = document.querySelector('.rice-near');
    const prologue = document.querySelector('.prologue');
    if (!seedIllustration || !prologue) return;

    const prologueRect = prologue.getBoundingClientRect();
    const prologueProgress = 1 - (prologueRect.bottom / window.innerHeight);

    if (prologueProgress > 0 && prologueProgress < 1) {
        // 三层视差
        const translateY = prologueProgress * 350;
        const opacity = Math.max(0, 1 - Math.pow(prologueProgress, 1.5));
        const scale = 1 - prologueProgress * 0.35;

        seedIllustration.style.transform = `translateY(${translateY}px) scale(${scale})`;
        seedIllustration.style.opacity = opacity;

        // 背景三层视差（远/中/近）
        if (riceFar) riceFar.style.transform = `translateY(${prologueProgress * -40}px)`;
        if (riceMid) riceMid.style.transform = `translateY(${prologueProgress * -80}px)`;
        if (riceNear) riceNear.style.transform = `translateY(${prologueProgress * -150}px)`;
    } else if (prologueProgress >= 1) {
        seedIllustration.classList.add('sinking');
    } else {
        seedIllustration.classList.remove('sinking');
        seedIllustration.style.transform = '';
        seedIllustration.style.opacity = '';
        if (riceFar) riceFar.style.transform = '';
        if (riceMid) riceMid.style.transform = '';
        if (riceNear) riceNear.style.transform = '';
    }
}

function updateChapterDividers() {
    const dividers = document.querySelectorAll('.chapter-divider');
    dividers.forEach(d => {
        const rect = d.getBoundingClientRect();
        const winH = window.innerHeight;
        if (rect.top < winH * 0.8 && rect.bottom > 0) {
            d.classList.add('in-view');
        }
    });
}

function initChapterDividerAnim() {
    updateChapterDividers();
}

// ===== Tab切换 =====
function initTabSwitching() {
    const tabBtns = document.querySelectorAll('.tab-btn');
    const tabContents = document.querySelectorAll('.tab-content');
    const seedAnimation = document.querySelector('.seed-animation');
    const sproutingSeed = document.querySelector('.sprouting-seed');

    tabBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const tabId = btn.dataset.tab;

            // 更新按钮状态
            tabBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');

            // 更新内容显示
            tabContents.forEach(content => {
                content.classList.remove('active');
                if (content.id === tabId) {
                    content.classList.add('active');
                }
            });

            // 播放发芽谷种动画
            if (seedAnimation && sproutingSeed) {
                seedAnimation.classList.add('active');
                sproutingSeed.classList.remove('animate');
                void sproutingSeed.offsetWidth;
                sproutingSeed.classList.add('animate');
            }
        });
    });
}

// ===== 季节切换 =====
function initSeasonSwitching() {
    const seasonBtns = document.querySelectorAll('.season-btn');
    const layerA = document.getElementById('seasonBackgroundA');
    const layerB = document.getElementById('seasonBackgroundB');
    const seasonTitle = document.getElementById('seasonTitle');

    const seasonData = {
        spring: {
            title: '春 播',
            subtitle: '第壹卷 · SPRING',
            description: '水田播种 · 青苗初长',
            class: 'spring',
            numeral: '壹'
        },
        summer: {
            title: '夏 耘',
            subtitle: '第贰卷 · SUMMER',
            description: '水田丰茂 · 稻苗连片',
            class: 'summer',
            numeral: '贰'
        },
        autumn: {
            title: '秋 收',
            subtitle: '第叁卷 · AUTUMN',
            description: '金黄稻田 · 丰收收割',
            class: 'autumn',
            numeral: '叁'
        },
        winter: {
            title: '冬 藏',
            subtitle: '第肆卷 · WINTER',
            description: '休耕田野 · 积蓄生机',
            class: 'winter',
            numeral: '肆'
        }
    };

    // 当前激活的图层与季节
    let activeLayer = layerA;
    let inactiveLayer = layerB;
    let currentSeason = 'spring';

    // 给图层应用季节class（先清掉旧class再添加新的，避免残留）
    function applySeasonToLayer(layer, seasonClass) {
        // 移除所有季节 class
        layer.classList.remove('spring', 'summer', 'autumn', 'winter');
        // 添加新 class
        layer.classList.add(seasonClass);
    }

    // 切换季节（双层交叉淡入淡出 + 缓慢 Ken-Burns 微推近）
    function switchSeason(season) {
        const data = seasonData[season];
        if (!data) return;

        // 保存当前图层引用到闭包，防止异步回调时引用被交换
        const currentActiveLayer = activeLayer;
        const currentInactiveLayer = inactiveLayer;

        // 准备新图层：换上季节 class，并预先放大
        applySeasonToLayer(currentInactiveLayer, data.class);
        currentInactiveLayer.classList.remove('is-active');
        currentInactiveLayer.style.transform = 'scale(1.04)';
        currentInactiveLayer.style.filter = 'brightness(0.95) saturate(1.05)';

        // 强制回流，确保新图层的起始状态先于过渡生效
        void currentInactiveLayer.offsetWidth;

        // 下一帧激活新图层，让 opacity / transform 平滑过渡
        requestAnimationFrame(() => {
            currentInactiveLayer.classList.add('is-active');
            currentInactiveLayer.style.transform = 'scale(1)';
            currentInactiveLayer.style.filter = 'brightness(1) saturate(1)';
            currentActiveLayer.classList.remove('is-active');
        });

        // 交换图层引用
        const tmp = activeLayer;
        activeLayer = inactiveLayer;
        inactiveLayer = tmp;

        currentSeason = season;
    }

    seasonBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const season = btn.dataset.season;
            if (season === currentSeason) return;
            const data = seasonData[season];

            // 更新按钮状态
            seasonBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');

            // 切换背景（双层交叉淡入淡出）
            switchSeason(season);

            // 更新标题
            seasonTitle.innerHTML = `
                <div class="season-tag">${data.subtitle}</div>
                <h2>${data.title}</h2>
                <p>${data.description}</p>
            `;

            // 更新右上角大号数字
            const numeralEl = document.getElementById('seasonNumeral');
            if (numeralEl) numeralEl.textContent = data.numeral;
        });
    });

    // 初始化春季
    applySeasonToLayer(layerA, 'spring');
    layerA.classList.add('is-active');
}

// 终章通用拟声词
function showFinaleSoundEffect(text) {
    const finale = document.querySelector('.finale');
    if (!finale) return;

    // 创建临时拟声词
    const bubble = document.createElement('div');
    bubble.className = 'sound-effect-bubble right';
    bubble.textContent = text;
    bubble.style.cssText = `
        position: absolute;
        top: 30%;
        right: 20%;
        left: auto;
        font-size: 3rem;
    `;
    finale.appendChild(bubble);

    requestAnimationFrame(() => {
        bubble.classList.add('animate');
    });

    setTimeout(() => {
        bubble.remove();
    }, 1200);
}

// ===== 数据动画 =====
function initDataAnimation() {
    const dataCards = document.querySelectorAll('.data-card');

    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                const numberElement = entry.target.querySelector('.data-number');
                const target = parseFloat(numberElement.dataset.target);
                animateNumber(numberElement, target);
                observer.unobserve(entry.target);
            }
        });
    }, { threshold: 0.5 });

    dataCards.forEach(card => {
        observer.observe(card);
    });
}

function animateNumber(element, target) {
    const duration = 2000;
    const start = 0;
    const startTime = performance.now();
    const card = element.closest('.data-card');
    const suffix = element.dataset.suffix || '+';
    const prefix = element.dataset.prefix || '';
    const decimals = (element.dataset.target.split('.')[1] || '').length;

    function update(currentTime) {
        const elapsed = currentTime - startTime;
        const progress = Math.min(elapsed / duration, 1);

        // 缓动函数 - 跑马灯效果
        const easeOut = 1 - Math.pow(1 - progress, 3);
        const current = start + (target - start) * easeOut;

        // 数字格式化
        const numStr = decimals > 0 ? current.toFixed(decimals) : Math.floor(current);
        const fullText = prefix + numStr + suffix;
        element.textContent = fullText;
        element.setAttribute('data-text', fullText);

        if (progress < 1) {
            requestAnimationFrame(update);
        } else {
            element.textContent = target + suffix;
            if (card) {
                card.classList.add('animate');
            }
            showSparkleEffect(element);
        }
    }

    requestAnimationFrame(update);
}

function showSparkleEffect(element) {
    const card = element.closest('.data-card');
    if (!card) return;

    // 移除旧星星
    card.querySelectorAll('.sparkle-star').forEach(s => s.remove());

    // 创建漫画风格星星特效
    const starPositions = [
        { left: '10%', top: '20%', delay: 0 },
        { left: '80%', top: '15%', delay: 0.1 },
        { left: '20%', top: '70%', delay: 0.2 },
        { left: '70%', top: '75%', delay: 0.15 },
        { left: '50%', top: '10%', delay: 0.25 },
        { left: '5%', top: '50%', delay: 0.18 },
        { left: '90%', top: '45%', delay: 0.22 }
    ];

    const starSymbols = ['★', '☆', '✦', '✨', '⭐'];

    starPositions.forEach((pos, i) => {
        const star = document.createElement('div');
        star.className = 'sparkle-star';
        star.textContent = starSymbols[i % starSymbols.length];
        star.style.cssText = `
            position: absolute;
            font-size: ${1.2 + Math.random() * 1}rem;
            color: #FFD700;
            pointer-events: none;
            left: ${pos.left};
            top: ${pos.top};
            opacity: 0;
            z-index: 10;
            animation: starSparkle 1s ease-out ${pos.delay}s forwards;
            text-shadow: 1px 1px 2px rgba(0,0,0,0.3);
        `;
        card.appendChild(star);

        setTimeout(() => star.remove(), 1200);
    });
}

// 添加星星动画样式
const style = document.createElement('style');
style.textContent = `
    @keyframes starSparkle {
        0% {
            opacity: 0;
            transform: scale(0) rotate(0deg);
        }
        30% {
            opacity: 1;
            transform: scale(1.5) rotate(180deg);
        }
        60% {
            opacity: 1;
            transform: scale(1) rotate(360deg);
        }
        100% {
            opacity: 0;
            transform: scale(0.5) rotate(720deg) translateY(-20px);
        }
    }
`;
document.head.appendChild(style);

// ===== 飘落稻穗 =====
function initFallingSeeds() {
    const container = document.getElementById('fallingSeeds');
    if (!container) return;

    const seedEmojis = ['🌾', '🌾', '✿', '❀', '✦', '★'];
    const seedCount = 18;

    for (let i = 0; i < seedCount; i++) {
        const seed = document.createElement('div');
        seed.className = 'falling-seed';
        seed.textContent = seedEmojis[Math.floor(Math.random() * seedEmojis.length)];
        seed.style.left = `${Math.random() * 100}%`;
        seed.style.fontSize = `${0.8 + Math.random() * 1.4}rem`;
        seed.style.animationDuration = `${8 + Math.random() * 8}s`;
        seed.style.animationDelay = `${-Math.random() * 10}s`;
        container.appendChild(seed);
    }
}

// ===== 金穗绽放 =====
function initGoldenHarvest() {
    const goldenHarvest = document.getElementById('seed5');
    if (!goldenHarvest) return;

    goldenHarvest.addEventListener('click', () => {
        // 重新触发动画
        goldenHarvest.classList.remove('bloom');
        void goldenHarvest.offsetWidth;
        goldenHarvest.classList.add('bloom');

        // 拟声词特效
        showFinaleSoundEffect('灿烂！');

        // 撒播粒子
        burstGoldenParticles(goldenHarvest);
    });
}

function burstGoldenParticles(element) {
    const rect = element.getBoundingClientRect();
    const finale = document.querySelector('.finale');
    if (!finale) return;

    const symbols = ['★', '✦', '✧', '✩', '🌾', '✨'];
    for (let i = 0; i < 14; i++) {
        const p = document.createElement('div');
        p.textContent = symbols[Math.floor(Math.random() * symbols.length)];
        p.style.cssText = `
            position: absolute;
            top: ${rect.top - finale.getBoundingClientRect().top + rect.height / 2}px;
            left: ${rect.left - finale.getBoundingClientRect().left + rect.width / 2}px;
            font-size: ${1 + Math.random() * 1.5}rem;
            color: #FFD700;
            text-shadow: 1px 1px 0 var(--comic-black);
            pointer-events: none;
            z-index: 100;
        `;
        finale.appendChild(p);

        const angle = (Math.PI * 2 * i) / 14;
        const distance = 100 + Math.random() * 80;
        const tx = Math.cos(angle) * distance;
        const ty = Math.sin(angle) * distance;

        p.animate([
            { transform: 'translate(0,0) scale(0) rotate(0deg)', opacity: 1 },
            { transform: `translate(${tx}px, ${ty}px) scale(1.4) rotate(540deg)`, opacity: 0 }
        ], {
            duration: 1100,
            easing: 'cubic-bezier(0.25, 0.46, 0.45, 0.94)'
        });

        setTimeout(() => p.remove(), 1200);
    }
}

// ===== 寄语卡片交互 =====
function initMessageCards() {
    const messageCards = document.querySelectorAll('.message-card');

    messageCards.forEach(card => {
        card.addEventListener('click', () => {
            // 点击时弹出一个简短的拟声词
            const sounds = ['好！', '妙！', '赞！', '嗯！'];
            const text = sounds[Math.floor(Math.random() * sounds.length)];

            const bubble = document.createElement('div');
            bubble.className = 'sound-effect-bubble right';
            bubble.textContent = text;
            bubble.style.cssText = `
                position: absolute;
                top: -20px;
                right: 20px;
                left: auto;
                font-size: 1.5rem;
            `;
            card.appendChild(bubble);
            requestAnimationFrame(() => bubble.classList.add('animate'));
            setTimeout(() => bubble.remove(), 900);
        });
    });
}

// ===== 寄语发布 =====
function initMessageSubmit() {
    const submitBtn = document.getElementById('submitBtn');
    const messageInput = document.getElementById('messageInput');
    const authorInput = document.getElementById('authorInput');
    const messageWall = document.getElementById('messageWall');

    if (!submitBtn || !messageInput || !messageWall) return;

    submitBtn.addEventListener('click', (e) => {
        e.preventDefault();
        const text = messageInput.value.trim();
        const author = authorInput.value.trim() || '匿名';

        if (!text) {
            // 错误提示
            messageInput.style.borderColor = '#e53935';
            messageInput.placeholder = '请先写下你的寄语...';
            messageInput.focus();
            setTimeout(() => {
                messageInput.style.borderColor = '';
                messageInput.placeholder = '写下你与稻田的故事...';
            }, 1500);
            return;
        }

        // 创建新卡片
        const card = document.createElement('div');
        const rot = (Math.random() * 5 - 2.5).toFixed(1) + 'deg';
        const tapeClass = ['tape-tl', 'tape-tr', 'tape-bl'][Math.floor(Math.random() * 3)];
        card.className = 'message-card comic-card new-card';
        card.style.setProperty('--rot', rot);
        card.innerHTML = `
            <div class="tape ${tapeClass}"></div>
            <p class="message-text">"${text}"</p>
            <span class="author">— ${author}</span>
        `;

        messageWall.insertBefore(card, messageWall.firstChild);
        card.addEventListener('click', () => {
            // 同上的反馈
        });

        // 清空输入
        messageInput.value = '';
        authorInput.value = '';

        // 庆祝拟声词
        showFinaleSoundEffect('撒播！');
        burstGoldenParticles(card);

        // 滚动到新卡片
        setTimeout(() => {
            card.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }, 100);
    });

    // 回车提交
    messageInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') submitBtn.click();
    });
    authorInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') submitBtn.click();
    });
}

// ===== 平滑滚动 =====
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
        e.preventDefault();
        const target = document.querySelector(this.getAttribute('href'));
        if (target) {
            target.scrollIntoView({
                behavior: 'smooth',
                block: 'start'
            });
        }
    });
});

// ===== 窗口大小改变时重新计算（由 onResize 统一处理） =====

// ===== 返回顶部 =====
function initBackToTop() {
    const btn = document.getElementById('backTop');
    if (!btn) return;
    btn.addEventListener('click', () => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
        showFinaleSoundEffect('回到序章！');
    });
}

// ===== 序章入场动画 =====
function initHeroEnter() {
    // 仅在首次进入时显示
    const seedIllustration = document.querySelector('.seed-illustration');
    if (seedIllustration) {
        seedIllustration.style.opacity = '0';
        seedIllustration.style.transform = 'scale(0.3) translateY(50px)';
        requestAnimationFrame(() => {
            seedIllustration.style.transition = 'all 1s cubic-bezier(0.34, 1.56, 0.64, 1)';
            seedIllustration.style.opacity = '1';
            seedIllustration.style.transform = 'scale(1) translateY(0)';
        });
    }
}

// ===== 全局点击拟声词效果（轻量） =====
function initRippleSound() {
    // 章节头标点击散落金穗
    document.querySelectorAll('.head-title').forEach(el => {
        el.style.cursor = 'pointer';
        el.addEventListener('click', (e) => {
            burstFloatingText(e.clientX, e.clientY, ['★', '✦', '✧', '🌾'], 6);
        });
    });

    // 数据卡点击反馈
    document.querySelectorAll('.data-card').forEach(el => {
        el.addEventListener('click', () => {
            showFinaleSoundEffect('跃！');
        });
    });
}

// 散落漂浮文字（用于点击反馈）
function burstFloatingText(x, y, symbols, count) {
    for (let i = 0; i < count; i++) {
        const p = document.createElement('div');
        p.textContent = symbols[Math.floor(Math.random() * symbols.length)];
        p.style.cssText = `
            position: fixed;
            top: ${y}px;
            left: ${x}px;
            font-size: ${1 + Math.random() * 1.2}rem;
            color: #FFD54F;
            text-shadow: 1px 1px 0 var(--comic-black);
            pointer-events: none;
            z-index: 9999;
        `;
        document.body.appendChild(p);

        const angle = (Math.PI * 2 * i) / count + Math.random() * 0.5;
        const distance = 60 + Math.random() * 60;
        const tx = Math.cos(angle) * distance;
        const ty = Math.sin(angle) * distance - 40;

        p.animate([
            { transform: 'translate(0,0) scale(0) rotate(0deg)', opacity: 1 },
            { transform: `translate(${tx}px, ${ty}px) scale(1.3) rotate(360deg)`, opacity: 0 }
        ], {
            duration: 1000,
            easing: 'cubic-bezier(0.25, 0.46, 0.45, 0.94)'
        });

        setTimeout(() => p.remove(), 1100);
    }
}
