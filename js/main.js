// ==================== MAIN GAME FLOW & EVENT LISTENERS ====================

function resetGame() {
    G.money = 3000; G.energy = 100;
    G.goodAdsFound = 0; G.timer = 20;
    G.active = false; G.level = 1;
    G.l2Timer = 60; G.l2CluesFound = 0; G.l2Active = false; G.l2RoomIndex = 0;
    clearInterval(G.interval);
    $('desktop-bg').classList.remove('active');
    $('desktop-bg').querySelectorAll('.popup-ad').forEach(el => el.remove());
    cleanupLevel2();
}

function startLevel1() {
    G.active = true;
    G.level = 1;
    G.timer = G.maxTime;
    G.goodAdsFound = 0;
    updateHUD();

    Audio.startBGM();

    const now = new Date();
    $('taskbar-time').textContent = now.toLocaleTimeString('en-US', { hour:'2-digit', minute:'2-digit' });

    $('desktop-bg').classList.add('active');

    const shuffled = shuffle(allAds);
    spawnPopups(shuffled);

    G.interval = setInterval(() => {
        G.timer--;
        updateHUD();
        if (G.timer <= 5 && G.timer > 0) Audio.sfx.timerWarning();
        if (G.timer <= 0) endLevel(false);
    }, 1000);
}

function endLevel(won) {
    G.active = false;
    clearInterval(G.interval);
    Audio.stopBGM();

    if (won) {
        Audio.sfx.levelWin();
    } else {
        Audio.sfx.levelLose();
    }

    setTimeout(() => {
        if (won) {
            $('result-icon').textContent = '🎉';
            $('result-title').textContent = 'LEVEL 1 COMPLETE!';
            $('result-title').className = 'win';
            $('result-msg').textContent = 'Amazing! You spotted the real listings through all those pop-ups! Ready for the room inspection?';
            if (G.money > 0 && G.energy > 0) {
                $('btn-retry').style.display = 'none';
                $('btn-next-level').style.display = 'inline-block';
            } else {
                $('btn-retry').textContent = 'PLAY AGAIN';
                $('btn-retry').style.display = 'inline-block';
                $('btn-next-level').style.display = 'none';
            }
        } else {
            $('result-icon').textContent = '😵';
            if (G.energy <= 0) {
                $('result-title').textContent = 'NO ENERGY!';
                $('result-msg').textContent = 'You ran out of energy dealing with terrible landlords...';
            } else if (G.timer <= 0) {
                $('result-title').textContent = "TIME'S UP!";
                $('result-msg').textContent = `You only found ${G.goodAdsFound} of ${G.required} good ads before time ran out.`;
            } else {
                $('result-title').textContent = 'NOT ENOUGH!';
                $('result-msg').textContent = `You dismissed all ads but only found ${G.goodAdsFound} of ${G.required} good listings.`;
            }
            $('result-title').className = 'lose';
            $('btn-retry').textContent = 'TRY AGAIN';
            $('btn-retry').style.display = 'inline-block';
            $('btn-next-level').style.display = 'none';
        }

        $('result-ads-found').textContent = `${G.goodAdsFound} / ${G.required}`;
        $('result-time').textContent = `${G.timer}s`;
        $('result-money').textContent = `$${G.money.toLocaleString()}`;
        $('result-energy').textContent = G.energy;

        $('result-overlay').classList.add('active');
    }, 500);
}

// ==================== BUTTON EVENT LISTENERS ====================

$('btn-start').addEventListener('click', () => {
    Audio.init();
    Audio.sfx.startGame();
    $('start-screen').style.display = 'none';
    $('game-screen').style.display = 'block';
    resetGame();
    updateHUD();
    $('level-intro').classList.add('active');
});

$('btn-begin').addEventListener('click', () => {
    Audio.sfx.click();
    $('level-intro').classList.remove('active');
    startLevel1();
});

$('btn-retry').addEventListener('click', () => {
    Audio.sfx.click();
    $('result-overlay').classList.remove('active');
    $('desktop-bg').querySelectorAll('.popup-ad').forEach(el => el.remove());
    cleanupLevel2();
    resetGame();
    $('hud-level').textContent = 'LEVEL 1';
    document.querySelector('.hud-right .hud-item:first-child .hud-label').textContent = 'Good Ads Found';
    document.querySelector('.hud-right .hud-item:first-child .hud-icon').textContent = '✅';
    updateHUD();
    $('level-intro').classList.add('active');
});

$('btn-next-level').addEventListener('click', () => {
    Audio.sfx.click();
    $('result-overlay').classList.remove('active');
    $('desktop-bg').classList.remove('active');
    $('desktop-bg').querySelectorAll('.popup-ad').forEach(el => el.remove());
    // Decide which next level to show based on current level
    if (G.level === 1) {
        G.level = 2;
        showLevel2Intro();
    } else if (G.level === 2) {
        // Clean up Level 2 state/UI before moving on
        if (typeof cleanupLevel2 === 'function') cleanupLevel2();
        if (Audio && typeof Audio.stopBGM === 'function') Audio.stopBGM();
        G.level = 3;
        if (typeof showLevel3Intro === 'function') {
            showLevel3Intro();
        } else {
            // Fallback: start level3 if function is missing
            if (typeof startLevel3 === 'function') startLevel3();
        }
    } else {
        // default: go to main menu
        $('level-intro').classList.add('active');
        G.level = 1;
    }
});

$('btn-begin-l2').addEventListener('click', () => {
    Audio.sfx.click();
    $('level2-intro').classList.remove('active');
    startLevel2();
});

$('kp-btn').addEventListener('click', () => {
    Audio.sfx.click();
    $('knowledge-popup').classList.remove('active');
    $('kp-backdrop').classList.remove('active');
    // Use advanceRoom to handle room transition or win check
    advanceRoom();
});

// ==================== MUTE TOGGLE ====================
$('mute-btn').addEventListener('click', () => {
    Audio.init();
    const muted = Audio.toggle();
    $('mute-btn').textContent = muted ? '🔇' : '🔊';
    $('mute-btn').classList.toggle('muted', muted);
    if (!muted) Audio.sfx.click();
});
