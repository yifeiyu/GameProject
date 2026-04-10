// ==================== LEVEL 1: POPUP STACK SYSTEM ====================
let popupStack = [];   // array of { el, ad } — index 0 = back, last = front
let totalAds = 0;
let dismissedCount = 0;

function spawnPopups(ads) {
    popupStack = [];
    dismissedCount = 0;
    totalAds = ads.length;
    const container = $('desktop-bg');

    // Full-screen chaotic positioning
    const vw = container.clientWidth;
    const vh = container.clientHeight;
    const popW = 440;
    const popH = 290;
    const padX = 30;
    const padY = 10;
    const maxX = vw - popW + 80;
    const maxY = vh - popH + 40;

    ads.forEach((ad, i) => {
        const el = buildPopupEl(ad, i);

        const x = padX + Math.random() * (maxX - padX);
        const y = padY + Math.random() * (maxY - padY);
        const rot = (Math.random() - 0.5) * 12;
        const scale = 0.88 + Math.random() * 0.17;

        el.style.left = x + 'px';
        el.style.top = y + 'px';
        el.style.zIndex = 20 + i;
        el.style.setProperty('--rot', rot + 'deg');
        el.style.setProperty('--scale', scale);
        el.style.opacity = '0';
        el.style.pointerEvents = 'none';

        container.appendChild(el);
        popupStack.push({ el, ad });
    });

    // Rapid-fire cascade
    popupStack.forEach(({ el }, i) => {
        setTimeout(() => {
            el.style.opacity = '1';
            el.classList.add('entering');
            Audio.sfx.popupSpawn();
            setTimeout(() => {
                el.classList.remove('entering');
                const r = getComputedStyle(el).getPropertyValue('--rot');
                const s = getComputedStyle(el).getPropertyValue('--scale');
                el.style.transform = `scale(${s}) rotate(${r})`;
            }, 380);
        }, i * 50);
    });

    setTimeout(() => enableTopPopup(), popupStack.length * 50 + 420);
}

function enableTopPopup() {
    popupStack.forEach(({ el }) => {
        el.style.pointerEvents = 'none';
        el.style.filter = 'brightness(0.6)';
    });
    for (let i = popupStack.length - 1; i >= 0; i--) {
        if (!popupStack[i].el.classList.contains('dismissed')) {
            popupStack[i].el.style.pointerEvents = 'auto';
            popupStack[i].el.style.filter = 'brightness(1)';
            if (i - 1 >= 0 && !popupStack[i-1].el.classList.contains('dismissed')) {
                popupStack[i-1].el.style.filter = 'brightness(0.75)';
            }
            if (i - 2 >= 0 && !popupStack[i-2].el.classList.contains('dismissed')) {
                popupStack[i-2].el.style.filter = 'brightness(0.65)';
            }
            return;
        }
    }
    // All dismissed
    if (G.goodAdsFound < G.required && G.active) {
        endLevel(false);
    }
}

function buildPopupEl(ad, index) {
    const el = document.createElement('div');
    el.className = 'popup-ad';

    el.innerHTML = `
        <div class="popup-titlebar">
            <div class="popup-titlebar-left">
                <span class="popup-titlebar-icon">🌐</span>
                <span>RentFinder.ca — Ad #${index + 1}</span>
            </div>
            <div class="popup-titlebar-btns">
                <div class="win-btn win-btn-min"></div>
                <div class="win-btn win-btn-max"></div>
                <div class="win-btn win-btn-close" data-action="close" title="Dismiss"></div>
            </div>
        </div>
        <div class="popup-body">
            <span class="popup-ad-tag ${ad.tagClass}">${ad.tag}</span>
            <div class="popup-ad-title">${ad.title}</div>
            <div class="popup-ad-price">${ad.price}</div>
            <div class="popup-ad-desc">${ad.desc}</div>
            <div class="popup-ad-actions">
                <button class="btn-select btn-select-yes" data-action="select">✅ SELECT THIS AD</button>
                <button class="btn-select btn-select-no" data-action="dismiss">✕ DISMISS</button>
            </div>
        </div>
    `;

    el.querySelector('.win-btn-close').addEventListener('click', e => {
        e.stopPropagation();
        dismissOne(el, ad, false);
    });
    el.querySelector('[data-action="select"]').addEventListener('click', e => {
        e.stopPropagation();
        dismissOne(el, ad, true);
    });
    el.querySelector('[data-action="dismiss"]').addEventListener('click', e => {
        e.stopPropagation();
        dismissOne(el, ad, false);
    });

    return el;
}

function dismissOne(el, ad, selected) {
    if (!G.active) return;
    if (el.classList.contains('dismissed')) return;

    if (selected) {
        handleSelect(ad);
    } else {
        Audio.sfx.dismiss();
    }

    el.classList.add('dismissed');
    dismissedCount++;

    setTimeout(() => {
        el.style.display = 'none';
        enableTopPopup();
    }, 320);
}

function handleSelect(ad) {
    if (ad.type === 'good') {
        G.goodAdsFound++;
        Audio.sfx.selectGood();
        showToast(`✅ Great find! "${ad.title}" is a legit listing!`, 'good');
        showFlash('good');
        updateHUD();
        if (G.goodAdsFound >= G.required) {
            setTimeout(() => endLevel(true), 500);
        }
    } else if (ad.type === 'scam') {
        G.money = Math.max(0, G.money - 500);
        Audio.sfx.selectScam();
        showToast(`🚨 SCAM! "${ad.title}" stole $500!`, 'bad');
        showFlash('bad');
        updateHUD();
    } else if (ad.type === 'bad') {
        G.energy = Math.max(0, G.energy - 15);
        Audio.sfx.selectBad();
        showToast(`⚠️ Bad deal! "${ad.title}" — terrible rules! -15 Energy`, 'warn');
        showFlash('warn');
        updateHUD();
        if (G.energy <= 0) {
            setTimeout(() => endLevel(false), 500);
        }
    }
}

// startLevel1() and endLevel() are in main.js
