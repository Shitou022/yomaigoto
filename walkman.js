// =====================================================================
// YOMAIGOTO WALKMAN UI 2.0 — NON-INTRUSIVE BRIDGE (walkman.js)
// Syncs Discman LCD, 10-LED Pity bar, Quick Toggle, Spinning CD & Mobile Bottom Bar
// with existing app.js — ZERO modifications needed to app.js!
// =====================================================================
(function initWalkmanBridge() {
  const deckEl = document.getElementById('wmDeck');
  const powerValEl = document.getElementById('wmPowerVal');
  const poolEl = document.getElementById('wmLcdPool');
  const statusEl = document.getElementById('wmLcdStatus');
  const pityNumEl = document.getElementById('wmPityNum');
  const pityRemEl = document.getElementById('wmPityRem');
  const pityLedsEl = document.getElementById('wmPityLeds');
  const quickBtn = document.getElementById('wmQuickBtn');
  const boostBtn = document.getElementById('wmBoostBtn');
  const shellBtn = document.getElementById('wmShellToggle');

  const chkSkip = document.getElementById('chkSkipAnim');
  const chkBoost = document.getElementById('chkBoost');

  function syncWalkmanUI() {
    const logged = typeof isLoggedIn === 'function' ? isLoggedIn() : false;
    document.body.classList.toggle('wm-is-live', logged);

    // 1. Power readout
    const statPow = document.getElementById('statPower');
    if (powerValEl && statPow) {
      powerValEl.textContent = statPow.textContent || '0 P';
    }

    // 2. Pool readout (clean, never truncated — top-level let bindings in app.js)
    if (poolEl) {
      const mCnt = (typeof currentMasterList !== 'undefined' && Array.isArray(currentMasterList)) ? currentMasterList.length : 0;
      const uCnt = (typeof currentUrList !== 'undefined' && Array.isArray(currentUrList)) ? currentUrList.length : 0;
      if (mCnt || uCnt) {
        poolEl.textContent = `POOL ${fmtNum(mCnt)} P · ${fmtNum(uCnt)} UR`;
      }
    }

    // 3. Status badge on LCD
    if (statusEl) {
      if (deckEl?.classList.contains('is-spinning')) {
        statusEl.textContent = 'READING';
      } else {
        statusEl.textContent = logged ? 'ONLINE' : 'GUEST';
      }
    }

    // 4. Pity text + 10-segment LED meter
    const pityRaw = (document.getElementById('statPity')?.textContent || '0/50').trim();
    const m = pityRaw.match(/^(\d+)\s*\/\s*(\d+)/);
    const curPity = m ? Number(m[1]) : 0;
    const maxPity = m ? Number(m[2]) : 50;
    const rem = Math.max(0, maxPity - curPity);
    if (pityNumEl) pityNumEl.textContent = `${curPity}/${maxPity}`;
    if (pityRemEl) pityRemEl.textContent = rem === 0 ? 'Lượt sau chắc SSR!' : `Còn ${rem} lượt`;

    if (pityLedsEl) {
      const litCount = curPity === 0 ? 0 : Math.min(10, Math.max(1, Math.ceil((curPity / maxPity) * 10)));
      const isHot = curPity >= 40;
      pityLedsEl.querySelectorAll('span').forEach((seg, idx) => {
        seg.classList.toggle('lit', idx < litCount);
        seg.classList.toggle('hot', isHot && idx < litCount);
      });
    }

    // 5. Quick toggle & Guest x4 boost button
    if (quickBtn && chkSkip) {
      const on = Boolean(chkSkip.checked);
      quickBtn.classList.toggle('is-on', on);
      quickBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
    }
    if (boostBtn && chkBoost) {
      boostBtn.style.display = logged ? 'none' : 'inline-flex';
      const on = Boolean(chkBoost.checked);
      boostBtn.classList.toggle('is-on', on);
      boostBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
    }

    // 6. Shell theme icon (Obsidian Dark vs Silver Walkman Light)
    if (shellBtn) {
      const isDark = document.documentElement.getAttribute('data-theme') !== 'light';
      shellBtn.textContent = isDark ? '☀' : '☾';
      shellBtn.title = isDark ? 'Chuyển sang vỏ Silver Walkman (Sáng)' : 'Chuyển sang vỏ Obsidian (Tối)';
    }

    // 7. Sync MiniDisc Cartridge visibility inside Mobile Minigame Sheet
    const hasHol = typeof canAccessHol === 'function' && canAccessHol();
    const hasQuiz = typeof canAccessQuiz === 'function' && canAccessQuiz();
    const hasTour = typeof canAccessTour === 'function' && canAccessTour();
    const cHol = document.getElementById('wmCartHol');
    const cQuiz = document.getElementById('wmCartQuiz');
    const cTour = document.getElementById('wmCartTour');
    const cEmpty = document.getElementById('wmMiniEmpty');
    if (cHol) cHol.hidden = !hasHol;
    if (cQuiz) cQuiz.hidden = !hasQuiz;
    if (cTour) cTour.hidden = !hasTour;
    if (cEmpty) cEmpty.style.display = (hasHol || hasQuiz || hasTour) ? 'none' : 'block';
  }

  function syncBottomNavActive() {
    const activePanel = document.querySelector('.view-panel.active');
    const vid = activePanel ? activePanel.id.replace(/^view-/, '') : 'gacha';
    const isMini = ['hol', 'quiz', 'tour'].includes(vid);

    document.querySelectorAll('#wmBottomNav .wm-bnav-btn').forEach(btn => {
      if (btn.dataset.wmAction === 'minigames') {
        btn.classList.toggle('active', isMini);
      } else {
        btn.classList.toggle('active', btn.dataset.wmView === vid);
      }
    });
    document.querySelectorAll('#wmMiniList .wm-md-cart').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.wmMini === vid);
    });
  }

  // MiniDisc Bottom Sheet Controls
  function openMiniSheet() {
    syncWalkmanUI();
    syncBottomNavActive();
    const bd = document.getElementById('wmMiniBackdrop');
    if (!bd) return;
    if (typeof SFX !== 'undefined') SFX.caseOpen();
    bd.classList.add('open');
    bd.setAttribute('aria-hidden', 'false');
  }
  function closeMiniSheet(silent = false) {
    const bd = document.getElementById('wmMiniBackdrop');
    if (!bd || !bd.classList.contains('open')) return;
    if (!silent && typeof SFX !== 'undefined') SFX.caseClose();
    bd.classList.remove('open');
    bd.setAttribute('aria-hidden', 'true');
  }

  // Bind Quick Toggle -> mirrors #chkSkipAnim cleanly
  quickBtn?.addEventListener('click', () => {
    if (!chkSkip) return;
    chkSkip.checked = !chkSkip.checked;
    chkSkip.dispatchEvent(new Event('change', { bubbles: true }));
    syncWalkmanUI();
  });
  chkSkip?.addEventListener('change', syncWalkmanUI);

  // Bind Guest x4 Boost Toggle -> mirrors #chkBoost cleanly
  boostBtn?.addEventListener('click', () => {
    if (!chkBoost) return;
    chkBoost.checked = !chkBoost.checked;
    chkBoost.dispatchEvent(new Event('change', { bubbles: true }));
    syncWalkmanUI();
  });
  chkBoost?.addEventListener('change', syncWalkmanUI);

  // Bind 1-tap Obsidian / Silver Walkman shell switch -> clicks #btnTheme
  shellBtn?.addEventListener('click', () => {
    document.getElementById('btnTheme')?.click();
    setTimeout(syncWalkmanUI, 10);
  });

  // Spin Discman disc visually when clicking Roll buttons (while full #gachaOverlay runs!)
  ['heroRoll10', 'heroRoll1'].forEach(id => {
    document.getElementById(id)?.addEventListener('click', () => {
      if (!deckEl) return;
      deckEl.classList.add('is-spinning');
      syncWalkmanUI();
      setTimeout(() => {
        deckEl.classList.remove('is-spinning');
        syncWalkmanUI();
      }, 900);
    });
  });

  // Fun tactile spin burst when tapping the Discman CD window directly
  document.getElementById('wmDiscBay')?.addEventListener('click', () => {
    if (!deckEl) return;
    if (typeof SFX !== 'undefined') SFX.playDisc();
    deckEl.classList.add('is-spinning');
    syncWalkmanUI();
    setTimeout(() => {
      deckEl.classList.remove('is-spinning');
      syncWalkmanUI();
    }, 650);
  });

  // Bottom Tab Bar Navigation
  document.querySelectorAll('#wmBottomNav .wm-bnav-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      if (btn.dataset.wmAction === 'minigames') {
        openMiniSheet();
        return;
      }
      const target = btn.dataset.wmView;
      if (!target) return;
      if (typeof SFX !== 'undefined') SFX.click();
      if (typeof switchView === 'function') switchView(target);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      syncBottomNavActive();
    });
  });

  // MiniDisc Cartridge Sheet Selections
  document.querySelectorAll('#wmMiniList .wm-md-cart').forEach(btn => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.wmMini;
      closeMiniSheet(true);
      if (typeof SFX !== 'undefined') SFX.click();
      if (typeof switchView === 'function') switchView(target);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      syncBottomNavActive();
    });
  });
  document.getElementById('wmMiniClose')?.addEventListener('click', () => closeMiniSheet());
  document.getElementById('wmMiniBackdrop')?.addEventListener('click', e => {
    if (e.target.id === 'wmMiniBackdrop') closeMiniSheet();
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') closeMiniSheet();
  });

  // Hook into existing global updateUIState / switchView / applyTheme cleanly without editing app.js
  if (typeof window.updateUIState === 'function') {
    const origUpdate = window.updateUIState;
    window.updateUIState = function (...args) {
      const res = origUpdate.apply(this, args);
      syncWalkmanUI();
      return res;
    };
  }
  if (typeof window.switchView === 'function') {
    const origSwitch = window.switchView;
    window.switchView = function (...args) {
      const res = origSwitch.apply(this, args);
      syncBottomNavActive();
      return res;
    };
  }
  if (typeof window.applyTheme === 'function') {
    const origTheme = window.applyTheme;
    window.applyTheme = function (...args) {
      const res = origTheme.apply(this, args);
      syncWalkmanUI();
      return res;
    };
  }

  // MutationObserver backup so LCD & Bottom Nav always stay 100% synced
  if (typeof MutationObserver !== 'undefined') {
    const mo = new MutationObserver(() => syncWalkmanUI());
    ['statPower', 'statPity', 'heroTotalNum', 'syncBadge'].forEach(id => {
      const el = document.getElementById(id);
      if (el) mo.observe(el, { childList: true, characterData: true, subtree: true, attributes: true });
    });
  }

  // Initial sync + delayed sync after async CSV & Discord profile finish bootstrapping
  syncWalkmanUI();
  syncBottomNavActive();
  setTimeout(syncWalkmanUI, 450);
  setTimeout(syncWalkmanUI, 1500);
})();
