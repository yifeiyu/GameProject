// ==================== DOM SHORTCUTS ====================
const $ = id => document.getElementById(id);

// ==================== HELPERS ====================
function shuffle(a) {
    const b = [...a];
    for (let i = b.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [b[i], b[j]] = [b[j], b[i]];
    }
    return b;
}

function updateHUD() {
    $('hud-money').textContent = `$${G.money.toLocaleString()}`;
    $('hud-energy').textContent = G.energy;
    $('hud-score').textContent = `${G.goodAdsFound} / ${G.required}`;
    $('hud-timer').textContent = G.timer;
    const pct = (G.timer / G.maxTime) * 100;
    $('timer-bar').style.width = pct + '%';
    $('timer-bar').classList.toggle('warning', G.timer <= 5);
}

function updateHUDLevel2() {
    $('hud-money').textContent = `$${G.money.toLocaleString()}`;
    $('hud-energy').textContent = G.energy;
    $('hud-score').textContent = `${G.l2CluesFound} / ${G.l2TotalClues}`;
    $('hud-timer').textContent = G.l2Timer;
    const pct = (G.l2Timer / G.l2MaxTime) * 100;
    $('timer-bar').style.width = pct + '%';
    $('timer-bar').classList.toggle('warning', G.l2Timer <= 10);
}

let toastTimer;
function showToast(text, type) {
    clearTimeout(toastTimer);
    const t = $('toast');
    t.textContent = text;
    t.className = 'toast ' + type;
    requestAnimationFrame(() => t.classList.add('show'));
    toastTimer = setTimeout(() => t.classList.remove('show'), 2800);
}

function showFlash(type) {
    const f = $('flash');
    f.className = 'feedback-flash ' + type;
    setTimeout(() => f.className = 'feedback-flash', 700);
}
