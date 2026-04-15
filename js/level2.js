// ==================== LEVEL 2: ROOM INSPECTION (Multi-Room) ====================

let l2CurrentRoom = null;   // reference to current L2_ROOMS[i]
let l2RoomMissCount = 0;    // wrong clicks in the current room
let l2HintShown = false;    // has the friend hint been shown this room?
let l2HintTimeout = null;   // auto-dismiss timer

// ── Landlord NPC state ──────────────────────────────────────────────
let l2LandlordInterval = null;   // cycling interval for landlord lines
let l2LandlordTimeout  = null;   // auto-dismiss bubble timeout
let l2LandlordUrging   = false;  // whether we're in urging mode

// Praise lines per room (cycle through them)
const L2_LANDLORD_PRAISE = {
    livingroom: [
        "Isn't this living room just gorgeous? Great natural light! ☀️",
        "We just repainted last month — fresh and clean, right?",
        "This sofa is top quality. Very comfortable for relaxing!",
        "Perfect for entertaining guests. Very spacious layout!",
        "The flooring is brand new — imported oak, very premium.",
    ],
    washroom: [
        "Brand new tiles! Cleaned just this morning, sparkling clean! ✨",
        "This bathroom is very practical — everything you need!",
        "Great water pressure here. Totally reliable plumbing!",
        "Very hygienic space. We deep-clean between every tenant.",
        "The ventilation here is excellent. Never any moisture issues!",
    ],
    bedroom: [
        "This bedroom gets morning sun — you'll sleep so well! 🌅",
        "Plenty of closet space — that wardrobe fits everything!",
        "Very quiet neighbourhood. You'll sleep like a baby every night.",
        "The carpet is so soft — feels like walking on clouds!",
        "Previous tenant stayed three years. They absolutely loved it!",
    ],
};

// Urging lines (shared across all rooms, shown when time < half)
const L2_LANDLORD_URGE = [
    "Come on, hurry up! I have another viewing in ten minutes! ⏰",
    "You're taking so long — are you going to rent it or not?!",
    "Please, I'm a very busy person. Can we wrap this up?",
    "Other applicants are waiting outside, you know! 😤",
    "I really don't have all day. Make up your mind!",
    "Stop looking around — it's a perfectly fine apartment! 😅",
    "Time is money, friend. Time. Is. Money. ⏱️",
];

/* ── Show the landlord bubble ───────────────────────────────────── */
function showLandlordLine(text, urging = false) {
    const bubble = $('l2-landlord-bubble');
    const textEl = $('l2-landlord-text');
    if (!bubble || !textEl) return;

    textEl.textContent = text;
    bubble.classList.add('active');
    if (urging) {
        bubble.classList.add('urging');
    } else {
        bubble.classList.remove('urging');
    }

    // Auto-dismiss after 6s (urging) or 9s (praise)
    clearTimeout(l2LandlordTimeout);
    l2LandlordTimeout = setTimeout(hideLandlordBubble, urging ? 6000 : 9000);
}

function hideLandlordBubble() {
    const bubble = $('l2-landlord-bubble');
    if (bubble) { bubble.classList.remove('active'); bubble.classList.remove('urging'); }
    clearTimeout(l2LandlordTimeout);
    l2LandlordTimeout = null;
}

/* ── Start the landlord chatter cycle for a room ───────────────── */
function startLandlordChatter(roomId) {
    stopLandlordChatter();
    l2LandlordUrging = false;

    const praiseLines = L2_LANDLORD_PRAISE[roomId] || L2_LANDLORD_PRAISE['livingroom'];
    let praiseIdx = 0;

    // Show first praise line after 2s
    l2LandlordTimeout = setTimeout(() => {
        showLandlordLine(praiseLines[praiseIdx % praiseLines.length]);
        praiseIdx++;

        // Cycle every 12s
        l2LandlordInterval = setInterval(() => {
            if (!G.l2Active) return;

            const half = G.l2MaxTime / 2;
            if (G.l2Timer <= half && !l2LandlordUrging) {
                // Switch to urging mode
                l2LandlordUrging = true;
            }

            if (l2LandlordUrging) {
                const urgeIdx = Math.floor(Math.random() * L2_LANDLORD_URGE.length);
                showLandlordLine(L2_LANDLORD_URGE[urgeIdx], true);
            } else {
                showLandlordLine(praiseLines[praiseIdx % praiseLines.length]);
                praiseIdx++;
            }
        }, 10000);
    }, 2000);
}

function stopLandlordChatter() {
    clearInterval(l2LandlordInterval);
    clearTimeout(l2LandlordTimeout);
    l2LandlordInterval = null;
    l2LandlordTimeout  = null;
    hideLandlordBubble();
}

/* ── Show / hide the friend hint bubble ─────────────────────────── */
function showFriendHint(text) {
    const bubble = $('l2-friend-bubble');
    const textEl = $('l2-friend-text');
    if (!bubble || !textEl) return;

    textEl.textContent = text;
    bubble.classList.add('active');

    // Auto-dismiss after 5 seconds
    clearTimeout(l2HintTimeout);
    l2HintTimeout = setTimeout(hideFriendHint, 5000);
}

function hideFriendHint() {
    const bubble = $('l2-friend-bubble');
    if (bubble) bubble.classList.remove('active');
    clearTimeout(l2HintTimeout);
    l2HintTimeout = null;
}

function showLevel2Intro() {
    $('hud-level').textContent = 'LEVEL 2';
    $('level2-intro').classList.add('active');
}

function cleanupLevel2() {
    $('room-container').classList.remove('active');
    $('room-container').querySelectorAll('.hotspot-area, .found-marker, .wrong-marker').forEach(el => el.remove());
    $('knowledge-popup').classList.remove('active');
    $('kp-backdrop').classList.remove('active');
    $('level2-intro').classList.remove('active');
    // Reset all hotspot found states across all rooms
    L2_ROOMS.forEach(room => room.hotspots.forEach(hs => hs.found = false));
    $('room-container').removeEventListener('click', onRoomMissClick);
    l2CurrentRoom = null;
    l2RoomMissCount = 0;
    l2HintShown = false;
    hideFriendHint();
    stopLandlordChatter();
    l2LandlordUrging = false;
}

function startLevel2() {
    G.l2Active = true;
    G.l2Timer = G.l2MaxTime;
    G.l2CluesFound = 0;
    G.l2RoomIndex = 0;
    G.l2TotalClues = L2_TOTAL_CLUES;
    G.level = 2;

    $('hud-level').textContent = 'LEVEL 2';
    document.querySelector('.hud-right .hud-item:first-child .hud-label').textContent = 'Clues Found';
    document.querySelector('.hud-right .hud-item:first-child .hud-icon').textContent = '🔍';

    updateHUDLevel2();
    Audio.startBGM2();

    loadRoom(0);

    // Start the shared timer (runs across all rooms)
    G.interval = setInterval(() => {
        if (!G.l2Active) return;
        G.l2Timer--;
        updateHUDLevel2();
        if (G.l2Timer <= 10 && G.l2Timer > 0) Audio.sfx.timerWarning();
        if (G.l2Timer <= 0) endLevel2TimeUp();

        // Trigger landlord urging the moment time crosses the halfway point
        const half = G.l2MaxTime / 2;
        if (G.l2Timer === Math.floor(half) && !l2LandlordUrging) {
            l2LandlordUrging = true;
            stopLandlordChatter();  // stop current cycle
            // Show first urge line immediately
            const urgeIdx = Math.floor(Math.random() * L2_LANDLORD_URGE.length);
            showLandlordLine(L2_LANDLORD_URGE[urgeIdx], true);
            // Resume urging cycle every 8s
            l2LandlordInterval = setInterval(() => {
                if (!G.l2Active) return;
                const idx = Math.floor(Math.random() * L2_LANDLORD_URGE.length);
                showLandlordLine(L2_LANDLORD_URGE[idx], true);
            }, 8000);
        }
    }, 1000);
}

// ==================== ROOM LOADING ====================

function loadRoom(roomIndex) {
    const container = $('room-container');

    // Clear previous hotspots / markers but keep container active
    container.querySelectorAll('.hotspot-area, .found-marker, .wrong-marker').forEach(el => el.remove());
    container.removeEventListener('click', onRoomMissClick);

    // Reset per-room hint state
    l2RoomMissCount = 0;
    l2HintShown = false;
    hideFriendHint();

    const room = L2_ROOMS[roomIndex];
    l2CurrentRoom = room;
    G.l2RoomIndex = roomIndex;

    // Start landlord chatter for this room
    startLandlordChatter(room.id);

    // Swap room image
    const img = $('room-bg');
    img.src = room.image;

    container.classList.add('active');

    function placeHotspots() {
        const contRect = container.getBoundingClientRect();

        const imgNatW = img.naturalWidth || REF_W;
        const imgNatH = img.naturalHeight || REF_H;
        const contW = contRect.width;
        const contH = contRect.height;

        const imgAspect = imgNatW / imgNatH;
        const contAspect = contW / contH;
        let dispW, dispH, offX, offY;

        if (contAspect > imgAspect) {
            dispH = contH;
            dispW = contH * imgAspect;
            offX = (contW - dispW) / 2;
            offY = 0;
        } else {
            dispW = contW;
            dispH = contW / imgAspect;
            offX = 0;
            offY = (contH - dispH) / 2;
        }

        const scaleX = dispW / REF_W;
        const scaleY = dispH / REF_H;

        room.hotspots.forEach(hs => {
            if (hs.found) return;

            const area = document.createElement('div');
            area.className = 'hotspot-area';
            area.dataset.hotspotId = hs.id;
            area.style.left = (offX + hs.x * scaleX) + 'px';
            area.style.top = (offY + hs.y * scaleY) + 'px';
            area.style.width = (hs.w * scaleX) + 'px';
            area.style.height = (hs.h * scaleY) + 'px';

            area.addEventListener('click', (e) => {
                e.stopPropagation();
                onHotspotClick(hs, area);
            });

            container.appendChild(area);
        });

        container.addEventListener('click', onRoomMissClick);
    }

    if (img.complete && img.src.includes(room.image)) {
        placeHotspots();
    } else {
        img.addEventListener('load', placeHotspots, { once: true });
    }
}

// ==================== HOTSPOT INTERACTION ====================

function onHotspotClick(hs, areaEl) {
    if (!G.l2Active || hs.found) return;
    hs.found = true;
    G.l2CluesFound++;
    G.l2Active = false;  // pause during knowledge popup

    // Play per-hotspot sound effects
    if (hs.sfx === 'drill') {
        Audio.sfx.windowOpen();
        setTimeout(() => Audio.sfx.drillNoise(), 400);
    } else if (hs.sfx === 'faucet') {
        Audio.sfx.faucetDrip();
    } else if (hs.sfx === 'furnitureMove') {
        Audio.sfx.furnitureMove();
    } else if (hs.sfx === 'girlScream') {
        Audio.sfx.girlScream();
    }
    Audio.sfx.clueFound();

    // Show found marker
    const container = $('room-container');
    const rect = areaEl.getBoundingClientRect();
    const contRect = container.getBoundingClientRect();
    const marker = document.createElement('div');
    marker.className = 'found-marker';
    marker.style.left = (rect.left - contRect.left + rect.width / 2) + 'px';
    marker.style.top = (rect.top - contRect.top + rect.height / 2) + 'px';
    container.appendChild(marker);

    areaEl.remove();

    updateHUDLevel2();
    showFlash('good');
    showToast('🔍 Clue found! "' + hs.title + '"', 'good');

    // Show knowledge popup after a short delay
    setTimeout(() => {
        $('kp-icon').textContent = hs.icon;
        $('kp-title').textContent = hs.title;
        // Show evidence image if hotspot has one
        const kpImg = $('kp-image');
        if (hs.image) {
            kpImg.src = hs.image;
            kpImg.style.display = 'block';
        } else {
            kpImg.style.display = 'none';
        }
        $('kp-text').textContent = hs.text;
        $('kp-tip').textContent = hs.tip;
        $('kp-backdrop').classList.add('active');
        $('knowledge-popup').classList.add('active');
    }, 800);
}

function onRoomMissClick(e) {
    if (!G.l2Active) return;
    if (e.target.closest('.hotspot-area') || e.target.closest('.found-marker')) return;

    G.l2Timer = Math.max(0, G.l2Timer - 5);
    Audio.sfx.wrongClick();
    showFlash('bad');

    const penalty = document.createElement('div');
    penalty.className = 'penalty-text';
    penalty.textContent = '-5s';
    penalty.style.left = e.clientX + 'px';
    penalty.style.top = e.clientY + 'px';
    penalty.style.transform = 'translate(-50%, -50%)';
    document.body.appendChild(penalty);
    setTimeout(() => penalty.remove(), 1000);

    const container = $('room-container');
    const contRect = container.getBoundingClientRect();
    const wrongMark = document.createElement('div');
    wrongMark.className = 'wrong-marker';
    wrongMark.textContent = '✕';
    wrongMark.style.left = (e.clientX - contRect.left) + 'px';
    wrongMark.style.top = (e.clientY - contRect.top) + 'px';
    container.appendChild(wrongMark);
    setTimeout(() => wrongMark.remove(), 800);

    updateHUDLevel2();
    showToast('❌ Nothing here! -5 seconds', 'bad');

    // ── Friend hint after 2 misses in the same room ──────────────
    l2RoomMissCount++;
    if (l2RoomMissCount >= 2 && !l2HintShown && l2CurrentRoom) {
        l2HintShown = true;
        // Pick hint from the first unfound hotspot in this room
        const unfound = l2CurrentRoom.hotspots.find(hs => !hs.found && hs.friendHint);
        if (unfound) {
            showFriendHint(unfound.friendHint);
        }
    }

    if (G.l2Timer <= 0) endLevel2TimeUp();
}

// ==================== ROOM ADVANCE (called from main.js after knowledge popup dismiss) ====================

function advanceRoom() {
    // Check if all clues found across all rooms
    if (G.l2CluesFound >= G.l2TotalClues) {
        setTimeout(() => endLevel2(true), 300);
        return;
    }

    // Check if current room is done -> move to next room
    const currentRoom = L2_ROOMS[G.l2RoomIndex];
    const roomDone = currentRoom.hotspots.every(hs => hs.found);

    if (roomDone && G.l2RoomIndex < L2_ROOMS.length - 1) {
        // Transition to next room - timer carries over
        showToast('📸 Moving to the next room...', 'good');
        setTimeout(() => {
            loadRoom(G.l2RoomIndex + 1);
            G.l2Active = true;
        }, 600);
    } else {
        // More hotspots in this room, just resume
        G.l2Active = true;
    }
}

// ==================== END LEVEL 2 ====================

/** Called when the timer hits 0 — evaluates partial/fail automatically */
function endLevel2TimeUp() {
    endLevel2(false);  // won=false; endLevel2 will compute partial vs fail internally
}

/**
 * Passing conditions:
 *   PERFECT  — all 4 clues found (called from advanceRoom when G.l2CluesFound >= total)
 *   PARTIAL  — time's up, but at least 1 clue found per room
 *              (bedroom only needs 1 of its 2 hotspots)  → energy -20
 *   FAIL     — time's up and at least one room has 0 clues found
 */
function endLevel2(won) {
    G.l2Active = false;
    clearInterval(G.interval);
    stopLandlordChatter();
    Audio.stopBGM();

    $('room-container').removeEventListener('click', onRoomMissClick);

    // ── Evaluate per-room progress ──────────────────────────────
    const missedHotspots = [];   // unfound hotspot objects
    let roomFailed = false;      // true if any room has 0 found

    L2_ROOMS.forEach(room => {
        const foundInRoom  = room.hotspots.filter(hs => hs.found).length;
        const totalInRoom  = room.hotspots.length;
        const unfoundInRoom = room.hotspots.filter(hs => !hs.found);

        if (foundInRoom === 0) {
            roomFailed = true;   // this room was entirely skipped
        }
        // Collect each unfound hotspot for the report
        unfoundInRoom.forEach(hs => missedHotspots.push({ room: room.id, hs }));
    });

    // Determine outcome
    const perfect  = won;                                     // all found
    const partial  = !perfect && !roomFailed;                 // at least 1 per room
    const failed   = !perfect && roomFailed;

    if (perfect || partial) {
        Audio.sfx.levelWin();
        if (partial) {
            G.energy = Math.max(0, G.energy - 20);
        }
    } else {
        Audio.sfx.levelLose();
    }

    setTimeout(() => {
        if (perfect) {
            // ── Perfect clear ──────────────────────────────────────
            $('result-icon').textContent = '🎉';
            $('result-title').textContent = 'LEVEL 2 COMPLETE!';
            $('result-title').className = 'win';
            $('result-msg').textContent =
                'Perfect inspection! You spotted every hidden problem in the apartment. You\'re a true rental survival expert!';

        } else if (partial) {
            // ── Partial pass ───────────────────────────────────────
            $('result-icon').textContent = '😷';
            $('result-title').textContent = 'PASSED — BUT AT A COST!';
            $('result-title').className = 'win';

            // Build list of what was missed
            const missedLines = missedHotspots.map(({ hs }) =>
                `${hs.icon} ${hs.title}: You missed this issue — it may affect your health!`
            ).join('\n');

            $('result-msg').textContent =
                `You moved in without noticing everything. The hidden problems took a toll on your health.\n\n` +
                `⚠️ Missed issue${missedHotspots.length > 1 ? 's' : ''}:\n${missedLines}\n\n` +
                `⚡ Energy -20 due to health impact from the undiscovered problems.`;

        } else {
            // ── Total fail ─────────────────────────────────────────
            $('result-icon').textContent = '😵';
            $('result-title').textContent = "TIME'S UP!";
            $('result-title').className = 'lose';
            $('result-msg').textContent =
                `You rushed through the viewing and missed entire rooms! Only found ${G.l2CluesFound} of ${G.l2TotalClues} clues. ` +
                `Don't sign that lease — you have no idea what's hiding in there!`;
        }

        $('btn-retry').textContent = 'PLAY AGAIN';
        $('btn-retry').style.display = 'inline-block';

        if (perfect || partial) {
            $('btn-next-level').textContent = 'NEXT LEVEL ➜';
            $('btn-next-level').style.display = 'inline-block';
        } else {
            $('btn-next-level').style.display = 'none';
        }

        $('result-ads-found').textContent = G.l2CluesFound + ' / ' + G.l2TotalClues;
        $('result-time').textContent = G.l2Timer + 's';
        $('result-money').textContent = '$' + G.money.toLocaleString();
        $('result-energy').textContent = G.energy;

        document.querySelectorAll('.result-overlay .stat-box')[0].querySelector('.stat-label').textContent = 'Clues Found';

        $('result-overlay').classList.add('active');
    }, 500);
}
