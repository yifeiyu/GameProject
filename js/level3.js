// ==================== LEVEL 3: CONTRACT SCAN (Illegal Terms) ====================

function showLevel3Intro() {
    // Clean up any Level 2 UI if present
    if (typeof cleanupLevel2 === 'function') {
        cleanupLevel2();
    }
    // Stop any Level 2 BGM
    if (Audio && typeof Audio.stopBGM === 'function') Audio.stopBGM();

    $('hud-level').textContent = 'LEVEL 3';
    // Hide the room container (in case cleanup didn't)
    const rc = $('room-container'); if (rc) rc.classList.remove('active');
    $('level3-intro').classList.add('active');
}

function renderContract() {
    const container = $('contract-container');
    container.innerHTML = '';

    // Compose a faux-dense tenancy contract with embedded illegal phrases
    // We'll sprinkle the 7 illegal phrases inside longer paragraphs so the player must find them.
    const paragraphs = [];

    // Formal header
    const title = document.createElement('div');
    title.className = 'contract-title';
    title.innerHTML = '<strong>RESIDENTIAL TENANCY AGREEMENT</strong><br><span style="font-size:12px;">(Sample – Residential Tenancies Act, 2006 — Ontario)</span>';
    container.appendChild(title);

    // Structured clauses resembling an Ontario lease
    paragraphs.push({h: 'Parties', t: `This Agreement is made between the Landlord and the Tenant for the premises located at 123 Example St, Unit 4. The Tenant acknowledges receipt of the keys and the inventory.`});
    paragraphs.push({h: 'Term & Rent', t: `The term commences on the move-in date. Rent is payable monthly on the first business day of each month. ${illegalTerms[1].phrase} Rent shall be paid by the method agreed in writing.`});
    paragraphs.push({h: 'Entry by Landlord', t: `${illegalTerms[2].phrase} Except in emergencies, entry shall only occur after proper notice in accordance with the Residential Tenancies Act, 2006.`});
    paragraphs.push({h: 'Payment Methods', t: `${illegalTerms[3].phrase} The Landlord shall not compel payment by post-dated cheques as a condition of tenancy.`});
    paragraphs.push({h: 'Repairs & Maintenance', t: `The Landlord is responsible for repairs and maintenance to keep the unit fit for habitation. ${illegalTerms[4].phrase} Tenants must report maintenance issues promptly.`});
    paragraphs.push({h: 'Rent Increases', t: `${illegalTerms[5].phrase} Any rent increases will follow statutory guidelines and proper notice.`});
    paragraphs.push({h: 'Move-out', t: `Upon termination, the Tenant shall leave the premises in a reasonable state of cleanliness. ${illegalTerms[6].phrase} Deductions from the deposit shall follow the RTA and provincial guidelines.`});

    // Add longer contract-like filler paragraphs to increase density
    const filler = `IN WITNESS WHEREOF the parties have executed this Agreement. The Tenant acknowledges having read and understood the terms and that nothing in this Agreement waives any statutory rights under the Residential Tenancies Act, 2006.`;

    // Build nodes and inject illegal span wrappers for detection
    paragraphs.forEach((obj) => {
        const hEl = document.createElement('div');
        hEl.className = 'contract-heading';
        hEl.textContent = obj.h;
        hEl.style.fontWeight = '700';
        hEl.style.marginTop = '14px';
        container.appendChild(hEl);

        let text = obj.t + ' ' + filler;
        illegalTerms.forEach((term, i) => {
            const phrase = term.phrase;
            if (text.includes(phrase)) {
                text = text.replace(phrase, `<span class="illegal-term" data-idx="${i}">${phrase}</span>`);
            }
        });

        const pEl = document.createElement('p');
        pEl.innerHTML = text;
        pEl.style.marginBottom = '10px';
        pEl.style.fontSize = '13px';
        pEl.style.letterSpacing = '0.2px';
        container.appendChild(pEl);
    });

    // Add an extra dense paragraph with many uncommon words
    const oddWords = document.createElement('p');
    oddWords.innerHTML = `The Tenant hereby acknowledges miscellaneous covenants, warranties, indemnities and exculpations. Supererogatory, perspicacity, obfuscation, and anfractuous clauses may appear herein.`;
    container.appendChild(oddWords);
}

let l3ContainerEl = null;
let l3Active = false;

function updateHUDLevel3() {
    $('hud-money').textContent = `$${G.money.toLocaleString()}`;
    $('hud-energy').textContent = G.energy;
    $('hud-score').textContent = `${G.l3Found} / ${G.l3TotalTerms}`;
    $('hud-timer').textContent = G.l3Timer;
    const pct = (G.l3Timer / G.l3MaxTime) * 100;
    $('timer-bar').style.width = pct + '%';
    $('timer-bar').classList.toggle('warning', G.l3Timer <= 10);
}

function startLevel3() {
    // initialize
    clearInterval(G.interval);
    G.level = 3;
    G.l3Timer = G.l3MaxTime;
    G.l3Found = 0;
    G.l3TotalTerms = typeof L3_TOTAL_TERMS !== 'undefined' ? L3_TOTAL_TERMS : illegalTerms.length;
    G.l3Active = true;

    $('hud-level').textContent = 'LEVEL 3';
    document.querySelector('.hud-right .hud-item:first-child .hud-label').textContent = 'Clauses Found';
    document.querySelector('.hud-right .hud-item:first-child .hud-icon').textContent = '⚖️';

    updateHUDLevel3();

    // Show contract UI
    $('level3-intro').classList.remove('active');
    $('contract-wrapper').style.display = 'flex';
    renderContract();

    l3ContainerEl = $('contract-container');

    // Initialize highlighter canvas overlay (user draws to highlight)
    initHighlighter(l3ContainerEl);

    // Start timer
    Audio.startBGM2();
    G.interval = setInterval(() => {
        if (!G.l3Active) return;
        G.l3Timer--;
        updateHUDLevel3();
        if (G.l3Timer <= 10 && G.l3Timer > 0) Audio.sfx.timerWarning();
        if (G.l3Timer <= 0) endLevel3(false);
    }, 1000);
}

// --- Highlighter drawing support ---
let hlCanvas = null;
let hlCtx = null;
let drawing = false;
let strokePoints = [];

function initHighlighter(container) {
    // remove old canvas if present
    const existing = container.querySelector('.highlighter-canvas');
    if (existing) existing.remove();

    const canvas = document.createElement('canvas');
    canvas.className = 'highlighter-canvas';
    canvas.width = container.clientWidth;
    canvas.height = container.clientHeight;
    canvas.style.width = container.clientWidth + 'px';
    canvas.style.height = container.clientHeight + 'px';
    canvas.style.position = 'absolute';
    canvas.style.left = 0;
    canvas.style.top = 0;
    canvas.style.zIndex = 5;
    canvas.style.pointerEvents = 'auto';

    // position relative container
    container.style.position = 'relative';
    container.appendChild(canvas);

    hlCanvas = canvas;
    hlCtx = canvas.getContext('2d');
    hlCtx.lineJoin = 'round';
    hlCtx.lineCap = 'round';
    hlCtx.lineWidth = 36;
    hlCtx.strokeStyle = 'rgba(255,236,100,0.55)';

    canvas.addEventListener('mousedown', startStroke);
    window.addEventListener('mousemove', moveStroke);
    window.addEventListener('mouseup', endStroke);

    // touch support
    canvas.addEventListener('touchstart', e => { e.preventDefault(); startStroke(e.touches[0]); });
    canvas.addEventListener('touchmove', e => { e.preventDefault(); moveStroke(e.touches[0]); });
    canvas.addEventListener('touchend', e => { e.preventDefault(); endStroke(e.changedTouches[0]); });

    // resize handling
    window.addEventListener('resize', () => {
        if (!hlCanvas) return;
        const w = container.clientWidth; const h = container.clientHeight;
        // preserve existing drawing by clearing (it's ephemeral)
        hlCanvas.width = w; hlCanvas.height = h;
        hlCanvas.style.width = w + 'px'; hlCanvas.style.height = h + 'px';
        hlCtx.lineWidth = 36;
    });
}

function getCanvasPoint(e) {
    const rect = hlCanvas.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top, clientX: e.clientX, clientY: e.clientY };
}

function startStroke(e) {
    if (!G.l3Active) return;
    drawing = true;
    strokePoints = [];
    const p = getCanvasPoint(e);
    strokePoints.push({ x: p.clientX, y: p.clientY });
    hlCtx.beginPath();
    hlCtx.moveTo(p.x, p.y);
}

function moveStroke(e) {
    if (!drawing || !hlCanvas) return;
    const p = getCanvasPoint(e);
    strokePoints.push({ x: p.clientX, y: p.clientY });
    hlCtx.lineTo(p.x, p.y);
    hlCtx.stroke();
}

function endStroke(e) {
    if (!drawing) return;
    drawing = false;
    // analyze stroke against illegal-term bounding boxes
    const hits = [];
    const terms = Array.from(document.querySelectorAll('.illegal-term'));
    terms.forEach((el, idx) => {
        if (el.classList.contains('found')) return;
        const r = el.getBoundingClientRect();
        // check if any stroke point lies within this rect
        for (const pt of strokePoints) {
            if (pt.x >= r.left && pt.x <= r.right && pt.y >= r.top && pt.y <= r.bottom) {
                hits.push({ el, idx: parseInt(el.getAttribute('data-idx'), 10) });
                break;
            }
        }
    });

    // clear the ephemeral stroke after a short delay
    setTimeout(() => { if (hlCtx) { hlCtx.clearRect(0,0,hlCanvas.width, hlCanvas.height); } }, 400);

    if (hits.length > 0) {
        // mark all hit elements as found
        hits.forEach(h => {
            if (!h.el.classList.contains('found')) {
                h.el.classList.add('found');
                G.l3Found++;
            }
        });
        updateHUDLevel3();
        Audio.sfx.clueFound();
        // show law card for the first hit
        const first = hits[0];
        const term = illegalTerms[first.idx];
        G.l3Active = false;
        $('lc-law').textContent = term.law;
        $('lc-text').textContent = term.consequence;
        $('lc-backdrop').style.display = 'block';
        $('law-card').style.display = 'block';
    } else {
        // wrong stroke
        G.l3Timer = Math.max(0, G.l3Timer - 5);
        Audio.sfx.wrongClick();
        updateHUDLevel3();
        document.body.classList.add('shake');
        const penalty = document.createElement('div');
        penalty.className = 'penalty-text';
        penalty.textContent = '-5s';
        document.body.appendChild(penalty);
        setTimeout(() => penalty.remove(), 1000);
        setTimeout(() => document.body.classList.remove('shake'), 450);
        if (G.l3Timer <= 0) endLevel3(false);
    }
}

// Dismiss law card
$('lc-btn') && $('lc-btn').addEventListener('click', () => {
    $('lc-backdrop').style.display = 'none';
    $('law-card').style.display = 'none';
    // resume
    if (G.l3Found >= G.l3TotalTerms) {
        setTimeout(() => endLevel3(true), 300);
    } else {
        G.l3Active = true;
    }
});

function endLevel3(won) {
    G.l3Active = false;
    clearInterval(G.interval);
    Audio.stopBGM();

    // cleanup highlighter canvas and listeners
    if (l3ContainerEl) {
        const c = l3ContainerEl.querySelector('.highlighter-canvas');
        if (c) {
            // remove listeners attached to window via initHighlighter by removing canvas and resetting
            c.remove();
        }
        l3ContainerEl = null;
    }

    // Prepare result overlay
    if (won) {
        Audio.sfx.levelWin();
        $('result-icon').textContent = '🏆';
        $('result-title').textContent = 'LEVEL 3 COMPLETE!';
        $('result-title').className = 'win';
        $('result-msg').textContent = 'You found all illegal clauses and protected your rights — well done!';
        $('btn-retry').style.display = 'none';
        $('btn-next-level').style.display = 'none';
    } else {
        Audio.sfx.levelLose();
        const missed = G.l3TotalTerms - G.l3Found;
        $('result-icon').textContent = '⚠️';
        $('result-title').textContent = `YOU MISSED ${missed} CLAUSE${missed===1? '':'S'}`;
        $('result-title').className = 'lose';
        $('result-msg').textContent = `You missed ${missed} clause${missed===1? '':'s'}. After moving in, you'll face random negative events related to those missed clauses.`;
        $('btn-retry').textContent = 'TRY AGAIN';
        $('btn-retry').style.display = 'inline-block';
        $('btn-next-level').style.display = 'none';
    }

    $('result-ads-found').textContent = `${G.l3Found} / ${G.l3TotalTerms}`;
    $('result-time').textContent = `${G.l3Timer}s`;
    $('result-money').textContent = `$${G.money.toLocaleString()}`;
    $('result-energy').textContent = G.energy;

    // hide contract UI
    $('contract-wrapper').style.display = 'none';
    $('result-overlay').classList.add('active');
}

// Begin button
$('btn-begin-l3') && $('btn-begin-l3').addEventListener('click', () => {
    Audio.sfx.click();
    $('level3-intro').classList.remove('active');
    startLevel3();
});

// expose for main.js fallback
window.showLevel3Intro = showLevel3Intro;
window.startLevel3 = startLevel3;

