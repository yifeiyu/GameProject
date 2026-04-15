// ==================== LEVEL 5: GARBAGE SORTING ====================
// Sort garbage indoors → bring to curb → trucks collect on schedule
// Global clock: 60s = 1 day, starts Saturday
// Truck schedule: Mon=Kitchen, Tue=Plastic, Wed=Paper, Thu=Non-recyclable, Fri=Hazardous
// Player must place correct category at the door/curb before the truck arrives

try { console.log('[L5] level5.js loaded'); } catch (e) { /* ignore */ }

/* ── Bin categories ─────────────────────────────────────────────────── */
const L5_CATEGORIES = ['kitchen', 'recycle-plastic', 'recycle-paper', 'non-recyclable', 'hazardous'];
const L5_CAT_LABELS = {
    kitchen:           '🍌 Kitchen Waste',
    'recycle-plastic': '🔵 Plastic Recycle',
    'recycle-paper':   '⬛ Paper Recycle',
    'non-recyclable':  '🗑️ Non-Recyclable',
    hazardous:         '☢️ Hazardous',
};
const L5_CAT_COLORS = {
    kitchen:           '#6a994e',
    'recycle-plastic': '#3a86ff',
    'recycle-paper':   '#555555',
    'non-recyclable':  '#8d99ae',
    hazardous:         '#e63946',
};
const L5_CAT_EMOJI = {
    kitchen:           '🟢',
    'recycle-plastic': '🔵',
    'recycle-paper':   '⬛',
    'non-recyclable':  '⚫',
    hazardous:         '🔴',
};

/* ── Day / schedule constants ──────────────────────────────────────── */
const L5_DAYS = ['Saturday', 'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
const L5_DAY_SHORT = ['Sat', 'Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
const L5_SECONDS_PER_DAY = 30;

// Truck schedule: which category each day collects (null = no truck)
const L5_TRUCK_SCHEDULE = {
    0: null,                 // Saturday — no truck (day 0)
    1: null,                 // Sunday — no truck
    2: 'kitchen',            // Monday
    3: 'recycle-plastic',    // Tuesday
    4: 'recycle-paper',      // Wednesday
    5: 'non-recyclable',     // Thursday
    6: 'hazardous',          // Friday
};

// When does the truck arrive? (fraction of day: 0.0–1.0)
const L5_TRUCK_ARRIVE_TIME = 0.5;  // truck arrives at "noon" (30s into the day)
const L5_TRUCK_STAY_SECONDS = 5;   // truck stays 5 real seconds

/* ── Grid layout ────────────────────────────────────────────────────
   16 cols × 14 rows:
   - Row 0: wall (top)
   - Row 1: bins zone
   - Rows 2–8: indoor floor (items scattered)
   - Row 9: bottom wall WITH door gap at center (cols 7-8)
   - Row 10: sidewalk / curb zone (outdoor — player can walk here)
   - Row 11: sidewalk / curb zone (outdoor — items placed here for pickup)
   - Rows 12–13: road (truck drives here, player CANNOT walk)
   - Col 0 & col 15: walls (indoor only, rows 0-9)
   ─────────────────────────────────────────────────────────────────── */

/* ── State ──────────────────────────────────────────────────────────── */
let L5 = {
    active: false,
    cols: 16,
    rows: 14,        // expanded: 10 room + 2 sidewalk + 2 road
    tileSize: 0,
    // Player
    playerR: 7,
    playerC: 7,
    playerDir: 'down',
    carrying: null,       // the garbage item currently carried
    carryingBin: null,    // the bin (container) currently carried
    // Items
    items: [],
    bins: [],
    // Curb items: items placed on curb waiting for truck
    // These are references to items in L5.items that have been moved to the curb
    // Score tracking
    totalItems: 0,
    sortedCount: 0,     // items successfully collected by trucks
    curbCount: 0,       // items currently on the curb
    mistakes: 0,
    // Canvas
    canvas: null,
    ctx: null,
    animFrame: null,
    bounceAnims: [],
    flashTimer: 0,
    flashType: '',
    offsetX: 0,          // pixel offset to center grid on canvas
    offsetY: 0,
    // ── Clock system ──
    dayIndex: 0,         // 0=Saturday .. 6=Friday
    dayTimer: 0,         // seconds elapsed in current day (0 to 60)
    lastFrameTime: 0,    // for delta time
    clockRunning: false,
    totalDaysElapsed: 0,
    weekCount: 0,
    // ── Truck system ──
    truck: {
        active: false,
        category: null,
        color: '#666',
        emoji: '🚛',
        // Position: truck drives on row 12-13, animates from off-screen
        x: -200,              // pixel x position (float, for smooth animation)
        targetX: 0,           // where to stop (center of curb)
        direction: 1,         // 1 = from left, -1 = from right
        state: 'idle',        // 'arriving', 'waiting', 'collecting', 'departing', 'idle'
        waitTimer: 0,         // seconds remaining at curb
        speed: 0,             // pixels per frame
        collected: 0,         // items collected this visit
        honked: false,        // has the truck honked on arrival?
        visitedToday: false,  // true after truck departs — prevents second visit same day
    },
    // Door position
    doorCols: [7, 8],   // the 2-tile door gap in the bottom wall (row 9)
    doorRow: 9,
    // Curb zone
    curbRow: 11,         // row where items must be placed for pickup
    sidewalkRows: [10, 11],
    roadRows: [12, 13],
};

const L5_TILE = { FLOOR: 0, WALL: 1, BIN: 2, DOOR: 3, SIDEWALK: 4, ROAD: 5 };

/* ── Bin placement (row 1, spread across the room) ─────────────────── */
function initBins() {
    const binRow = 1;
    const numBins = L5_CATEGORIES.length;
    const spacing = Math.floor((L5.cols - 2) / numBins);
    const startCol = Math.floor(((L5.cols - 2) - spacing * numBins) / 2) + 1 + Math.floor(spacing / 2);
    L5.bins = L5_CATEGORIES.map((cat, i) => ({
        category: cat,
        r: binRow,
        c: startCol + i * spacing,
        label: L5_CAT_LABELS[cat],
        color: L5_CAT_COLORS[cat],
        emoji: L5_CAT_EMOJI[cat],
        homeR: binRow,                           // original row (for returning to position)
        homeC: startCol + i * spacing,           // original col
        onCurb: false,                           // true when placed at curb
    }));
}

/* ── Scatter items on the floor ────────────────────────────────────── */
function initItems() {
    const items = shuffle([...GARBAGE_ITEMS]);
    L5.totalItems = items.length;
    L5.sortedCount = 0;
    L5.curbCount = 0;
    L5.mistakes = 0;

    // Available floor positions: rows 3–8, cols 1–14
    const positions = [];
    for (let r = 3; r <= 8; r++) {
        for (let c = 1; c <= L5.cols - 2; c++) {
            positions.push({ r, c });
        }
    }
    const shuffledPos = shuffle(positions);

    L5.items = items.map((item, i) => ({
        ...item,
        r: shuffledPos[i % shuffledPos.length].r,
        c: shuffledPos[i % shuffledPos.length].c,
        sorted: false,      // collected by truck
        onCurb: false,      // placed on curb zone
        inBin: false,       // placed in correct bin, waiting for truck
    }));
}

/* ── Clock initialization ──────────────────────────────────────────── */
function initClock() {
    L5.dayIndex = 0;   // Start Saturday
    L5.dayTimer = 0;
    L5.clockRunning = true;
    L5.lastFrameTime = performance.now();
    L5.totalDaysElapsed = 0;
    L5.weekCount = 0;
}

/* ── Truck initialization ──────────────────────────────────────────── */
function resetTruck() {
    // Full reset — called on new day. Clears visitedToday so the truck can come again.
    L5.truck.active = false;
    L5.truck.category = null;
    L5.truck.state = 'idle';
    L5.truck.waitTimer = 0;
    L5.truck.collected = 0;
    L5.truck.honked = false;
    L5.truck.x = -200;
    L5.truck.visitedToday = false;
}

function dismissTruck() {
    // Called after truck departs — marks today's visit as done, no second visit.
    L5.truck.active = false;
    L5.truck.category = null;
    L5.truck.state = 'idle';
    L5.truck.waitTimer = 0;
    L5.truck.collected = 0;
    L5.truck.honked = false;
    L5.truck.x = -200;
    L5.truck.visitedToday = true;   // ← prevents re-triggering this day
}

/* ── Check if a position is the door gap ───────────────────────────── */
function isDoorTile(r, c) {
    return r === L5.doorRow && L5.doorCols.includes(c);
}

/* ── Check if a position is on the sidewalk ────────────────────────── */
function isSidewalkTile(r, c) {
    return L5.sidewalkRows.includes(r) && c >= 0 && c < L5.cols;
}

/* ── Check if a position is on the road (player blocked) ───────────── */
function isRoadTile(r, c) {
    return L5.roadRows.includes(r);
}

/* ── Check if position is the curb drop zone ───────────────────────── */
function isCurbTile(r, c) {
    return r === L5.curbRow;
}

/* ══════════════════════════════════════════════════════════════════════
   PUBLIC API (called by main.js)
   ══════════════════════════════════════════════════════════════════════ */

function showLevel5Intro() {
    if (typeof cleanupLevel5 === 'function') cleanupLevel5();
    if (typeof cleanupLevel4 === 'function') cleanupLevel4();
    if (Audio && typeof Audio.stopBGM === 'function') Audio.stopBGM();

    G.level = 5;
    $('hud-level').textContent = 'LEVEL 5';

    // Update HUD labels
    const rightFirst = document.querySelector('.hud-right .hud-item:first-child');
    if (rightFirst) {
        rightFirst.querySelector('.hud-label').textContent = 'Collected';
        rightFirst.querySelector('.hud-icon').textContent = '🚛';
    }
    const energyItem = document.querySelector('.hud-left .hud-item:nth-child(3)');
    if (energyItem) {
        energyItem.querySelector('.hud-label').textContent = 'Energy';
        energyItem.querySelector('.hud-icon').textContent = '⚡';
    }
    const moneyItem = document.querySelector('.hud-left .hud-item:nth-child(2)');
    if (moneyItem) {
        moneyItem.querySelector('.hud-label').textContent = 'Money';
        moneyItem.querySelector('.hud-icon').textContent = '💰';
    }

    // Hide other level UIs
    ['room-container', 'contract-wrapper', 'desktop-bg', 'l4-wrapper'].forEach(id => {
        const el = $(id);
        if (el) { el.classList.remove('active'); el.style.display = 'none'; }
    });

    // Show timer bar (used for day progress)
    $('timer-bar').parentElement.style.opacity = '1';
    $('hud-timer').textContent = 'Sat';

    $('level5-intro').classList.add('active');
}

function startLevel5() {
    console.log('[L5-START] startLevel5 called');
    L5.active = true;
    L5.carrying = null;
    L5.carryingBin = null;
    L5.playerDir = 'down';
    L5.bounceAnims = [];
    L5.flashTimer = 0;

    initBins();
    initItems();
    initClock();
    resetTruck();

    console.log('[L5-START] items:', L5.items.length, 'bins:', L5.bins.length, 'sample items:', L5.items.slice(0,3).map(it => ({id:it.id, r:it.r, c:it.c})));

    // Place player in center of room
    L5.playerR = 5;
    L5.playerC = Math.floor(L5.cols / 2);
    console.log('[L5-START] player at', L5.playerR, L5.playerC);

    updateHUDLevel5();

    // Show canvas wrapper
    const wrapper = $('l5-wrapper');
    wrapper.style.display = 'flex';

    L5.canvas = $('l5-canvas');
    L5.ctx = L5.canvas.getContext('2d');

    resizeL5Canvas();
    window.addEventListener('keydown', handleL5Key);
    window.addEventListener('resize', onL5Resize);

    L5.canvas.addEventListener('touchstart', handleL5TouchStart, { passive: false });
    L5.canvas.addEventListener('touchend', handleL5TouchEnd, { passive: false });

    L5.lastFrameTime = performance.now();
    if (L5.animFrame) cancelAnimationFrame(L5.animFrame);
    renderL5Loop();

    try { Audio.startBGM(); } catch (e) {}
}

function cleanupLevel5() {
    L5.active = false;
    L5.clockRunning = false;
    L5.carrying = null;
    L5.carryingBin = null;
    if (L5.animFrame) {
        cancelAnimationFrame(L5.animFrame);
        L5.animFrame = null;
    }
    window.removeEventListener('keydown', handleL5Key);
    window.removeEventListener('resize', onL5Resize);
    if (L5.canvas) {
        L5.canvas.removeEventListener('touchstart', handleL5TouchStart);
        L5.canvas.removeEventListener('touchend', handleL5TouchEnd);
    }
    const wrapper = $('l5-wrapper');
    if (wrapper) wrapper.style.display = 'none';
    clearInterval(l5ScheduleInterval);
    l5ScheduleInterval = null;
    const schedOverlay = $('l5-schedule-overlay');
    if (schedOverlay) schedOverlay.classList.remove('active');
    const timerContainer = $('timer-bar')?.parentElement;
    if (timerContainer) timerContainer.style.opacity = '1';
}

/* ══════════════════════════════════════════════════════════════════════
   CLOCK & TRUCK UPDATE (called every frame)
   ══════════════════════════════════════════════════════════════════════ */

function updateL5Clock(now) {
    if (!L5.clockRunning) return;

    const dt = (now - L5.lastFrameTime) / 1000; // seconds
    L5.lastFrameTime = now;

    // Clamp dt to avoid huge jumps if tab was hidden
    const safeDt = Math.min(dt, 0.1);
    L5.dayTimer += safeDt;

    // Day transition
    if (L5.dayTimer >= L5_SECONDS_PER_DAY) {
        L5.dayTimer -= L5_SECONDS_PER_DAY;
        L5.dayIndex = (L5.dayIndex + 1) % 7;
        L5.totalDaysElapsed++;
        if (L5.dayIndex === 0) {
            L5.weekCount++;
            // ── One full week has passed → final settlement ──────────
            L5.active = false;
            L5.clockRunning = false;
            const survived = G.money > 0 && G.energy > 0;
            setTimeout(() => endLevel5(survived), 1000);
            return;
        }

        // New day — reset truck
        resetTruck();

        // Announce new day
        showToast(`📅 Day ${L5.totalDaysElapsed + 1}: ${L5_DAYS[L5.dayIndex]}`, 'info');

        // Check if a truck is scheduled today
        const todayCategory = L5_TRUCK_SCHEDULE[L5.dayIndex];
        if (todayCategory) {
            const label = L5_CAT_LABELS[todayCategory];
            showToast(`🚛 ${label} truck coming today at noon!`, 'info');
        }
    }

    // Truck logic for today
    updateL5Truck(safeDt);

    // Update HUD
    updateHUDLevel5();
}

function updateL5Truck(dt) {
    const todayCategory = L5_TRUCK_SCHEDULE[L5.dayIndex];
    if (!todayCategory) {
        // No truck today — ensure state is idle but don't disturb visitedToday
        if (L5.truck.state !== 'idle') resetTruck();
        return;
    }

    const ts = L5.tileSize || 48;
    const truckW = ts * 4;
    const canvasW = L5.cols * ts;
    const centerX = (canvasW - truckW) / 2;

    const dayFraction = L5.dayTimer / L5_SECONDS_PER_DAY;

    if (L5.truck.state === 'idle') {
        // Check if it's time for the truck to start arriving (only once per day)
        if (!L5.truck.visitedToday && dayFraction >= L5_TRUCK_ARRIVE_TIME) {
            // Start truck arriving
            L5.truck.active = true;
            L5.truck.category = todayCategory;
            L5.truck.color = L5_CAT_COLORS[todayCategory];
            L5.truck.emoji = L5_CAT_EMOJI[todayCategory];
            L5.truck.state = 'arriving';
            L5.truck.collected = 0;
            L5.truck.honked = false;

            // Alternate direction each day
            L5.truck.direction = (L5.dayIndex % 2 === 0) ? 1 : -1;
            L5.truck.x = L5.truck.direction === 1 ? -truckW - 20 : canvasW + 20;
            L5.truck.targetX = centerX;
            L5.truck.speed = (canvasW + truckW) / (1.5 * 60); // arrive in ~1.5 seconds
        }
    }

    if (L5.truck.state === 'arriving') {
        // Move truck toward target
        if (L5.truck.direction === 1) {
            L5.truck.x += L5.truck.speed;
            if (L5.truck.x >= L5.truck.targetX) {
                L5.truck.x = L5.truck.targetX;
                L5.truck.state = 'waiting';
                L5.truck.waitTimer = L5_TRUCK_STAY_SECONDS;
                if (!L5.truck.honked) {
                    L5.truck.honked = true;
                    showToast(`🚛 ${L5_CAT_LABELS[todayCategory]} truck arrived! Collecting in ${L5_TRUCK_STAY_SECONDS}s...`, 'info');
                    try { Audio.sfx.selectGood(); } catch (e) {}
                }
            }
        } else {
            L5.truck.x -= L5.truck.speed;
            if (L5.truck.x <= L5.truck.targetX) {
                L5.truck.x = L5.truck.targetX;
                L5.truck.state = 'waiting';
                L5.truck.waitTimer = L5_TRUCK_STAY_SECONDS;
                if (!L5.truck.honked) {
                    L5.truck.honked = true;
                    showToast(`🚛 ${L5_CAT_LABELS[todayCategory]} truck arrived! Collecting in ${L5_TRUCK_STAY_SECONDS}s...`, 'info');
                    try { Audio.sfx.selectGood(); } catch (e) {}
                }
            }
        }
    }

    if (L5.truck.state === 'waiting') {
        L5.truck.waitTimer -= dt;
        if (L5.truck.waitTimer <= 0) {
            // Time's up — collect matching items from curb
            L5.truck.state = 'collecting';
            l5TruckCollect();
        }
    }

    if (L5.truck.state === 'collecting') {
        // Brief pause then depart
        L5.truck.state = 'departing';
    }

    if (L5.truck.state === 'departing') {
        // Drive off screen
        L5.truck.x += L5.truck.direction * L5.truck.speed * 1.5;
        if (L5.truck.direction === 1 && L5.truck.x > canvasW + 50) {
            dismissTruck();   // mark visited — no second trip today
        } else if (L5.truck.direction === -1 && L5.truck.x < -ts * 4 - 50) {
            dismissTruck();   // mark visited — no second trip today
        }
    }
}

/* ── Truck collects — three-outcome judgment system ─────────────────
   Called the moment the truck's wait timer expires (truck drives away).

   Situation A (SUCCESS):
     A bin of the correct category is on the curb.
     → All items inside that bin are collected (sorted++).
     → The bin is returned indoors to its original slot.
     → Any items of that category still indoors (not in the bin) cost money-3 each.

   Situation B (WRONG BIN):
     There IS a bin on the curb, but it's the wrong category.
     → Big penalty: energy-3, money-50.
     → The wrong bin stays on the curb (player must bring it back).

   Situation C (MISSED):
     No bin on the curb at all, but there are unsorted items of this
     category still in the house.
     → Big penalty: energy-3, money-50.
──────────────────────────────────────────────────────────────────── */
function l5TruckCollect() {
    const cat = L5.truck.category;
    const catLabel = L5_CAT_LABELS[cat].split(' ').slice(1).join(' ');

    // Find the bin currently placed on the curb (if any)
    const curbBin = L5.bins.find(b => b.onCurb);

    // ── SITUATION B: Wrong bin on curb ───────────────────────────────
    if (curbBin && curbBin.category !== cat) {
        // Return the wrong bin's items back to being inBin
        for (const it of L5.items) {
            if (!it.sorted && it.onCurb && it.category === curbBin.category) {
                it.onCurb = false;
                it.inBin = true;
                it.r = curbBin.r;
                it.c = curbBin.c;
            }
        }
        // Leave the wrong bin on the curb — player must retrieve it
        curbBin.onCurb = true;

        G.energy = Math.max(0, G.energy - 3);
        G.money  = Math.max(0, G.money  - 50);
        L5.mistakes++;
        L5.flashType = 'bad';
        L5.flashTimer = 30;

        const wrongLabel = L5_CAT_LABELS[curbBin.category].split(' ').slice(1).join(' ');
        showToast(
            `🚛❌ Wrong bin! ${curbBin.emoji} ${wrongLabel} bin put out for ${catLabel} truck!  Energy -3 · Money -$50`,
            'bad'
        );
        try { Audio.sfx.selectBad(); } catch (e) {}

        L5.curbCount = L5.items.filter(it => it.onCurb && !it.sorted).length;
        updateHUDLevel5();

        if (G.energy <= 0 || G.money <= 0) {
            L5.active = false; L5.clockRunning = false;
            setTimeout(() => endLevel5(false), 800);
        }
        return;
    }

    // ── SITUATION A: Correct bin on curb ─────────────────────────────
    if (curbBin && curbBin.category === cat) {
        let collected = 0;

        // Collect items that were moved to curb from this bin
        for (const it of L5.items) {
            if (!it.sorted && it.onCurb && it.category === cat) {
                it.sorted = true;
                it.onCurb = false;
                collected++;
                L5.sortedCount++;
            }
        }
        // Also collect any items still flagged inBin for this category
        for (const it of L5.items) {
            if (!it.sorted && it.inBin && it.category === cat) {
                it.sorted = true;
                it.inBin = false;
                collected++;
                L5.sortedCount++;
            }
        }

        // Return the bin indoors (restore to its home position)
        const homeBin = L5.bins.find(b => b === curbBin);
        if (homeBin) {
            homeBin.onCurb = false;
            homeBin.r = homeBin.homeR;
            homeBin.c = homeBin.homeC;
        }

        // Items of this category still on the floor (not sorted, not in bin)
        const leftover = L5.items.filter(it => !it.sorted && !it.inBin && it.category === cat);
        const penaltyMoney = leftover.length * 3;
        if (penaltyMoney > 0) {
            G.money = Math.max(0, G.money - penaltyMoney);
        }

        L5.truck.collected = collected;
        L5.flashType = 'good';
        L5.flashTimer = 25;

        let msg = `🚛✅ ${L5_CAT_LABELS[cat]} collected! ${collected} item(s) taken away.`;
        if (penaltyMoney > 0) {
            msg += `  ⚠️ ${leftover.length} unsorted item(s) left — Money -$${penaltyMoney}`;
        }
        showToast(msg, 'good');
        try { Audio.sfx.selectGood(); } catch (e) {}

        L5.curbCount = L5.items.filter(it => it.onCurb && !it.sorted).length;
        updateHUDLevel5();

        // Check win
        if (L5.sortedCount >= L5.totalItems) {
            L5.active = false; L5.clockRunning = false;
            setTimeout(() => endLevel5(true), 1000);
        }
        return;
    }

    // ── SITUATION C: No bin on curb ───────────────────────────────────
    // Check if there are any unsorted items of this category in the house
    const unsortedInHouse = L5.items.filter(
        it => !it.sorted && it.category === cat
    );

    if (unsortedInHouse.length > 0) {
        // Missed the truck — big penalty
        G.energy = Math.max(0, G.energy - 3);
        G.money  = Math.max(0, G.money  - 50);
        L5.mistakes++;
        L5.flashType = 'bad';
        L5.flashTimer = 30;

        showToast(
            `🚛❌ Missed! ${catLabel} truck left with no bin on curb! ${unsortedInHouse.length} item(s) remain.  Energy -3 · Money -$50`,
            'bad'
        );
        try { Audio.sfx.selectBad(); } catch (e) {}

        updateHUDLevel5();

        if (G.energy <= 0 || G.money <= 0) {
            L5.active = false; L5.clockRunning = false;
            setTimeout(() => endLevel5(false), 800);
        }
    } else {
        // No unsorted items of that category — already all gone, fine
        showToast(`🚛 ${L5_CAT_LABELS[cat]} truck passed — all items already collected. ✅`, 'good');
    }

    L5.curbCount = L5.items.filter(it => it.onCurb && !it.sorted).length;
    updateHUDLevel5();

    // All items sorted? Show a hint but don't end early — week must finish
    if (L5.sortedCount >= L5.totalItems) {
        showToast('♻️ All items sorted! Keep up the good work until the week ends!', 'good');
    }
}

/* ══════════════════════════════════════════════════════════════════════
   CANVAS RENDERING
   ══════════════════════════════════════════════════════════════════════ */

function resizeL5Canvas() {
    const wrapper = $('l5-wrapper');
    if (!wrapper || !L5.canvas) return;
    const wW = wrapper.clientWidth;
    const wH = wrapper.clientHeight;

    // tileSize = largest integer that fits cols × rows inside the wrapper
    const cellW = Math.floor(wW / L5.cols);
    const cellH = Math.floor(wH / L5.rows);
    L5.tileSize = Math.max(Math.min(cellW, cellH), 28);

    // Canvas = full wrapper size; grid will be centered with an offset
    L5.canvas.width  = wW;
    L5.canvas.height = wH;
    L5.canvas.style.width  = wW + 'px';
    L5.canvas.style.height = wH + 'px';

    // Pre-compute centering offsets so all draw calls can use them
    L5.offsetX = Math.floor((wW - L5.cols * L5.tileSize) / 2);
    L5.offsetY = Math.floor((wH - L5.rows * L5.tileSize) / 2);
}

function onL5Resize() { resizeL5Canvas(); }

function renderL5Loop(timestamp) {
    if (!L5.active) { console.log('[L5-RENDER] loop stopped, active=false'); return; }

    try {
        const now = timestamp || performance.now();
        updateL5Clock(now);
        drawL5();
    } catch (err) {
        console.error('[L5-RENDER] ERROR in render loop:', err);
    }
    L5.animFrame = requestAnimationFrame(renderL5Loop);
}

function drawL5() {
    const ctx = L5.ctx;
    const ts = L5.tileSize;
    if (!ctx) return;

    // Fill entire canvas with background (covers any margin around the grid)
    ctx.clearRect(0, 0, L5.canvas.width, L5.canvas.height);
    ctx.fillStyle = '#0f1a0f';
    ctx.fillRect(0, 0, L5.canvas.width, L5.canvas.height);

    // Shift origin so the grid is centered on the canvas
    ctx.save();
    ctx.translate(L5.offsetX, L5.offsetY);

    // ── Draw tiles ──
    for (let r = 0; r < L5.rows; r++) {
        for (let c = 0; c < L5.cols; c++) {
            const x = c * ts;
            const y = r * ts;

            if (isRoadTile(r, c)) {
                drawL5Road(ctx, x, y, ts, r, c);
            } else if (isSidewalkTile(r, c)) {
                drawL5Sidewalk(ctx, x, y, ts, r, c);
            } else if (isDoorTile(r, c)) {
                drawL5Door(ctx, x, y, ts);
            } else if (r === 0 || (r === L5.doorRow && !isDoorTile(r, c)) || c === 0 || c === L5.cols - 1) {
                if (r <= L5.doorRow) {
                    drawL5Wall(ctx, x, y, ts);
                }
            } else if (r >= 1 && r <= 8 && c >= 1 && c <= L5.cols - 2) {
                // Indoor floor
                ctx.fillStyle = (r + c) % 2 === 0 ? '#2a2a3a' : '#262636';
                ctx.fillRect(x, y, ts, ts);
            }
        }
    }

    // ── Draw bins ──
    for (const bin of L5.bins) {
        drawL5Bin(ctx, bin, ts);
    }

    // ── Draw items (unsorted, not carried, not in bin) ──
    for (const item of L5.items) {
        if (item.sorted) continue;
        if (item.inBin) continue;    // items inside bins are hidden (shown in bin count)
        if (L5.carrying && L5.carrying.id === item.id) continue;
        drawL5Item(ctx, item, ts);
    }

    // ── Draw bounce animations ──
    const now = Date.now();
    L5.bounceAnims = L5.bounceAnims.filter(a => now < a.endTime);
    for (const anim of L5.bounceAnims) {
        const progress = 1 - (anim.endTime - now) / anim.duration;
        const curR = anim.binR + (anim.itemR - anim.binR) * easeOutBounce(progress);
        const curC = anim.binC + (anim.itemC - anim.binC) * easeOutBounce(progress);
        const x = curC * ts;
        const y = curR * ts;
        const fontSize = Math.floor(ts * 0.55);
        ctx.font = `${fontSize}px serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.globalAlpha = 0.7;
        ctx.fillText(anim.emoji, x + ts / 2, y + ts / 2);
        ctx.globalAlpha = 1.0;
    }

    // ── Draw truck ──
    if (L5.truck.active) {
        drawL5Truck(ctx, ts);
    }

    // ── Draw player ──
    drawL5Player(ctx, L5.playerR, L5.playerC, ts);

    // ── Draw carried item above player ──
    if (L5.carrying) {
        const px = L5.playerC * ts;
        const py = L5.playerR * ts;
        const fontSize = Math.floor(ts * 0.4);
        ctx.font = `${fontSize}px serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(L5.carrying.emoji, px + ts / 2, py - ts * 0.1);
    }

    // ── Draw carried bin above player ──
    if (L5.carryingBin) {
        const px = L5.playerC * ts;
        const py = L5.playerR * ts;
        // Draw a small colored bin box above the player
        const bw = ts * 0.75;
        const bh = ts * 0.6;
        const bx = px + (ts - bw) / 2;
        const by = py - bh - ts * 0.05;
        ctx.fillStyle = L5.carryingBin.color + '99';
        ctx.fillRect(bx, by, bw, bh);
        ctx.strokeStyle = L5.carryingBin.color;
        ctx.lineWidth = 2;
        ctx.strokeRect(bx, by, bw, bh);
        const binFs = Math.floor(bh * 0.65);
        ctx.font = `${binFs}px serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(L5.carryingBin.emoji, px + ts / 2, by + bh / 2);
        // Item count badge
        const cnt = L5.items.filter(it => !it.sorted && it.inBin && it.category === L5.carryingBin.category).length;
        if (cnt > 0) {
            ctx.fillStyle = '#ffe66d';
            ctx.font = `bold ${Math.max(8, Math.floor(ts * 0.2))}px 'Roboto', sans-serif`;
            ctx.fillText(`×${cnt}`, bx + bw - ts * 0.05, by - ts * 0.08);
        }
    }

    // ── Flash feedback overlay (before restore — covers grid only) ──
    if (L5.flashTimer > 0) {
        L5.flashTimer--;
        const maxFlash = L5.flashType === 'bad' ? 30 : 25;
        ctx.globalAlpha = Math.min(1, L5.flashTimer / maxFlash) * 0.8;
        ctx.fillStyle = L5.flashType === 'good' ? 'rgba(80,200,80,0.35)' : 'rgba(255,60,60,0.35)';
        ctx.fillRect(0, 0, L5.cols * L5.tileSize, L5.rows * L5.tileSize);
        ctx.globalAlpha = 1.0;
    }

    // Restore canvas transform (grid offset) before drawing full-width overlays
    ctx.restore();

    // ── Draw day/time HUD on canvas (full-width, no offset) ──
    drawL5DayHUD(ctx, ts);

    // ── Draw bottom bar (full-width, no offset) ──
    drawL5BottomBar(ctx);
}

/* ── Road tiles ─────────────────────────────────────────────────────── */
function drawL5Road(ctx, x, y, ts, r, c) {
    ctx.fillStyle = '#3a3a3a';
    ctx.fillRect(x, y, ts, ts);

    // Road markings (dashed center line on row 12-13 boundary)
    if (r === 12) {
        ctx.fillStyle = '#ffe66d';
        // Dashed line at bottom of row 12
        if (c % 3 === 0) {
            ctx.fillRect(x + ts * 0.1, y + ts - 2, ts * 0.6, 3);
        }
    }
}

/* ── Sidewalk tiles ─────────────────────────────────────────────────── */
function drawL5Sidewalk(ctx, x, y, ts, r, c) {
    ctx.fillStyle = r === L5.curbRow ? '#5a5a4a' : '#6a6a5a';
    ctx.fillRect(x, y, ts, ts);

    // Subtle grid lines on sidewalk
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.lineWidth = 1;
    ctx.strokeRect(x, y, ts, ts);

    // Curb row highlight when truck is waiting
    if (r === L5.curbRow && L5.truck.state === 'waiting') {
        ctx.fillStyle = L5.truck.color + '22';
        ctx.fillRect(x, y, ts, ts);
    }
}

/* ── Door gap ───────────────────────────────────────────────────────── */
function drawL5Door(ctx, x, y, ts) {
    // Draw a door frame
    ctx.fillStyle = '#5a4a3a';
    ctx.fillRect(x, y, ts, ts);

    // Door opening (darker)
    const pad = ts * 0.15;
    ctx.fillStyle = '#3a3a2a';
    ctx.fillRect(x + pad, y, ts - pad * 2, ts);

    // Door mat
    ctx.fillStyle = '#8a7a5a';
    ctx.fillRect(x + pad, y + ts * 0.7, ts - pad * 2, ts * 0.3);

    // Doorknob
    ctx.fillStyle = '#ddb850';
    ctx.beginPath();
    ctx.arc(x + ts * 0.72, y + ts * 0.5, ts * 0.06, 0, Math.PI * 2);
    ctx.fill();
}

function drawL5Wall(ctx, x, y, ts) {
    ctx.fillStyle = '#4a3f2f';
    ctx.fillRect(x, y, ts, ts);
    ctx.strokeStyle = '#3a2f1f';
    ctx.lineWidth = 1;
    const brickH = ts / 3;
    for (let row = 0; row < 3; row++) {
        const by = y + row * brickH;
        const offset = (row % 2 === 0) ? 0 : ts / 2;
        for (let bx = x - ts + offset; bx < x + ts; bx += ts / 2) {
            ctx.strokeRect(
                Math.max(bx, x), by,
                Math.min(bx + ts / 2, x + ts) - Math.max(bx, x), brickH
            );
        }
    }
}

function drawL5Bin(ctx, bin, ts) {
    // Don't draw the bin if the player is currently carrying it
    if (L5.carryingBin && L5.carryingBin === bin) return;

    const x = bin.c * ts;
    const y = bin.r * ts;
    const pad = ts * 0.08;

    // ── Curb highlight: pulsing glow when bin is on curb ────────────
    if (bin.onCurb) {
        const pulse = 0.4 + 0.4 * Math.sin(Date.now() / 200);
        ctx.fillStyle = bin.color + Math.floor(pulse * 80).toString(16).padStart(2, '0');
        ctx.fillRect(x, y, ts, ts);
        ctx.strokeStyle = bin.color;
        ctx.lineWidth = 4;
        ctx.strokeRect(x + 2, y + 2, ts - 4, ts - 4);
    }

    ctx.fillStyle = bin.color + '33';
    ctx.fillRect(x + pad, y + pad, ts - pad * 2, ts - pad * 2);

    ctx.strokeStyle = bin.onCurb ? bin.color : bin.color + 'bb';
    ctx.lineWidth = bin.onCurb ? 4 : 3;
    ctx.strokeRect(x + pad, y + pad, ts - pad * 2, ts - pad * 2);

    const fontSize = Math.floor(ts * 0.4);
    ctx.font = `${fontSize}px serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fff';
    ctx.fillText(bin.emoji, x + ts / 2, y + ts * 0.35);

    const labelFs = Math.max(8, Math.floor(ts * 0.14));
    ctx.font = `bold ${labelFs}px 'Roboto', sans-serif`;
    ctx.fillStyle = bin.onCurb ? '#ffe66d' : bin.color;
    const shortLabel = L5_CAT_LABELS[bin.category].split(' ').slice(1).join(' ');
    ctx.fillText(shortLabel, x + ts / 2, y + ts * 0.72);

    // Count: only items currently inside this bin or on curb (not yet collected)
    const countInBin   = L5.items.filter(it => it.inBin  && !it.sorted && it.category === bin.category).length;
    const countOnCurb  = L5.items.filter(it => it.onCurb && !it.sorted && it.category === bin.category).length;
    const currentCount = countInBin + countOnCurb;   // items physically in/on this bin right now
    const countFs = Math.max(7, Math.floor(ts * 0.13));
    ctx.font = `${countFs}px 'Roboto', sans-serif`;
    ctx.fillStyle = currentCount > 0 ? '#ffe66d' : '#aaa';
    ctx.fillText(`${currentCount}`, x + ts / 2, y + ts * 0.90);

    // "ON CURB" badge
    if (bin.onCurb) {
        const badgeFs = Math.max(7, Math.floor(ts * 0.15));
        ctx.font = `bold ${badgeFs}px 'Roboto', sans-serif`;
        ctx.fillStyle = '#ffe66d';
        ctx.fillText('📤 ON CURB', x + ts / 2, y - ts * 0.12);
    }
}

function drawL5Item(ctx, item, ts) {
    const x = item.c * ts;
    const y = item.r * ts;

    // Highlight curb items
    if (item.onCurb) {
        ctx.fillStyle = 'rgba(255,220,100,0.15)';
        ctx.fillRect(x + 2, y + 2, ts - 4, ts - 4);
    }

    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.2)';
    ctx.beginPath();
    ctx.ellipse(x + ts / 2, y + ts * 0.75, ts * 0.25, ts * 0.08, 0, 0, Math.PI * 2);
    ctx.fill();

    // Emoji
    const fontSize = Math.floor(ts * 0.5);
    ctx.font = `${fontSize}px serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(item.emoji, x + ts / 2, y + ts / 2);

    // Category dot on curb items
    if (item.onCurb) {
        ctx.fillStyle = L5_CAT_COLORS[item.category];
        ctx.beginPath();
        ctx.arc(x + ts * 0.85, y + ts * 0.15, ts * 0.08, 0, Math.PI * 2);
        ctx.fill();
    }
}

function drawL5Player(ctx, r, c, ts) {
    const cx = c * ts + ts / 2;
    const cy = r * ts + ts / 2;
    const size = ts * 0.35;

    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath();
    ctx.ellipse(cx + 2, cy + size * 0.3 + 2, size * 0.7, size * 0.2, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#4a90d9';
    ctx.beginPath();
    ctx.arc(cx, cy + size * 0.1, size * 0.6, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffcc88';
    ctx.beginPath();
    ctx.arc(cx, cy - size * 0.45, size * 0.42, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#222';
    ctx.beginPath();
    ctx.arc(cx - size * 0.15, cy - size * 0.5, size * 0.07, 0, Math.PI * 2);
    ctx.arc(cx + size * 0.15, cy - size * 0.5, size * 0.07, 0, Math.PI * 2);
    ctx.fill();

    if (L5.carrying) {
        ctx.strokeStyle = 'rgba(255,220,100,0.6)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx, cy, size * 0.9, 0, Math.PI * 2);
        ctx.stroke();
    }

    if (L5.carryingBin) {
        ctx.strokeStyle = L5.carryingBin.color + 'cc';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(cx, cy, size * 0.9, 0, Math.PI * 2);
        ctx.stroke();
    }
}

/* ── Truck drawing ─────────────────────────────────────────────────── */
function drawL5Truck(ctx, ts) {
    const truck = L5.truck;
    const truckW = ts * 4;
    const truckH = ts * 1.8;
    const truckY = L5.roadRows[0] * ts + (ts * 2 - truckH) / 2; // centered on road

    ctx.save();

    // Truck body
    ctx.fillStyle = truck.color;
    ctx.fillRect(truck.x, truckY, truckW * 0.65, truckH);

    // Cab (front)
    const cabX = truck.direction === 1 ? truck.x + truckW * 0.65 : truck.x - truckW * 0.35;
    ctx.fillStyle = shadeColor(truck.color, -20);
    ctx.fillRect(truck.direction === 1 ? truck.x + truckW * 0.65 : truck.x, truckY + truckH * 0.2, truckW * 0.35, truckH * 0.8);

    // Windshield
    ctx.fillStyle = 'rgba(180,220,255,0.7)';
    const windX = truck.direction === 1 ? truck.x + truckW * 0.75 : truck.x + truckW * 0.05;
    ctx.fillRect(windX, truckY + truckH * 0.25, truckW * 0.15, truckH * 0.35);

    // Wheels
    ctx.fillStyle = '#222';
    const wheelR = ts * 0.22;
    ctx.beginPath();
    ctx.arc(truck.x + truckW * 0.18, truckY + truckH, wheelR, 0, Math.PI * 2);
    ctx.arc(truck.x + truckW * 0.5, truckY + truckH, wheelR, 0, Math.PI * 2);
    ctx.arc(truck.x + truckW * 0.82, truckY + truckH, wheelR, 0, Math.PI * 2);
    ctx.fill();
    // Hubcaps
    ctx.fillStyle = '#666';
    ctx.beginPath();
    ctx.arc(truck.x + truckW * 0.18, truckY + truckH, wheelR * 0.4, 0, Math.PI * 2);
    ctx.arc(truck.x + truckW * 0.5, truckY + truckH, wheelR * 0.4, 0, Math.PI * 2);
    ctx.arc(truck.x + truckW * 0.82, truckY + truckH, wheelR * 0.4, 0, Math.PI * 2);
    ctx.fill();

    // Category emoji on side
    const emojiFs = Math.floor(truckH * 0.45);
    ctx.font = `${emojiFs}px serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(truck.emoji, truck.x + truckW * 0.32, truckY + truckH * 0.5);

    // "COLLECTING" indicator when waiting
    if (truck.state === 'waiting') {
        const indicatorFs = Math.max(10, Math.floor(ts * 0.28));
        ctx.font = `bold ${indicatorFs}px 'Roboto', sans-serif`;
        ctx.fillStyle = '#ffe66d';
        ctx.textAlign = 'center';
        const secs = Math.ceil(truck.waitTimer);
        ctx.fillText(`⏱ ${secs}s`, truck.x + truckW / 2, truckY - ts * 0.2);
    }

    ctx.restore();
}

/* ── Day/Time HUD on canvas ────────────────────────────────────────── */
function drawL5DayHUD(ctx, ts) {
    const cw = L5.canvas.width;
    const hudH = Math.max(26, ts * 0.6);
    const hudW = Math.max(180, ts * 5);
    const hudX = cw - hudW - 8;
    const hudY = 4;

    // Background
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.beginPath();
    if (ctx.roundRect) {
        ctx.roundRect(hudX, hudY, hudW, hudH, 6);
    } else {
        ctx.rect(hudX, hudY, hudW, hudH);
    }
    ctx.fill();

    const fs = Math.max(10, Math.floor(hudH * 0.48));
    ctx.font = `bold ${fs}px 'Roboto', sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Day name
    const dayName = L5_DAYS[L5.dayIndex];
    const todayCat = L5_TRUCK_SCHEDULE[L5.dayIndex];
    const dayColor = todayCat ? L5_CAT_COLORS[todayCat] : '#aaa';
    ctx.fillStyle = dayColor;
    ctx.textAlign = 'left';
    ctx.fillText(`📅 ${dayName}`, hudX + 8, hudY + hudH / 2);

    // Time bar (progress through day)
    const barX = hudX + hudW * 0.55;
    const barW = hudW * 0.38;
    const barH = hudH * 0.3;
    const barY = hudY + (hudH - barH) / 2;
    ctx.fillStyle = 'rgba(255,255,255,0.15)';
    ctx.fillRect(barX, barY, barW, barH);

    const progress = L5.dayTimer / L5_SECONDS_PER_DAY;
    ctx.fillStyle = dayColor;
    ctx.fillRect(barX, barY, barW * progress, barH);

    // Truck arrival marker on bar
    if (todayCat) {
        const markerX = barX + barW * L5_TRUCK_ARRIVE_TIME;
        ctx.fillStyle = '#ffe66d';
        ctx.fillRect(markerX - 1, barY - 2, 3, barH + 4);
        // Tiny truck icon
        const miniFs = Math.max(8, Math.floor(hudH * 0.35));
        ctx.font = `${miniFs}px serif`;
        ctx.textAlign = 'center';
        ctx.fillText('🚛', markerX, barY - miniFs * 0.5);
    }
}

function drawL5BottomBar(ctx) {
    const cw = L5.canvas.width;
    const ch = L5.canvas.height;
    const barH = Math.max(32, L5.tileSize * 0.6);

    ctx.fillStyle = 'rgba(0,0,0,0.65)';
    ctx.fillRect(0, ch - barH, cw, barH);

    const fs = Math.floor(barH * 0.46);
    ctx.font = `${fs}px 'Roboto', sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const todayCat  = L5_TRUCK_SCHEDULE[L5.dayIndex];
    const curbBin   = L5.bins.find(b => b.onCurb);
    const truckState = L5.truck.state;

    if (L5.carrying) {
        // ── Carrying a garbage item ──
        ctx.fillStyle = '#ffe66d';
        ctx.fillText(`Carrying: ${L5.carrying.emoji} ${L5.carrying.name}`, cw * 0.3, ch - barH / 2);
        ctx.fillStyle = 'rgba(255,255,255,0.5)';
        ctx.fillText('Space on bin = sort  |  Go to curb & Space = put in bin', cw * 0.75, ch - barH / 2);

    } else if (L5.carryingBin) {
        // ── Carrying a bin ──
        const cnt = L5.items.filter(it => !it.sorted && it.inBin && it.category === L5.carryingBin.category).length;
        ctx.fillStyle = L5.carryingBin.color;
        ctx.fillText(`Carrying: ${L5.carryingBin.emoji} ${L5.carryingBin.label} (${cnt} item${cnt !== 1 ? 's' : ''} inside)`, cw * 0.35, ch - barH / 2);
        ctx.fillStyle = 'rgba(255,255,255,0.5)';
        ctx.fillText('Walk outside & Space on curb to place  |  Space indoors = put back', cw * 0.78, ch - barH / 2);

    } else if (todayCat && truckState === 'waiting') {
        // ── Truck waiting at curb ──
        const secs = Math.ceil(L5.truck.waitTimer);
        const binOk  = curbBin && curbBin.category === todayCat;
        const binWrong = curbBin && curbBin.category !== todayCat;
        if (binOk) {
            ctx.fillStyle = '#80ff80';
            ctx.fillText(`✅ ${L5_CAT_LABELS[todayCat]} bin is out! Truck collects in ${secs}s`, cw / 2, ch - barH / 2);
        } else if (binWrong) {
            ctx.fillStyle = '#ff8080';
            ctx.fillText(`❌ WRONG BIN on curb! Swap now! Truck collects in ${secs}s`, cw / 2, ch - barH / 2);
        } else {
            ctx.fillStyle = '#ffcc00';
            ctx.fillText(`⚠️ No bin on curb! Grab ${L5_CAT_LABELS[todayCat]} bin & run! ${secs}s left!`, cw / 2, ch - barH / 2);
        }

    } else if (todayCat && truckState === 'idle' && L5.dayTimer < L5_SECONDS_PER_DAY * L5_TRUCK_ARRIVE_TIME) {
        // ── Truck coming today ──
        const secsLeft = Math.ceil(L5_SECONDS_PER_DAY * L5_TRUCK_ARRIVE_TIME - L5.dayTimer);
        const binOk = curbBin && curbBin.category === todayCat;
        if (binOk) {
            ctx.fillStyle = '#80ff80';
            ctx.fillText(`✅ ${L5_CAT_LABELS[todayCat]} bin ready on curb.  Truck in ${secsLeft}s`, cw / 2, ch - barH / 2);
        } else {
            ctx.fillStyle = 'rgba(255,255,255,0.55)';
            ctx.fillText(`🚛 ${L5_CAT_LABELS[todayCat]} truck in ${secsLeft}s — sort & bring ${L5_CAT_EMOJI[todayCat]} bin to curb!`, cw / 2, ch - barH / 2);
        }

    } else if (todayCat && (truckState === 'arriving' || truckState === 'departing' || truckState === 'collecting')) {
        // ── Truck in transit ──
        const binOk = curbBin && curbBin.category === todayCat;
        ctx.fillStyle = binOk ? '#80ff80' : '#ffcc00';
        ctx.fillText(
            binOk
                ? `🚛 ${L5_CAT_LABELS[todayCat]} bin out — truck collecting!`
                : `🚛 Truck arriving — quick! Get the ${L5_CAT_LABELS[todayCat]} bin outside!`,
            cw / 2, ch - barH / 2
        );

    } else {
        // ── Default hint ──
        ctx.fillStyle = 'rgba(255,255,255,0.4)';
        if (!todayCat) {
            ctx.fillText('No truck today — sort trash into the indoor bins!', cw / 2, ch - barH / 2);
        } else {
            ctx.fillText('Pick up trash → sort into bins  |  Bring the right bin outside for trucks', cw / 2, ch - barH / 2);
        }
    }
}

/* ══════════════════════════════════════════════════════════════════════
   MOVEMENT & INTERACTION
   ══════════════════════════════════════════════════════════════════════ */

function l5TryMove(dr, dc) {
    if (!L5.active) return;

    if (dr < 0) L5.playerDir = 'up';
    else if (dr > 0) L5.playerDir = 'down';
    else if (dc < 0) L5.playerDir = 'left';
    else if (dc > 0) L5.playerDir = 'right';

    const nr = L5.playerR + dr;
    const nc = L5.playerC + dc;

    // Boundary check
    if (nr < 0 || nr >= L5.rows || nc < 0 || nc >= L5.cols) return;

    // Road — cannot walk on road
    if (isRoadTile(nr, nc)) return;

    // Indoor walls
    if (nr === 0) return; // top wall
    if (nr === L5.doorRow && !isDoorTile(nr, nc)) {
        // Bottom wall, but not the door → blocked
        if (nc === 0 || nc === L5.cols - 1) return;
        return;
    }
    // Side walls (only for indoor rows 0-9)
    if (nr <= L5.doorRow && (nc === 0 || nc === L5.cols - 1)) return;

    L5.playerR = nr;
    L5.playerC = nc;
    try { Audio.sfx.click(); } catch (e) {}
}

function l5Interact() {
    console.log('[L5-INTERACT] active=', L5.active, 'carrying=', L5.carrying, 'carryingBin=', L5.carryingBin, 'pos=', L5.playerR, L5.playerC);
    if (!L5.active) return;

    if (L5.carrying) {
        // ── Dropping a garbage item ──

        // 1) Drop into a bin (indoor)
        const bin = L5.bins.find(b => b.r === L5.playerR && b.c === L5.playerC);
        if (bin) {
            if (L5.carrying.category === bin.category) {
                // Correct bin — item goes INTO the bin, marked as inBin
                const item = L5.items.find(it => it.id === L5.carrying.id);
                if (item) {
                    item.inBin = true;
                    item.r = bin.r;
                    item.c = bin.c;
                }
                L5.flashType = 'good';
                L5.flashTimer = 15;
                showToast(`✅ Correct! ${L5.carrying.emoji} ${L5.carrying.name} → ${bin.label}`, 'good');
                try { Audio.sfx.selectGood(); } catch (e) {}
                L5.carrying = null;
                updateHUDLevel5();
            } else {
                // Wrong bin — energy -1, item bounces back to original position
                L5.mistakes++;
                G.energy = Math.max(0, G.energy - 1);
                L5.flashType = 'bad';
                L5.flashTimer = 15;

                L5.bounceAnims.push({
                    emoji: L5.carrying.emoji,
                    binR: bin.r,
                    binC: bin.c,
                    itemR: L5.carrying.r,
                    itemC: L5.carrying.c,
                    duration: 500,
                    endTime: Date.now() + 500,
                });

                showToast(`❌ Wrong! ${L5.carrying.emoji} ${L5.carrying.name} is NOT ${bin.label}! Energy -1`, 'bad');
                try { Audio.sfx.selectBad(); } catch (e) {}
                L5.carrying = null;
                updateHUDLevel5();

                if (G.energy <= 0 || G.money <= 0) {
                    L5.active = false;
                    L5.clockRunning = false;
                    setTimeout(() => endLevel5(false), 800);
                }
            }
            return;
        }

        // 2) Drop on curb zone → place for truck pickup
        if (isCurbTile(L5.playerR, L5.playerC)) {
            const item = L5.items.find(it => it.id === L5.carrying.id);
            if (item) {
                item.r = L5.playerR;
                item.c = L5.playerC;
                item.onCurb = true;
                L5.curbCount++;
            }
            const catLabel = L5_CAT_LABELS[L5.carrying.category].split(' ').slice(1).join(' ');
            showToast(`📦 Placed ${L5.carrying.emoji} ${L5.carrying.name} on curb (${catLabel})`, 'info');
            try { Audio.sfx.click(); } catch (e) {}
            L5.carrying = null;
            return;
        }

        // 2b) On door or sidewalk (non-curb) — hint, don't drop
        if (isDoorTile(L5.playerR, L5.playerC) || (isSidewalkTile(L5.playerR, L5.playerC) && !isCurbTile(L5.playerR, L5.playerC))) {
            showToast(`🚶 Keep going to the curb (bottom row) to place ${L5.carrying.emoji}!`, 'info');
            return;
        }

        // 3) Drop on indoor floor
        const item = L5.items.find(it => it.id === L5.carrying.id);
        if (item) {
            item.r = L5.playerR;
            item.c = L5.playerC;
            item.onCurb = false;
        }
        L5.carrying = null;
        showToast('📦 Dropped item on the floor', 'info');
        try { Audio.sfx.dismiss(); } catch (e) {}

    } else if (L5.carryingBin) {
        // ── Dropping a bin ──

        // 1) Place bin on curb → mark all items in that bin as onCurb
        if (isCurbTile(L5.playerR, L5.playerC)) {
            const bin = L5.carryingBin;
            // Find a free curb column for the bin
            const curbC = Math.max(1, Math.min(L5.cols - 2, L5.playerC));
            bin.r = L5.playerR;
            bin.c = curbC;
            bin.onCurb = true;

            // Move all inBin items for this bin to the curb
            let movedCount = 0;
            for (const it of L5.items) {
                if (!it.sorted && it.inBin && it.category === bin.category) {
                    it.inBin = false;
                    it.onCurb = true;
                    it.r = L5.playerR;
                    it.c = curbC;
                    L5.curbCount++;
                    movedCount++;
                }
            }
            const catLabel = L5_CAT_LABELS[bin.category].split(' ').slice(1).join(' ');
            if (movedCount > 0) {
                showToast(`🗑️ Placed ${bin.label} bin on curb with ${movedCount} item(s)! Truck will collect them.`, 'good');
            } else {
                showToast(`🗑️ Placed ${bin.label} bin on curb (empty). Truck collects matching items from curb!`, 'info');
            }
            try { Audio.sfx.click(); } catch (e) {}
            L5.carryingBin = null;
            return;
        }

        // 2) Door or sidewalk (non-curb) — hint
        if (isDoorTile(L5.playerR, L5.playerC) || (isSidewalkTile(L5.playerR, L5.playerC) && !isCurbTile(L5.playerR, L5.playerC))) {
            showToast(`🚶 Keep going to the curb (bottom row) to place the ${L5.carryingBin.label} bin!`, 'info');
            return;
        }

        // 3) Put bin back indoors — snap it back to its home position
        const bin = L5.carryingBin;
        bin.r = bin.homeR;
        bin.c = bin.homeC;
        bin.onCurb = false;
        L5.carryingBin = null;
        showToast(`🗑️ Put the ${bin.label} bin back to its spot.`, 'info');
        try { Audio.sfx.dismiss(); } catch (e) {}

    } else {
        // ── Picking up an item or a bin ──
        console.log('[L5-PICKUP] Looking for item/bin at', L5.playerR, L5.playerC, 'items:', L5.items.length);

        // First, try picking up a garbage item (exact tile, then adjacent)
        console.log('[L5-PICKUP] Items near player:', L5.items.filter(it => Math.abs(it.r - L5.playerR) + Math.abs(it.c - L5.playerC) <= 2).map(it => ({id:it.id, r:it.r, c:it.c, sorted:it.sorted, inBin:it.inBin})));
        let item = L5.items.find(it => !it.sorted && !it.inBin && it.r === L5.playerR && it.c === L5.playerC);
        if (item) {
            L5.carrying = item;
            if (item.onCurb) {
                item.onCurb = false;
                L5.curbCount = Math.max(0, L5.curbCount - 1);
            }
            showToast(`🤏 Picked up ${item.emoji} ${item.name}`, 'info');
            try { Audio.sfx.click(); } catch (e) {}
            return;
        }

        // Try picking up a BIN (exact tile, then adjacent)
        // Bins that are not already being carried
        let targetBin = L5.bins.find(b => b.r === L5.playerR && b.c === L5.playerC);
        if (targetBin) {
            const itemsInBin = L5.items.filter(it => !it.sorted && it.inBin && it.category === targetBin.category).length;
            L5.carryingBin = targetBin;
            if (targetBin.onCurb) {
                targetBin.onCurb = false; // pick it back up from curb
                L5.curbCount = L5.items.filter(it => it.onCurb && !it.sorted).length;
                showToast(`🗑️ Picked up ${targetBin.label} bin from curb. Take it back inside or re-place it.`, 'info');
            } else {
                showToast(`🗑️ Picked up ${targetBin.label} bin (${itemsInBin} item${itemsInBin !== 1 ? 's' : ''} inside). Bring to curb!`, 'good');
            }
            try { Audio.sfx.click(); } catch (e) {}
            return;
        }

        // Check adjacent for items
        const adjacent = L5.items.find(it => !it.sorted && !it.inBin &&
            Math.abs(it.r - L5.playerR) + Math.abs(it.c - L5.playerC) === 1);
        if (adjacent) {
            L5.carrying = adjacent;
            if (adjacent.onCurb) {
                adjacent.onCurb = false;
                L5.curbCount = Math.max(0, L5.curbCount - 1);
            }
            showToast(`🤏 Picked up ${adjacent.emoji} ${adjacent.name}`, 'info');
            try { Audio.sfx.click(); } catch (e) {}
            return;
        }

        // Check adjacent for bins
        const adjacentBin = L5.bins.find(b =>
            Math.abs(b.r - L5.playerR) + Math.abs(b.c - L5.playerC) === 1);
        if (adjacentBin) {
            const itemsInBin = L5.items.filter(it => !it.sorted && it.inBin && it.category === adjacentBin.category).length;
            L5.carryingBin = adjacentBin;
            if (adjacentBin.onCurb) {
                adjacentBin.onCurb = false;
                L5.curbCount = L5.items.filter(it => it.onCurb && !it.sorted).length;
                showToast(`🗑️ Picked up ${adjacentBin.label} bin from curb. Take it back inside or re-place it.`, 'info');
            } else {
                showToast(`🗑️ Picked up ${adjacentBin.label} bin (${itemsInBin} item${itemsInBin !== 1 ? 's' : ''} inside). Bring to curb!`, 'good');
            }
            try { Audio.sfx.click(); } catch (e) {}
            return;
        }

        showToast('Nothing to pick up here. Walk closer to an item or a bin!', 'info');
    }
}

/* ── Easing function for bounce ──────────────────────────────────── */
function easeOutBounce(t) {
    if (t < 1 / 2.75) {
        return 7.5625 * t * t;
    } else if (t < 2 / 2.75) {
        t -= 1.5 / 2.75;
        return 7.5625 * t * t + 0.75;
    } else if (t < 2.5 / 2.75) {
        t -= 2.25 / 2.75;
        return 7.5625 * t * t + 0.9375;
    } else {
        t -= 2.625 / 2.75;
        return 7.5625 * t * t + 0.984375;
    }
}

/* ── Color helper ──────────────────────────────────────────────────── */
function shadeColor(color, percent) {
    let num = parseInt(color.replace('#', ''), 16);
    let r = Math.min(255, Math.max(0, (num >> 16) + percent));
    let g = Math.min(255, Math.max(0, ((num >> 8) & 0x00FF) + percent));
    let b = Math.min(255, Math.max(0, (num & 0x0000FF) + percent));
    return '#' + (0x1000000 + r * 0x10000 + g * 0x100 + b).toString(16).slice(1);
}

/* ══════════════════════════════════════════════════════════════════════
   INPUT HANDLING
   ══════════════════════════════════════════════════════════════════════ */

function handleL5Key(e) {
    console.log('[L5-KEY]', e.key, 'active=', L5.active);
    if (!L5.active) return;

    switch (e.key) {
        case 'ArrowUp':    case 'w': case 'W': e.preventDefault(); l5TryMove(-1,  0); break;
        case 'ArrowDown':  case 's': case 'S': e.preventDefault(); l5TryMove( 1,  0); break;
        case 'ArrowLeft':  case 'a': case 'A': e.preventDefault(); l5TryMove( 0, -1); break;
        case 'ArrowRight': case 'd': case 'D': e.preventDefault(); l5TryMove( 0,  1); break;
        case ' ':
            e.preventDefault();
            l5Interact();
            break;
    }
}

let l5TouchStartX = 0, l5TouchStartY = 0;

function handleL5TouchStart(e) {
    e.preventDefault();
    const t = e.touches[0];
    l5TouchStartX = t.clientX;
    l5TouchStartY = t.clientY;
}

function handleL5TouchEnd(e) {
    e.preventDefault();
    if (!e.changedTouches.length) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - l5TouchStartX;
    const dy = t.clientY - l5TouchStartY;
    const absDx = Math.abs(dx);
    const absDy = Math.abs(dy);

    if (Math.max(absDx, absDy) < 15) {
        l5Interact();
        return;
    }

    if (absDx > absDy) {
        l5TryMove(0, dx > 0 ? 1 : -1);
    } else {
        l5TryMove(dy > 0 ? 1 : -1, 0);
    }
}

/* ══════════════════════════════════════════════════════════════════════
   HUD UPDATE
   ══════════════════════════════════════════════════════════════════════ */

function updateHUDLevel5() {
    $('hud-score').textContent = `${L5.sortedCount} / ${L5.totalItems}`;

    // Timer → show current day
    const dayStr = L5_DAY_SHORT[L5.dayIndex];
    const secsLeft = Math.ceil(L5_SECONDS_PER_DAY - L5.dayTimer);
    $('hud-timer').textContent = `${dayStr} ${secsLeft}s`;

    // Timer bar → day progress
    const progress = L5.dayTimer / L5_SECONDS_PER_DAY;
    $('timer-bar').style.width = `${(1 - progress) * 100}%`;

    $('hud-money').textContent = `$${G.money.toLocaleString()}`;
    $('hud-energy').textContent = `${G.energy}`;
}

/* ══════════════════════════════════════════════════════════════════════
   LEVEL END
   ══════════════════════════════════════════════════════════════════════ */

function endLevel5(won) {
    L5.active = false;
    L5.clockRunning = false;
    if (L5.animFrame) {
        cancelAnimationFrame(L5.animFrame);
        L5.animFrame = null;
    }
    try { Audio.stopBGM(); } catch (e) {}

    if (won) {
        try { Audio.sfx.levelWin(); } catch (e) {}
    } else {
        try { Audio.sfx.levelLose(); } catch (e) {}
    }

    setTimeout(() => {
        if (won) {
            $('result-icon').textContent = '�';
            $('result-title').textContent = '恭喜你，安家成功！';
            $('result-title').className = 'win';
            $('result-msg').textContent = `太棒了！所有 ${L5.totalItems} 件垃圾都已在 ${L5.totalDaysElapsed + 1} 天内分类完成。你已正式在 Ottawa 落户！🍁`;

            $('btn-retry').style.display = 'none';
            $('btn-next-level').textContent = '🏡 查看结局 ➜';
            $('btn-next-level').style.display = 'inline-block';
            $('btn-next-level').onclick = () => {
                $('result-overlay').classList.remove('active');
                showEnding();
            };
        } else {
            $('result-icon').textContent = '😵';
            $('result-title').textContent = 'NO ENERGY!';
            $('result-title').className = 'lose';
            $('result-msg').textContent = 'Too many wrong sorts drained all your energy! Study the categories and try again.';

            $('btn-retry').textContent = '🔄 TRY AGAIN';
            $('btn-retry').style.display = 'inline-block';
            $('btn-next-level').style.display = 'none';
        }

        $('result-ads-found').textContent = `${L5.sortedCount} / ${L5.totalItems}`;
        $('result-time').textContent = `${L5.totalDaysElapsed + 1} days`;
        $('result-money').textContent = `$${G.money.toLocaleString()}`;
        $('result-energy').textContent = `${G.energy}`;

        const statLabels = document.querySelectorAll('#result-overlay .stat-label');
        if (statLabels.length >= 4) {
            statLabels[0].textContent = 'Collected';
            statLabels[1].textContent = 'Days';
            statLabels[2].textContent = 'Money';
            statLabels[3].textContent = 'Energy';
        }

        $('result-overlay').classList.add('active');
    }, 500);
}

/* ══════════════════════════════════════════════════════════════════════
   SCHEDULE SCREEN (shown for 5 seconds before game starts)
   ══════════════════════════════════════════════════════════════════════ */

let l5ScheduleInterval = null;

function showL5Schedule() {
    const overlay = $('l5-schedule-overlay');
    const timerEl = $('l5-schedule-timer');
    overlay.classList.add('active');

    let countdown = 5;
    timerEl.textContent = countdown;

    clearInterval(l5ScheduleInterval);
    l5ScheduleInterval = setInterval(() => {
        countdown--;
        timerEl.textContent = countdown;
        if (countdown <= 0) {
            clearInterval(l5ScheduleInterval);
            l5ScheduleInterval = null;
            dismissL5Schedule();
        }
    }, 1000);
}

function dismissL5Schedule() {
    clearInterval(l5ScheduleInterval);
    l5ScheduleInterval = null;
    const overlay = $('l5-schedule-overlay');
    overlay.classList.remove('active');
    startLevel5();
}

/* ══════════════════════════════════════════════════════════════════════
   INTRO BUTTON BINDING
   ══════════════════════════════════════════════════════════════════════ */

document.addEventListener('DOMContentLoaded', () => {
    const btnBeginL5 = $('btn-begin-l5');
    if (btnBeginL5) {
        btnBeginL5.addEventListener('click', () => {
            try { Audio.sfx.click(); } catch (e) {}
            $('level5-intro').classList.remove('active');
            showL5Schedule();
        });
    }

    const btnSkipSchedule = $('l5-schedule-skip');
    if (btnSkipSchedule) {
        btnSkipSchedule.addEventListener('click', () => {
            try { Audio.sfx.click(); } catch (e) {}
            dismissL5Schedule();
        });
    }

    // Ending screen close button
    const btnEndingClose = $('btn-ending-close');
    if (btnEndingClose) {
        btnEndingClose.addEventListener('click', () => {
            try { Audio.sfx.click(); } catch (e) {}
            $('ending-screen').classList.remove('active');
            $('ending-screen').style.display = 'none';
            // Return to start screen
            G.level = 0;
            resetGame();
            $('start-screen').classList.add('active');
        });
    }
});

// ══════════════════════════════════════════════════════════════════════
//  ENDING SCREEN (played after L5 win)
// ══════════════════════════════════════════════════════════════════════

function showEnding() {
    // Hide result overlay
    $('result-overlay').classList.remove('active');

    const screen = $('ending-screen');
    screen.style.display = 'flex';
    // Force reflow before adding active for transition
    void screen.offsetWidth;
    screen.classList.add('active');

    // ── Star field ────────────────────────────────────────────────
    const starsEl = $('ending-stars');
    starsEl.innerHTML = '';
    for (let i = 0; i < 80; i++) {
        const s = document.createElement('span');
        const size = Math.random() * 3 + 1;
        s.style.cssText = `
            width:${size}px; height:${size}px;
            left:${Math.random() * 100}%;
            top:${Math.random() * 100}%;
            --d:${(Math.random() * 3 + 1.5).toFixed(1)}s;
            animation-delay:${(Math.random() * 3).toFixed(1)}s;
        `;
        starsEl.appendChild(s);
    }

    // ── Story content ─────────────────────────────────────────────
    const topScene  = $('ending-scene-top');
    const linesEl   = $('ending-lines');
    const statsEl   = $('ending-stats');
    const botScene  = $('ending-scene-bot');
    const footerEl  = $('ending-footer');
    const taglineEl = $('ending-tagline');

    // Clear previous content
    linesEl.innerHTML = '';
    statsEl.innerHTML = '';

    topScene.textContent = '🏙️ 🍁 🏠 🍁 🏙️';
    botScene.textContent = '❄️ 🌨️ 🏡 🌨️ ❄️';

    // Story lines: [text, className, delayMs]
    const STORY = [
        ['🎉 Congratuallations!', 'big', 0],
        ['You settle down in Ottawa successfully!', 'medium', 700],
        ['· · ·', 'divider', 1300],
        ['You have been through a lot：', 'small', 1900],
        ['From finding right info, house inspections, signing contract...、', 'small', 2500],
        ['moving in、and lastly garbage sorting……', 'small', 3000],
        ['· · ·', 'divider', 3600],
        ['With your wit and patience', 'highlight', 4200],
        ['you successfully settled down in this cold yet beautiful city.', 'highlight', 4900],
        ['· · ·', 'divider', 5600],
        ['Outside the window, snowflakes gently drifted onto the Rideau River，', 'medium', 6200],
        ['You brewed a cup of hot tea, looked at your home,', 'medium', 6900],
        ['and felt for the first time—this is home.', 'big', 7700],
    ];

    STORY.forEach(([text, cls, delay]) => {
        const div = document.createElement('div');
        div.className = `ending-line ${cls}`;
        div.textContent = text;
        linesEl.appendChild(div);
        setTimeout(() => div.classList.add('visible'), delay + 400);
    });

    // Stats card
    const moneyFinal  = G.money;
    const energyFinal = G.energy;
    const days        = (L5.totalDaysElapsed || 0) + 1;
    const collected   = L5.sortedCount || 0;
    const total       = L5.totalItems  || 0;

    statsEl.innerHTML = `
        <div class="ending-stat">
            <div class="ending-stat-val">$${moneyFinal.toLocaleString()}</div>
            <div class="ending-stat-label">剩余资金</div>
        </div>
        <div class="ending-stat">
            <div class="ending-stat-val">${energyFinal}</div>
            <div class="ending-stat-label">体力值</div>
        </div>
        <div class="ending-stat">
            <div class="ending-stat-val">${collected}/${total}</div>
            <div class="ending-stat-label">垃圾分类</div>
        </div>
        <div class="ending-stat">
            <div class="ending-stat-val">${days}</div>
            <div class="ending-stat-label">天数</div>
        </div>
    `;

    taglineEl.textContent = '— Rental Survival: Ottawa Edition —';

    // Reveal elements with staggered timing
    const lastStoryDelay = STORY[STORY.length - 1][2];

    setTimeout(() => topScene.classList.add('visible'), 300);
    setTimeout(() => botScene.classList.add('visible'), 8600);
    setTimeout(() => statsEl.classList.add('visible'), lastStoryDelay + 1200);
    setTimeout(() => {
        footerEl.classList.add('visible');
        setTimeout(() => $('btn-ending-close').classList.add('pulse'), 600);
    }, lastStoryDelay + 2200);

    // Confetti burst using audio timing
    try { Audio.sfx.levelWin(); } catch(e) {}
}
