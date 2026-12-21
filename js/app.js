/**
 * Star Quest - Main Application Controller
 * Handles gameplay loop, sticky difficulty, single-operation selection,
 * mistake celebration (growth mindset), creature companions, and audio.
 */

// Player name: asked on the welcome card, editable in Settings. Messages say {name}.
const PLAYER_NAME_KEY = 'starquest_player_name';

function playerName() {
  try {
    return localStorage.getItem(PLAYER_NAME_KEY) || '';
  } catch (e) {
    return '';
  }
}

function withName(text) {
  return String(text).replace(/\{name\}/g, playerName() || 'Player');
}

class StarQuestApp {
  constructor() {
    this.currentProblem = null;
    this.inputBuffer = '';
    this.isChecking = false;
    this.sessionSolvedCount = 0;
    this.sessionAttemptCount = 0;
    this.comboCount = 0;

    // Timer state
    this.timerInterval = null;
    this.isPaused = false;
    this.totalQuestSeconds = 300;
    this.remainingSeconds = 300;
    this.questCompletedToday = false;

    // Buddies (the player's squad). svg: true buddies wear costumes on the star mascot;
    // the rest show as a big emoji mascot. arraySymbol fills the Show Me! arrays.
    this.buddies = [
      { id: 'derpy', name: 'Derpy', emoji: '🐯', arraySymbol: '🐯', speech: 'Rawr! Derpy is ready to game, {name}! 🐯🎮' },
      { id: 'zombie', name: 'Brainy', emoji: '🧟‍♀️', arraySymbol: '🧠', speech: 'Braaains... I mean, brain STRETCHES! Let\'s go! 🧟‍♀️' },
      { id: 'vampire', name: 'Luna', emoji: '🧛‍♀️', arraySymbol: '🦇', speech: 'Hi {name}! Luna the vampire girl is ready to count! 🦇💜' },
      { id: 'pixel', name: 'Pixel', emoji: '👾', arraySymbol: '👾', speech: 'Beep boop! Player 1 has entered the game! 👾' },
      { id: 'unicorn', name: 'Celeste', emoji: '🦄', arraySymbol: '🦄', svg: true, speech: 'Hi {name}! Magical math time! 🦄✨' },
      { id: 'cat', name: 'Barnaby', emoji: '🐱', arraySymbol: '🐱', svg: true, speech: 'Meow {name}! Paws ready for math! 🐾' },
      { id: 'caticorn', name: 'Sparkle', emoji: '🌈', arraySymbol: '★', svg: true, speech: 'Caticorn power activated! 🌈🐱' },
      { id: 'star', name: 'Nova', emoji: '⭐', arraySymbol: '★', svg: true, speech: 'Ready to shine bright, {name}! ⭐' }
    ];
    this.currentBuddyIndex = 0;

    // Themes
    this.themes = ['arcade', 'unicorn', 'cat', 'nebula', 'candy'];
    this.currentThemeIndex = 0;

    this.initElements();
    this.loadState();
    this.setupEventListeners();
    this.applyPlayerName();
    this.startQuestTimer();
    this.nextProblem();
    if (!playerName()) this.openWelcomeModal();
  }

  applyPlayerName() {
    const name = playerName() || 'Player';
    document.querySelectorAll('.player-name').forEach(el => { el.textContent = name; });
    document.title = `${name}'s Star Quest 🌟`;
    if (this.timerSubEl && !this.questCompletedToday && !this.isPaused) {
      this.timerSubEl.textContent = withName('{name}, you got this! 🎮');
    }
    const speechEl = document.getElementById('mascotSpeech');
    if (speechEl && this.buddies && this.buddies[this.currentBuddyIndex]) {
      speechEl.textContent = withName(this.buddies[this.currentBuddyIndex].speech);
    }
  }

  openWelcomeModal() {
    this.welcomeModal.classList.remove('hidden');
    setTimeout(() => this.welcomeNameInput.focus(), 100);
  }

  savePlayerName(raw) {
    const name = raw.trim().slice(0, 14);
    if (!name) return false;
    try {
      localStorage.setItem(PLAYER_NAME_KEY, name);
    } catch (e) {}
    this.applyPlayerName();
    return true;
  }

  get currentBuddy() {
    return this.buddies[this.currentBuddyIndex].id;
  }

  initElements() {
    // Top bar elements
    this.streakCountEl = document.getElementById('streakCount');
    this.starsEarnedEl = document.getElementById('starsEarned');
    this.questTimerEl = document.getElementById('questTimer');
    this.timerProgressRing = document.getElementById('timerProgressRing');
    this.timerTitleEl = document.getElementById('timerTitle');
    this.timerSubEl = document.getElementById('timerSub');
    this.pausePlayBtn = document.getElementById('pausePlayBtn');
    this.pauseIcon = document.getElementById('pauseIcon');
    this.pauseText = document.getElementById('pauseText');
    this.soundToggleBtn = document.getElementById('soundToggleBtn');
    this.themeToggleBtn = document.getElementById('themeToggleBtn');
    this.constellationBtn = document.getElementById('constellationBtn');
    this.settingsBtn = document.getElementById('settingsBtn');

    // Buddy Switcher
    this.buddySwitchBtn = document.getElementById('buddySwitchBtn');
    this.currentBuddyEmoji = document.getElementById('currentBuddyEmoji');
    this.currentBuddyName = document.getElementById('currentBuddyName');
    this.mascotHorn = document.getElementById('mascotHorn');
    this.mascotCatEars = document.getElementById('mascotCatEars');
    this.mascotWhiskers = document.getElementById('mascotWhiskers');
    this.mascotSvg = document.getElementById('mascotSvg');
    this.mascotEmoji = document.getElementById('mascotEmoji');

    // Quick Operation & Difficulty Bars
    this.quickOpGroup = document.getElementById('quickOpGroup');
    this.quickDifficultyGroup = document.getElementById('quickDifficultyGroup');
    this.mysteryToggleBtn = document.getElementById('mysteryToggleBtn');
    this.trickyToggleBtn = document.getElementById('trickyToggleBtn');
    this.trickyCountBadge = document.getElementById('trickyCountBadge');
    this.tableDrillBar = document.getElementById('tableDrillBar');
    this.tableDrillGroup = document.getElementById('tableDrillGroup');

    // Challenge Card elements
    this.challengeCard = document.getElementById('challengeCard');
    this.opBadge = document.getElementById('opBadge');
    this.opBadgeIcon = document.getElementById('opBadgeIcon');
    this.opBadgeText = document.getElementById('opBadgeText');
    this.leitnerBoxBadge = document.getElementById('leitnerBoxBadge');
    this.equationRow = document.getElementById('equationRow');
    this.firstNumEl = document.getElementById('firstNum');
    this.secondNumEl = document.getElementById('secondNum');
    this.mathOpEl = document.getElementById('mathOp');
    this.mathEqualsEl = document.getElementById('mathEquals');
    this.resultNumEl = document.getElementById('resultNum');
    this.answerSlot = document.getElementById('answerSlot');
    this.answerTextEl = document.getElementById('answerText');
    this.feedbackBanner = document.getElementById('feedbackBanner');
    this.helpBtn = document.getElementById('helpBtn');
    this.helpIcon = document.getElementById('helpIcon');
    this.helpText = document.getElementById('helpText');

    // Keypad
    this.keypad = document.getElementById('keypad');

    // Modals
    this.helpModal = document.getElementById('helpModal');
    this.closeHelpBtn = document.getElementById('closeHelpBtn');
    this.gotItHelpBtn = document.getElementById('gotItHelpBtn');
    this.helpTitle = document.getElementById('helpTitle');
    this.helpContentBody = document.getElementById('helpContentBody');

    this.celebrationModal = document.getElementById('celebrationModal');
    this.celebMainTitle = document.getElementById('celebMainTitle');
    this.celebSubtitle = document.getElementById('celebSubtitle');
    this.celebMascots = document.getElementById('celebMascots');
    this.celebTabConstellationBtn = document.getElementById('celebTabConstellationBtn');
    this.celebTabBadgeBtn = document.getElementById('celebTabBadgeBtn');
    this.celebConstellationPanel = document.getElementById('celebConstellationPanel');
    this.celebBadgePanel = document.getElementById('celebBadgePanel');
    this.celebForgedHeading = document.getElementById('celebForgedHeading');
    this.celebConstellationCanvas = document.getElementById('celebConstellationCanvas');
    this.celebConstellationTitle = document.getElementById('celebConstellationTitle');
    this.celebConstellationBestStar = document.getElementById('celebConstellationBestStar');
    this.celebConstellationLore = document.getElementById('celebConstellationLore');
    this.viewConstellationFromCelebBtn = document.getElementById('viewConstellationFromCelebBtn');
    this.viewBadgeReportFromCelebBtn = document.getElementById('viewBadgeReportFromCelebBtn');
    this.viewSkyFromBadgeBtn = document.getElementById('viewSkyFromBadgeBtn');
    this.backToConstellationBtn = document.getElementById('backToConstellationBtn');
    this.badgeCanvas = document.getElementById('badgeCanvas');
    this.saveBadgeBtn = document.getElementById('saveBadgeBtn');
    this.keepPracticingBtn = document.getElementById('keepPracticingBtn');

    this.badgeGalleryBtn = document.getElementById('badgeGalleryBtn');
    this.galleryModal = document.getElementById('galleryModal');
    this.closeGalleryBtn = document.getElementById('closeGalleryBtn');
    this.galleryTitle = document.getElementById('galleryTitle');
    this.galleryIntro = document.getElementById('galleryIntro');
    this.galleryGrid = document.getElementById('galleryGrid');
    this.galleryGridView = document.getElementById('galleryGridView');
    this.galleryDetailView = document.getElementById('galleryDetailView');
    this.galleryDetailCanvas = document.getElementById('galleryDetailCanvas');
    this.gallerySaveBtn = document.getElementById('gallerySaveBtn');
    this.galleryBackBtn = document.getElementById('galleryBackBtn');

    // Sky Gallery Elements
    this.constellationModal = document.getElementById('constellationModal');
    this.closeConstellationBtn = document.getElementById('closeConstellationBtn');
    this.skyConstellationCount = document.getElementById('skyConstellationCount');
    this.constellationDaysCount = document.getElementById('constellationDaysCount');
    this.currentRankBadge = document.getElementById('currentRankBadge');
    this.skyViewDomeBtn = document.getElementById('skyViewDomeBtn');
    this.skyViewCardsBtn = document.getElementById('skyViewCardsBtn');
    this.skyDomeView = document.getElementById('skyDomeView');
    this.skyCardsView = document.getElementById('skyCardsView');
    this.skyCardsGrid = document.getElementById('skyCardsGrid');
    this.skyCanvasContainer = document.getElementById('skyCanvasContainer');
    this.constellationCanvas = document.getElementById('constellationCanvas');
    this.skyConstellationSpotlight = document.getElementById('skyConstellationSpotlight');
    this.spotlightIcon = document.getElementById('spotlightIcon');
    this.spotlightTitle = document.getElementById('spotlightTitle');
    this.spotlightEnglish = document.getElementById('spotlightEnglish');
    this.spotlightStar = document.getElementById('spotlightStar');
    this.spotlightLore = document.getElementById('spotlightLore');
    this.spotlightStatus = document.getElementById('spotlightStatus');
    this.closeSpotlightBtn = document.getElementById('closeSpotlightBtn');
    this.centerSpotlightBtn = document.getElementById('centerSpotlightBtn');
    this.constellationRibbon = document.getElementById('constellationRibbon');
    this.skyZoomInBtn = document.getElementById('skyZoomInBtn');
    this.skyZoomOutBtn = document.getElementById('skyZoomOutBtn');
    this.skyResetBtn = document.getElementById('skyResetBtn');
    this.saveSkySnapshotBtn = document.getElementById('saveSkySnapshotBtn');
    this.testCompleteQuestBtn = document.getElementById('testCompleteQuestBtn');

    // Sky gallery interaction state
    this.constellationAnimTimer = null;
    this.skyRafId = null;
    this.activeConstellation = null;
    this.isSkyDragging = false;
    this.skyDragStartX = 0;
    this.skyDragStartY = 0;
    this.skyDragStartPanX = 0;
    this.skyDragStartPanY = 0;
    this.skyHasDragged = false;
    this.skyViewMode = 'sky';
    window.starQuestApp = this;

    // Fact Mastery Garden Modal (Leitner tracking)
    this.masteryGardenBtn = document.getElementById('masteryGardenBtn');
    this.gardenCountEl = document.getElementById('gardenCount');
    this.gardenModal = document.getElementById('gardenModal');
    this.closeGardenBtn = document.getElementById('closeGardenBtn');
    this.closeGardenOkBtn = document.getElementById('closeGardenOkBtn');
    this.gardenLearningCount = document.getElementById('gardenLearningCount');
    this.gardenGrowingCount = document.getElementById('gardenGrowingCount');
    this.gardenMasteredCount = document.getElementById('gardenMasteredCount');
    this.gardenMasteredList = document.getElementById('gardenMasteredList');
    this.gardenGrowingTitle = document.getElementById('gardenGrowingTitle');
    this.gardenGrowingList = document.getElementById('gardenGrowingList');
    this.gardenTabMul = document.getElementById('gardenTabMul');
    this.gardenTabDiv = document.getElementById('gardenTabDiv');
    this.gardenTabList = document.getElementById('gardenTabList');
    this.gardenGridView = document.getElementById('gardenGridView');
    this.gardenListView = document.getElementById('gardenListView');
    this.masteryGrid = document.getElementById('masteryGrid');
    this.gardenCellInfo = document.getElementById('gardenCellInfo');
    this.gardenTrickyBtn = document.getElementById('gardenTrickyBtn');
    this.gardenTab = 'mul';

    this.skyTableMasteryBar = document.getElementById('skyTableMasteryBar');

    this.tableMasteryModal = document.getElementById('tableMasteryModal');
    this.tableMasteryTitle = document.getElementById('tableMasteryTitle');
    this.tableMasterySubtitle = document.getElementById('tableMasterySubtitle');
    this.tableMasteryCanvas = document.getElementById('tableMasteryCanvas');
    this.tableMasteryConstTitle = document.getElementById('tableMasteryConstTitle');
    this.tableMasteryConstStar = document.getElementById('tableMasteryConstStar');
    this.tableMasterySkyBtn = document.getElementById('tableMasterySkyBtn');
    this.tableMasteryCloseBtn = document.getElementById('tableMasteryCloseBtn');
    this.tableMasteryAnimTimer = null;
    this.pausedByTableMastery = false;

    this.welcomeModal = document.getElementById('welcomeModal');
    this.welcomeForm = document.getElementById('welcomeForm');
    this.welcomeNameInput = document.getElementById('welcomeNameInput');
    this.playerNameInput = document.getElementById('playerNameInput');

    this.settingsModal = document.getElementById('settingsModal');
    this.closeSettingsBtn = document.getElementById('closeSettingsBtn');
    this.saveSettingsBtn = document.getElementById('saveSettingsBtn');
    this.modalDifficultySelect = document.getElementById('modalDifficultySelect');
    this.modalBuddySelect = document.getElementById('modalBuddySelect');
    this.dailyMinutesSelect = document.getElementById('dailyMinutesSelect');
    this.settingOpAdd = document.getElementById('settingOpAdd');
    this.settingOpSub = document.getElementById('settingOpSub');
    this.settingOpMul = document.getElementById('settingOpMul');
    this.settingOpDiv = document.getElementById('settingOpDiv');
    this.settingsTableGrid = document.getElementById('settingsTableGrid');
    this.addMaxSumSelect = document.getElementById('addMaxSum');
    this.resetTodayBtn = document.getElementById('resetTodayBtn');
    this.resetAllDataBtn = document.getElementById('resetAllDataBtn');
  }

  loadState() {
    // 0. One-time switch to the Arcade look with Derpy as buddy (the player can still change both)
    if (!localStorage.getItem('lyra_arcade_makeover')) {
      localStorage.setItem('lyra_theme', 'arcade');
      localStorage.setItem('lyra_active_buddy', 'derpy');
      localStorage.setItem('lyra_arcade_makeover', 'done');
    }

    // 1. Theme
    const savedTheme = localStorage.getItem('lyra_theme') || 'arcade';
    document.body.setAttribute('data-theme', savedTheme);
    this.currentThemeIndex = this.themes.indexOf(savedTheme);
    if (this.currentThemeIndex === -1) this.currentThemeIndex = 0;

    // 2. Sound state icon
    if (window.soundEngine && window.soundEngine.isMuted) {
      this.soundToggleBtn.textContent = '🔇';
    }

    // 3. Buddy Companion (Unicorn / Cat / Caticorn / Star)
    const savedBuddy = localStorage.getItem('lyra_active_buddy') || 'derpy';
    const foundIdx = this.buddies.findIndex(b => b.id === savedBuddy);
    this.currentBuddyIndex = foundIdx !== -1 ? foundIdx : 0;
    this.applyBuddyVisuals();

    // 4. Sticky Operation Pill selection
    const currentOp = window.mathEngine.settings.selectedOp || 'mixed';
    this.quickOpGroup.querySelectorAll('.op-pill').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.op === currentOp);
    });
    this.updateDrillBar();

    // 5. Sticky Difficulty Preset + Mystery & Tricky Mode toggles
    const currentDiff = window.mathEngine.settings.difficulty || 'medium';
    this.quickDifficultyGroup.querySelectorAll('.diff-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.diff === currentDiff);
    });
    this.syncModeTogglePills();
    this.updateTrickyCount();
    if (window.constellationManager) {
      window.constellationManager.syncMasteredTablesFromEngine(window.mathEngine);
    }

    // 6. Streak & constellation tracking
    const todayStr = localDateStr();
    const lastPlayedDate = localStorage.getItem('lyra_last_played_date');
    let streak = parseInt(localStorage.getItem('lyra_streak_count') || '1', 10);
    let constellationDays = parseInt(localStorage.getItem('lyra_constellation_days') || '1', 10);

    if (lastPlayedDate) {
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      const yesterdayStr = localDateStr(yesterday);

      if (lastPlayedDate !== yesterdayStr && lastPlayedDate !== todayStr) {
        streak = 1;
      }
    }

    this.streak = streak;
    this.constellationDays = constellationDays;
    this.streakCountEl.textContent = this.streak;

    // 7. Timer recovery
    const settings = window.mathEngine.settings;
    this.totalQuestSeconds = (settings.dailyMinutes || 5) * 60;

    const savedTimerDate = localStorage.getItem('lyra_timer_date');
    const savedRemaining = localStorage.getItem('lyra_timer_remaining');
    const questDone = localStorage.getItem('lyra_quest_done_today') === 'true';

    if (savedTimerDate === todayStr && savedRemaining !== null) {
      this.remainingSeconds = parseInt(savedRemaining, 10);
      this.questCompletedToday = questDone;
      if (this.questCompletedToday) {
        this.timerTitleEl.textContent = "Quest Cleared! 🏆";
        this.timerSubEl.textContent = "Bonus round: keep earning XP!";
      }
    } else {
      this.remainingSeconds = this.totalQuestSeconds;
      this.questCompletedToday = false;
      localStorage.setItem('lyra_quest_done_today', 'false');
    }

    if (!this.questCompletedToday) {
      this.timerTitleEl.textContent = `Daily Quest: ${settings.dailyMinutes || 5} Minutes`;
    }
    this.updateTimerDisplay();

    // 8. Stars earned today
    const savedStars = localStorage.getItem('lyra_stars_today');
    const starsDate = localStorage.getItem('lyra_stars_date');
    this.starsToday = (starsDate === todayStr && savedStars) ? parseInt(savedStars, 10) : 0;
    this.starsEarnedEl.textContent = this.starsToday;
  }

  setupEventListeners() {
    // Sound Toggle
    this.soundToggleBtn.addEventListener('click', () => {
      const isMuted = window.soundEngine.toggleMute();
      this.soundToggleBtn.textContent = isMuted ? '🔇' : '🔊';
      if (!isMuted) window.soundEngine.playKeyClick();
    });

    // Theme Toggle (Cycles Unicorn -> Cat -> Nebula -> Candy)
    this.themeToggleBtn.addEventListener('click', () => {
      this.currentThemeIndex = (this.currentThemeIndex + 1) % this.themes.length;
      const nextTheme = this.themes[this.currentThemeIndex];
      document.body.setAttribute('data-theme', nextTheme);
      localStorage.setItem('lyra_theme', nextTheme);
      if (window.soundEngine) window.soundEngine.playKeyClick();
      if (window.easterEggs) {
        window.easterEggs.showMascotMessage(`🎨 Theme: ${nextTheme.toUpperCase()}!`, 2000);
      }
    });

    // Buddy Switcher (Click to cycle Unicorn, Cat, Caticorn, Star)
    this.buddySwitchBtn.addEventListener('click', () => {
      this.currentBuddyIndex = (this.currentBuddyIndex + 1) % this.buddies.length;
      this.applyBuddyVisuals();
      const buddy = this.buddies[this.currentBuddyIndex];
      localStorage.setItem('lyra_active_buddy', buddy.id);

      if (buddy.id === 'cat' && window.soundEngine) {
        window.soundEngine.playCatMeow();
      } else if ((buddy.id === 'unicorn' || buddy.id === 'pixel') && window.soundEngine) {
        window.soundEngine.playUnicornSparkle();
      } else if (window.soundEngine) {
        window.soundEngine.playKeyClick();
      }

      if (window.easterEggs) {
        window.easterEggs.showMascotMessage(buddy.speech, 3000);
      }
    });

    // Quick Operation Selector (Sticky single-operation pill buttons)
    this.quickOpGroup.addEventListener('click', (e) => {
      const pill = e.target.closest('.op-pill');
      if (!pill) return;
      const op = pill.dataset.op;

      this.quickOpGroup.querySelectorAll('.op-pill').forEach(p => p.classList.remove('active'));
      pill.classList.add('active');

      window.mathEngine.setOperation(op);
      if (window.soundEngine) window.soundEngine.playKeyClick();

      const messages = {
        'mixed': '🎲 Mixed Mode unlocked! Adding, subtracting, multiplying & dividing!',
        'add': '➕ Adding Mode: GO! Pick fact groups to drill! 🎯',
        'sub': '➖ Subtracting Mode: GO! Pick fact groups to drill! 🎯',
        'mul': '✖️ Multiplying Mode: GO! Pick tables to drill! 🎯',
        'div': '➗ Dividing Mode: GO! Pick divisors to drill! 🎯'
      };
      if (window.easterEggs) window.easterEggs.showMascotMessage(messages[op] || '', 2500);

      this.syncModeTogglePills();
      this.updateDrillBar();
      this.nextProblem();
    });

    // Mystery Mode & Tricky Facts toggles
    if (this.mysteryToggleBtn) {
      this.mysteryToggleBtn.addEventListener('click', () => {
        const next = !window.mathEngine.settings.mysteryMode;
        window.mathEngine.setMysteryMode(next);
        this.syncModeTogglePills();
        if (window.soundEngine) window.soundEngine.playKeyClick();
        if (window.easterEggs) {
          window.easterEggs.showMascotMessage(
            next ? '❓ Mystery Mode ON! Find the missing number!' : '✨ Mystery Mode OFF! Back to classic equations.',
            2600
          );
        }
        this.nextProblem();
      });
    }

    const toggleTrickyMode = () => {
      const currentlyOn = !!window.mathEngine.settings.trickyMode;
      const trickyCount = window.mathEngine.getTrickyPool().length;
      if (!currentlyOn && trickyCount === 0) {
        if (window.soundEngine) window.soundEngine.playKeyClick();
        if (window.easterEggs) {
          window.easterEggs.showMascotMessage("✨ No tricky facts right now — you're crushing it!", 2600);
        }
        return false;
      }
      const next = !currentlyOn;
      window.mathEngine.setTrickyMode(next);
      this.syncModeTogglePills();
      this.updateDrillBar();
      if (window.soundEngine) window.soundEngine.playKeyClick();
      if (window.easterEggs) {
        window.easterEggs.showMascotMessage(
          next ? `🎯 Tricky Facts Drill! ${trickyCount} fact${trickyCount === 1 ? '' : 's'} to level up!` : '🎲 Back to regular practice!',
          2600
        );
      }
      this.nextProblem();
      return true;
    };

    if (this.trickyToggleBtn) {
      this.trickyToggleBtn.addEventListener('click', toggleTrickyMode);
    }
    if (this.gardenTrickyBtn) {
      this.gardenTrickyBtn.addEventListener('click', () => {
        if (!window.mathEngine.settings.trickyMode) {
          if (toggleTrickyMode()) this.closeGardenModal();
        } else {
          this.closeGardenModal();
        }
      });
    }

    // Mastery Garden Tabs
    if (this.gardenTabMul) this.gardenTabMul.addEventListener('click', () => this.switchGardenTab('mul'));
    if (this.gardenTabDiv) this.gardenTabDiv.addEventListener('click', () => this.switchGardenTab('div'));
    if (this.gardenTabList) this.gardenTabList.addEventListener('click', () => this.switchGardenTab('list'));

    // Table Mastery Bonus Modal actions
    if (this.tableMasteryCloseBtn) {
      this.tableMasteryCloseBtn.addEventListener('click', () => this.closeTableMasteryModal());
    }
    if (this.tableMasterySkyBtn) {
      this.tableMasterySkyBtn.addEventListener('click', () => {
        const targetId = this.tableMasteryConstId || null;
        this.closeTableMasteryModal();
        this.openConstellationModal(targetId);
      });
    }

    // Drill picker (Just Multiplying / Dividing / Adding / Subtracting): tap to add or remove picks
    this.tableDrillGroup.addEventListener('click', (e) => {
      const btn = e.target.closest('.drill-btn');
      if (!btn) return;
      const op = window.mathEngine.settings.selectedOp;
      const pick = btn.dataset.pick === 'all' ? 'all' : ((op === 'mul' || op === 'div') ? parseInt(btn.dataset.pick, 10) : btn.dataset.pick);
      window.mathEngine.toggleDrill(op, pick);
      this.updateDrillBar();
      if (window.soundEngine) window.soundEngine.playKeyClick();

      const drill = window.mathEngine.activeDrill;
      const msg = !drill
        ? '🎲 All of them! Mix it up!'
        : ((op === 'mul' || op === 'div') ? `🎯 Drilling the ${drill.label}!` : `🎯 Drilling ${drill.label}!`);
      if (window.easterEggs) window.easterEggs.showMascotMessage(msg, 2500);

      this.nextProblem();
    });

    // Quick Difficulty Presets (Sticky: Gentle, Just Right, Challenge)
    this.quickDifficultyGroup.addEventListener('click', (e) => {
      const btn = e.target.closest('.diff-btn');
      if (!btn) return;
      const diff = btn.dataset.diff;

      this.quickDifficultyGroup.querySelectorAll('.diff-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');

      window.mathEngine.setDifficulty(diff);
      if (window.soundEngine) window.soundEngine.playKeyClick();

      const diffMsg = {
        'gentle': '🐣 Easy Mode: Facts within 10 & cozy tables!',
        'medium': '🎮 Normal Mode: Grade 3 facts through 12×12 & 144÷12!',
        'challenge': '👾 BOSS MODE: Bigger sums and power tables!'
      };
      if (window.easterEggs) window.easterEggs.showMascotMessage(diffMsg[diff] || '', 2500);

      this.nextProblem();
    });

    // Constellation Modal
    this.constellationBtn.addEventListener('click', () => this.openConstellationModal());
    this.closeConstellationBtn.addEventListener('click', () => this.closeConstellationModal());

    // Badge Gallery Modal
    this.badgeGalleryBtn.addEventListener('click', () => this.openGalleryModal());
    this.closeGalleryBtn.addEventListener('click', () => this.galleryModal.classList.add('hidden'));
    this.galleryBackBtn.addEventListener('click', () => this.showGalleryGrid());
    this.gallerySaveBtn.addEventListener('click', () => this.saveGalleryBadge());

    // Fact Mastery Garden Modal
    if (this.masteryGardenBtn) {
      this.masteryGardenBtn.addEventListener('click', () => this.openGardenModal());
    }
    if (this.closeGardenBtn) {
      this.closeGardenBtn.addEventListener('click', () => this.closeGardenModal());
    }
    if (this.closeGardenOkBtn) {
      this.closeGardenOkBtn.addEventListener('click', () => this.closeGardenModal());
    }

    // Welcome card: save the player's name and start the quest
    this.welcomeForm.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!this.savePlayerName(this.welcomeNameInput.value)) return;
      this.welcomeModal.classList.add('hidden');
      if (window.soundEngine) window.soundEngine.playCorrect(3);
      if (window.easterEggs) {
        window.easterEggs.burstConfetti(60);
        window.easterEggs.showMascotMessage(this.buddies[this.currentBuddyIndex].speech, 3500);
      }
    });

    // Settings Modal
    this.settingsBtn.addEventListener('click', () => this.openSettingsModal());
    this.closeSettingsBtn.addEventListener('click', () => this.closeSettingsModal());
    this.saveSettingsBtn.addEventListener('click', () => this.saveSettingsFromModal());
    this.resetTodayBtn.addEventListener('click', () => this.resetTodayTimer());
    this.resetAllDataBtn.addEventListener('click', () => this.resetAllData());

    // Keep Settings preset dropdown in sync with table & sum controls
    this.modalDifficultySelect.addEventListener('change', () => {
      const diff = this.modalDifficultySelect.value;
      const presets = {
        gentle: { maxSum: 10, tables: [0, 1, 2, 5, 10] },
        medium: { maxSum: 20, tables: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] },
        challenge: { maxSum: 100, tables: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] }
      };
      const preset = presets[diff];
      if (!preset) return;
      this.addMaxSumSelect.value = String(preset.maxSum);
      this.settingsTableGrid.querySelectorAll('.table-toggle-btn').forEach((btn, idx) => {
        btn.classList.toggle('active', preset.tables.includes(idx));
      });
    });

    this.addMaxSumSelect.addEventListener('change', () => {
      this.modalDifficultySelect.value = 'custom';
    });

    // Backdrop click-to-dismiss for modals
    [
      [this.helpModal, () => this.closeHelpModal()],
      [this.gardenModal, () => this.closeGardenModal()],
      [this.constellationModal, () => this.closeConstellationModal()],
      [this.galleryModal, () => this.galleryModal.classList.add('hidden')],
      [this.settingsModal, () => this.closeSettingsModal()],
      [this.celebrationModal, () => this.celebrationModal.classList.add('hidden')],
      [this.tableMasteryModal, () => this.closeTableMasteryModal()]
    ].forEach(([modal, closeFn]) => {
      if (modal) {
        modal.addEventListener('click', (e) => {
          if (e.target === modal) closeFn();
        });
      }
    });

    // Resize sky canvas when viewport changes while gallery is open
    window.addEventListener('resize', () => {
      if (this.constellationModal && !this.constellationModal.classList.contains('hidden')) {
        this.resizeSkyCanvas();
      }
    });

    // Pause / Play Timer
    this.pausePlayBtn.addEventListener('click', () => this.togglePauseTimer());

    // Keypad Touch / Click Listeners
    if (this.keypad) {
      this.keypad.addEventListener('click', (e) => {
        const btn = e.target.closest('.key-btn');
        if (!btn) return;
        const key = btn.dataset.key;
        this.handleKeyInput(key);

        btn.classList.add('key-pressed');
        setTimeout(() => btn.classList.remove('key-pressed'), 120);
      });
    }

    // Physical Keyboard Listener
    window.addEventListener('keydown', (e) => {
      if (e.target.tagName === 'SELECT' || e.target.tagName === 'INPUT') return;

      if (e.key === 'Escape') {
        const welcomeOnly = this.welcomeModal && !this.welcomeModal.classList.contains('hidden') && !playerName();
        if (!welcomeOnly) this.closeAllModals();
        return;
      }

      if (this.isAnyModalOpen()) return;

      if (e.key >= '0' && e.key <= '9') {
        this.handleKeyInput(e.key);
      } else if (e.key === 'Backspace') {
        this.handleKeyInput('Backspace');
      } else if (e.key === 'Enter') {
        // Enter always submits, never re-clicks a focused op/level/drill button
        e.preventDefault();
        this.handleKeyInput('Enter');
      } else if (e.key.toLowerCase() === 'h') {
        this.openHelpModal();
      }
    });

    // Help Button
    this.helpBtn.addEventListener('click', () => this.openHelpModal());
    this.closeHelpBtn.addEventListener('click', () => this.closeHelpModal());
    this.gotItHelpBtn.addEventListener('click', () => this.closeHelpModal());

    // Celebration modal actions
    if (this.celebTabConstellationBtn) {
      this.celebTabConstellationBtn.addEventListener('click', () => this.switchCelebTab('constellation'));
    }
    if (this.celebTabBadgeBtn) {
      this.celebTabBadgeBtn.addEventListener('click', () => this.switchCelebTab('badge'));
    }
    if (this.viewBadgeReportFromCelebBtn) {
      this.viewBadgeReportFromCelebBtn.addEventListener('click', () => this.switchCelebTab('badge'));
    }
    if (this.backToConstellationBtn) {
      this.backToConstellationBtn.addEventListener('click', () => this.switchCelebTab('constellation'));
    }
    if (this.viewSkyFromBadgeBtn) {
      this.viewSkyFromBadgeBtn.addEventListener('click', () => {
        this.celebrationModal.classList.add('hidden');
        this.openConstellationModal(this.activeConstellation ? this.activeConstellation.id : null);
      });
    }
    this.viewConstellationFromCelebBtn.addEventListener('click', () => {
      this.celebrationModal.classList.add('hidden');
      this.openConstellationModal(this.activeConstellation ? this.activeConstellation.id : null);
    });
    this.keepPracticingBtn.addEventListener('click', () => {
      this.celebrationModal.classList.add('hidden');
    });
    this.saveBadgeBtn.addEventListener('click', () => this.saveBadge());

    // Setup Sky Gallery toolbar & viewport interactions
    this.setupSkyGalleryEvents();

    if (this.testCompleteQuestBtn) {
      this.testCompleteQuestBtn.addEventListener('click', () => {
        this.settingsModal.classList.add('hidden');
        this.completeDailyQuest();
      });
    }
  }

  syncModeTogglePills() {
    const mysteryOn = !!window.mathEngine.settings.mysteryMode;
    const trickyOn = !!window.mathEngine.settings.trickyMode;
    if (this.mysteryToggleBtn) {
      this.mysteryToggleBtn.classList.toggle('active', mysteryOn);
      this.mysteryToggleBtn.setAttribute('aria-pressed', String(mysteryOn));
    }
    if (this.trickyToggleBtn) {
      this.trickyToggleBtn.classList.toggle('active', trickyOn);
      this.trickyToggleBtn.setAttribute('aria-pressed', String(trickyOn));
    }
  }

  updateTrickyCount() {
    const count = window.mathEngine.getTrickyPool().length;
    if (this.trickyCountBadge) {
      this.trickyCountBadge.textContent = String(count);
      this.trickyCountBadge.classList.toggle('hidden', count === 0);
    }
    if (this.gardenTrickyBtn) {
      this.gardenTrickyBtn.classList.toggle('hidden', count === 0);
      this.gardenTrickyBtn.textContent = `🎯 Practice Tricky Facts (${count})`;
    }
    if (window.mathEngine.settings.trickyMode && count === 0) {
      window.mathEngine.setTrickyMode(false);
      this.syncModeTogglePills();
      this.updateDrillBar();
      if (window.easterEggs) {
        window.easterEggs.showMascotMessage('🎉 All Tricky Facts leveled up! You did it!', 3000);
      }
    }
  }

  // Build the drill buttons for the current operation (hidden in Mixed or Tricky mode)
  updateDrillBar() {
    const engine = window.mathEngine;
    const op = engine.settings.selectedOp;
    const hideBar = op === 'mixed' || !!engine.settings.trickyMode;
    this.tableDrillBar.classList.toggle('hidden', hideBar);
    if (hideBar) return;

    const picks = engine.settings.drills[op] || [];
    let options;
    if (op === 'mul') {
      options = Array.from({ length: 13 }, (_, t) => ({ pick: t, name: String(t) }));
    } else if (op === 'div') {
      options = Array.from({ length: 12 }, (_, i) => ({ pick: i + 1, name: `÷${i + 1}` }));
    } else {
      options = engine.drillGroups[op].map(g => ({ pick: g.id, name: g.name, example: g.example }));
    }

    this.tableDrillBar.classList.toggle('groups', op === 'add' || op === 'sub');
    this.tableDrillGroup.innerHTML = '';
    [{ pick: 'all', name: 'All' }, ...options].forEach(o => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'drill-btn';
      btn.dataset.pick = o.pick;
      const on = o.pick === 'all' ? picks.length === 0 : picks.includes(o.pick);
      btn.classList.toggle('active', on);
      btn.setAttribute('aria-pressed', on);
      btn.textContent = o.name;
      if (o.example) {
        const ex = document.createElement('span');
        ex.className = 'drill-example';
        ex.textContent = o.example;
        btn.appendChild(ex);
      }
      this.tableDrillGroup.appendChild(btn);
    });
  }

  applyBuddyVisuals() {
    const buddy = this.buddies[this.currentBuddyIndex];
    this.currentBuddyEmoji.textContent = buddy.emoji;
    this.currentBuddyName.textContent = buddy.name;

    // Costumed star mascot vs. big emoji mascot
    this.mascotSvg.classList.toggle('hidden', !buddy.svg);
    this.mascotEmoji.classList.toggle('hidden', !!buddy.svg);
    this.mascotEmoji.textContent = buddy.emoji;

    const horn = this.mascotHorn;
    const catEars = this.mascotCatEars;
    const whiskers = this.mascotWhiskers;

    if (buddy.id === 'unicorn') {
      if (horn) horn.classList.remove('hidden');
      if (catEars) catEars.classList.add('hidden');
      if (whiskers) whiskers.classList.add('hidden');
    } else if (buddy.id === 'cat') {
      if (horn) horn.classList.add('hidden');
      if (catEars) catEars.classList.remove('hidden');
      if (whiskers) whiskers.classList.remove('hidden');
    } else if (buddy.id === 'caticorn') {
      if (horn) horn.classList.remove('hidden');
      if (catEars) catEars.classList.remove('hidden');
      if (whiskers) whiskers.classList.remove('hidden');
    } else {
      if (horn) horn.classList.add('hidden');
      if (catEars) catEars.classList.add('hidden');
      if (whiskers) whiskers.classList.add('hidden');
    }
  }

  isAnyModalOpen() {
    return [
      this.welcomeModal,
      this.helpModal,
      this.celebrationModal,
      this.constellationModal,
      this.settingsModal,
      this.gardenModal,
      this.galleryModal,
      this.tableMasteryModal
    ].some(m => m && !m.classList.contains('hidden'));
  }

  closeAllModals() {
    this.helpModal.classList.add('hidden');
    this.celebrationModal.classList.add('hidden');
    if (this.constellationAnimTimer) {
      cancelAnimationFrame(this.constellationAnimTimer);
      this.constellationAnimTimer = null;
    }
    this.closeTableMasteryModal();
    this.closeConstellationModal();
    this.settingsModal.classList.add('hidden');
    if (this.gardenModal) this.gardenModal.classList.add('hidden');
    this.galleryModal.classList.add('hidden');
  }

  // =========================================================================
  // Game Loop & Input Handling
  // =========================================================================

  nextProblem() {
    this.isChecking = false;
    this.inputBuffer = '';
    this.answerTextEl.textContent = '';
    this.feedbackBanner.textContent = '';
    this.feedbackBanner.className = 'feedback-banner';

    this.currentProblem = window.mathEngine.generateProblem('daily');
    this.problemStartedAt = Date.now();
    this.problemHadMistake = false;
    this.problemPeeked = false;
    this.setHintLocked(true);
    this.renderProblem();
    this.updateMasteryCount();
    this.updateTrickyCount();
  }

  renderProblem() {
    const p = this.currentProblem;
    const pos = p.missingPos || 'result';
    const baseNum1 = p.baseNum1 !== undefined ? p.baseNum1 : p.num1;
    const baseNum2 = p.baseNum2 !== undefined ? p.baseNum2 : p.num2;
    const baseAnswer = p.baseAnswer !== undefined ? p.baseAnswer : p.answer;

    this.mathOpEl.textContent = p.opSymbol;
    this.opBadgeIcon.textContent = p.badgeIcon;
    this.opBadgeText.textContent = pos !== 'result' ? `${p.opName} · ❓ Mystery` : p.opName;

    if (this.equationRow && this.resultNumEl && this.mathEqualsEl) {
      this.answerSlot.classList.toggle('mystery-slot', pos !== 'result');
      if (pos === 'first') {
        this.secondNumEl.textContent = baseNum2;
        this.resultNumEl.textContent = baseAnswer;
        this.resultNumEl.classList.remove('hidden');
        this.equationRow.replaceChildren(this.answerSlot, this.mathOpEl, this.secondNumEl, this.mathEqualsEl, this.resultNumEl);
      } else if (pos === 'second') {
        this.firstNumEl.textContent = baseNum1;
        this.resultNumEl.textContent = baseAnswer;
        this.resultNumEl.classList.remove('hidden');
        this.equationRow.replaceChildren(this.firstNumEl, this.mathOpEl, this.answerSlot, this.mathEqualsEl, this.resultNumEl);
      } else {
        this.firstNumEl.textContent = baseNum1;
        this.secondNumEl.textContent = baseNum2;
        this.resultNumEl.classList.add('hidden');
        this.equationRow.replaceChildren(this.firstNumEl, this.mathOpEl, this.secondNumEl, this.mathEqualsEl, this.answerSlot);
      }
    } else {
      this.firstNumEl.textContent = baseNum1;
      this.secondNumEl.textContent = baseNum2;
    }

    // Show Leitner box status on the problem badge
    if (this.leitnerBoxBadge) {
      const boxLabels = { 1: '🌱 Lv.1 Learning', 2: '🌿 Lv.2 Growing', 3: '🌟 MAX Mastered' };
      this.leitnerBoxBadge.textContent = boxLabels[p.box] || boxLabels[1];
    }
  }

  handleKeyInput(key) {
    if (this.isChecking) return;

    if (key >= '0' && key <= '9') {
      if (this.inputBuffer.length < 4) {
        this.inputBuffer += key;
        this.answerTextEl.textContent = this.inputBuffer;
        if (window.soundEngine) window.soundEngine.playKeyClick();
        // No auto-check — the player must always press GO/Enter
      }
    } else if (key === 'Backspace') {
      if (this.inputBuffer.length > 0) {
        this.inputBuffer = this.inputBuffer.slice(0, -1);
        this.answerTextEl.textContent = this.inputBuffer;
        if (window.soundEngine) window.soundEngine.playKeyClick();
      }
    } else if (key === 'Enter') {
      if (this.inputBuffer.length > 0) {
        this.checkAnswer();
      }
    }
  }

  checkAnswer() {
    if (this.isChecking || this.inputBuffer.length === 0) return;
    this.isChecking = true;
    this.sessionAttemptCount++;

    const entered = parseInt(this.inputBuffer, 10);
    const correct = this.currentProblem.answer;

    if (entered === correct) {
      this.handleCorrectAnswer();
    } else {
      this.handleIncorrectAnswer();
    }
  }

  handleCorrectAnswer() {
    this.sessionSolvedCount++;
    this.comboCount++;
    this.starsToday++;
    this.starsEarnedEl.textContent = this.starsToday;

    const todayStr = localDateStr();
    localStorage.setItem('lyra_stars_today', this.starsToday);
    localStorage.setItem('lyra_stars_date', todayStr);

    // Record correct answer in Leitner system, unless she peeked at Show Me on this problem:
    // a peeked answer doesn't move the fact toward Mastered (it stays in Lv.1 for more practice)
    const rec = this.problemPeeked ? null : window.mathEngine.recordAnswer(this.currentProblem, true);
    window.badgeMaker.recordCorrect(this.currentProblem, {
      firstTry: !this.problemHadMistake,
      ms: Date.now() - this.problemStartedAt,
      combo: this.comboCount,
      boxBefore: this.currentProblem.box,
      boxAfter: rec ? rec.box : this.currentProblem.box
    });

    if (window.soundEngine) {
      window.soundEngine.playCorrect(this.comboCount);
    }

    this.challengeCard.classList.add('correct-flash');
    const buddy = this.buddies[this.currentBuddyIndex];
    const cheers = [
      "🎮 GG, {name}!",
      "⚡ +1 XP! Level up!",
      "💥 Critical hit!",
      "🕹️ Pro gamer move!",
      "🏆 Nailed it!",
      "✨ Flawless!",
      `${buddy.emoji} ${buddy.name} says: EPIC!`
    ];
    let cheer = cheers[Math.floor(Math.random() * cheers.length)];
    if (this.comboCount >= 3) cheer = `🔥 COMBO x${this.comboCount}! ${cheer}`;
    this.feedbackBanner.textContent = withName(cheer);
    this.feedbackBanner.className = 'feedback-banner success';

    if (this.comboCount % 5 === 0 && window.easterEggs) {
      window.easterEggs.burstConfetti(45);
    }

    // Check if completing this fact mastered an entire × or ÷ table (1–12)!
    let newlyMasteredTable = null;
    if (rec && rec.box === 3 && this.currentProblem.box !== 3 && window.constellationManager) {
      const opType = this.currentProblem.opType;
      const b1 = this.currentProblem.baseNum1 !== undefined ? this.currentProblem.baseNum1 : this.currentProblem.num1;
      const b2 = this.currentProblem.baseNum2 !== undefined ? this.currentProblem.baseNum2 : this.currentProblem.num2;
      let candidateTables = [];
      if (opType === 'mul') {
        candidateTables = [...new Set([b1, b2])].filter(n => n >= 1 && n <= 12);
      } else if (opType === 'div') {
        candidateTables = [b2].filter(n => n >= 1 && n <= 12);
      }
      for (const t of candidateTables) {
        if (window.mathEngine.leitner.getTableMastery(opType, t).isMastered) {
          const res = window.constellationManager.recordTableMastery(opType, t);
          if (res) {
            newlyMasteredTable = res;
            this.constellationDays = res.forgeRes.totalUnlocked;
            localStorage.setItem('lyra_constellation_days', this.constellationDays);
            break;
          }
        }
      }
    }

    setTimeout(() => {
      this.challengeCard.classList.remove('correct-flash');
      this.nextProblem();
      if (newlyMasteredTable) {
        this.showTableMasteryModal(newlyMasteredTable.tableEntry, newlyMasteredTable.forgeRes);
      }
    }, 550);
  }

  // CELEBRATE MISTAKES! Joyful, growth mindset, and silly encouragement
  handleIncorrectAnswer() {
    this.comboCount = 0;
    
    // Play upbeat cartoon boing instead of any error buzz
    if (window.soundEngine) {
      window.soundEngine.playEncourageBoing();
    }

    // Record incorrect answer in Leitner system (drops gently back to Box 1)
    window.mathEngine.recordAnswer(this.currentProblem, false);
    window.badgeMaker.recordMistake(this.currentProblem);
    this.problemHadMistake = true;
    this.setHintLocked(false);

    // Playful gentle glow (zero red, zero shaking)
    this.challengeCard.classList.add('gentle-mistake');
    this.answerSlot.classList.add('gentle-mistake');

    // Cheerful mistake celebration message
    const cheer = window.easterEggs
      ? window.easterEggs.getMistakeEncouragement()
      : "🌱 Brain stretch! You're super close! Try again 💡";

    this.feedbackBanner.textContent = cheer;
    this.feedbackBanner.className = 'feedback-banner mistake-cheer';

    // Spawn 10 little heart/star particles for effort
    if (window.easterEggs) {
      window.easterEggs.burstConfetti(12, ['#ffd166', '#ff70a6', '#00f5d4']);
    }

    setTimeout(() => {
      this.challengeCard.classList.remove('gentle-mistake');
      this.answerSlot.classList.remove('gentle-mistake');
      this.inputBuffer = '';
      this.answerTextEl.textContent = '';
      this.isChecking = false;
    }, 650);
  }

  // =========================================================================
  // 5-Minute Daily Quest Timer
  // =========================================================================

  startQuestTimer() {
    if (this.timerInterval) clearInterval(this.timerInterval);

    this.timerInterval = setInterval(() => {
      // Timer waits while the welcome card is asking for a name
      if (this.isPaused || this.questCompletedToday || !playerName()) return;

      this.remainingSeconds--;
      this.updateTimerDisplay();

      const todayStr = localDateStr();
      localStorage.setItem('lyra_timer_remaining', this.remainingSeconds);
      localStorage.setItem('lyra_timer_date', todayStr);

      if (this.remainingSeconds <= 0) {
        this.completeDailyQuest();
      }
    }, 1000);
  }

  updateTimerDisplay() {
    const mins = Math.floor(Math.max(0, this.remainingSeconds) / 60);
    const secs = Math.max(0, this.remainingSeconds) % 60;
    this.questTimerEl.textContent = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

    const circumference = 2 * Math.PI * 23;
    const progress = Math.max(0, this.remainingSeconds) / this.totalQuestSeconds;
    const offset = circumference * (1 - progress);
    this.timerProgressRing.style.strokeDashoffset = offset;

    if (this.remainingSeconds <= 30 && this.remainingSeconds > 0) {
      this.timerProgressRing.classList.add('urgent');
    } else {
      this.timerProgressRing.classList.remove('urgent');
    }
  }

  togglePauseTimer() {
    this.isPaused = !this.isPaused;
    if (this.isPaused) {
      this.pauseIcon.textContent = '▶️';
      this.pauseText.textContent = 'Resume';
      this.timerSubEl.textContent = 'Quest Paused ⏸️';
    } else {
      this.pauseIcon.textContent = '⏸️';
      this.pauseText.textContent = 'Pause';
      this.timerSubEl.textContent = this.questCompletedToday
        ? 'Bonus round: keep earning XP!'
        : withName('{name}, you got this! 🎮');
    }
  }

  completeDailyQuest() {
    this.questCompletedToday = true;
    localStorage.setItem('lyra_quest_done_today', 'true');

    const todayStr = localDateStr();
    const lastPlayed = localStorage.getItem('lyra_last_played_date');
    if (lastPlayed !== todayStr) {
      this.streak++;
      localStorage.setItem('lyra_streak_count', this.streak);
      localStorage.setItem('lyra_last_played_date', todayStr);
      this.streakCountEl.textContent = this.streak;
    }

    // Forge a real, meaningful constellation!
    const forgeRes = window.constellationManager.forgeNextConstellation();
    this.activeConstellation = forgeRes.constellation;
    this.constellationDays = forgeRes.totalUnlocked;
    localStorage.setItem('lyra_constellation_days', this.constellationDays);

    if (window.soundEngine) window.soundEngine.playCelebration();
    if (window.easterEggs) {
      window.easterEggs.burstConfetti(140);
      window.easterEggs.spawnGallopingUnicorn();
    }

    const minutes = Math.round(this.totalQuestSeconds / 60);
    this.celebSubtitle.textContent = `You beat today's ${minutes}-minute math quest!`;
    this.celebMascots.textContent = `${this.buddies[this.currentBuddyIndex].emoji}🏆🎮`;

    this.timerTitleEl.textContent = "Quest Cleared! 🏆";
    this.timerSubEl.textContent = `${forgeRes.constellation.name} lit up in your Night Sky!`;

    // Populate newly forged constellation card
    if (this.celebForgedHeading) {
      this.celebForgedHeading.textContent = forgeRes.isNew
        ? 'NEW CONSTELLATION FORGED!'
        : 'CONSTELLATION RE-CHARGED!';
    }
    if (this.celebConstellationTitle) {
      this.celebConstellationTitle.textContent = `${forgeRes.constellation.icon} ${forgeRes.constellation.name.toUpperCase()} — ${forgeRes.constellation.english}`;
    }
    if (this.celebConstellationBestStar) {
      this.celebConstellationBestStar.textContent = `🌟 Key Star: ${forgeRes.constellation.bestStar}`;
    }
    if (this.celebConstellationLore) {
      this.celebConstellationLore.textContent = forgeRes.constellation.lore;
    }

    // Default celebration view to the Constellation Forge reveal
    this.switchCelebTab('constellation');
    this.animateConstellationForge(forgeRes.constellation);

    // Build badge in background for the badge tab
    this.badgeReport = window.badgeMaker.buildReport({
      streak: this.streak,
      minutes,
      buddy: this.buddies[this.currentBuddyIndex],
      difficulty: window.mathEngine.settings.difficulty || 'medium',
      drill: window.mathEngine.activeDrill
    });
    window.badgeMaker.render(this.badgeCanvas, this.badgeReport);
    window.badgeMaker.addToGallery(this.badgeReport);

    this.celebrationModal.classList.remove('hidden');
  }

  switchCelebTab(tab) {
    if (window.soundEngine) window.soundEngine.playKeyClick();
    const isConst = tab === 'constellation';
    if (this.celebTabConstellationBtn) {
      this.celebTabConstellationBtn.classList.toggle('active', isConst);
      this.celebTabConstellationBtn.setAttribute('aria-selected', String(isConst));
    }
    if (this.celebTabBadgeBtn) {
      this.celebTabBadgeBtn.classList.toggle('active', !isConst);
      this.celebTabBadgeBtn.setAttribute('aria-selected', String(!isConst));
    }
    if (this.celebConstellationPanel) this.celebConstellationPanel.classList.toggle('hidden', !isConst);
    if (this.celebBadgePanel) this.celebBadgePanel.classList.toggle('hidden', isConst);
  }

  animateConstellationForge(constellation) {
    if (!this.celebConstellationCanvas || !window.constellationManager) return;
    if (this.constellationAnimTimer) cancelAnimationFrame(this.constellationAnimTimer);

    const canvas = this.celebConstellationCanvas;
    const startTime = performance.now();
    const duration = 2000;
    let lastStarIdx = -1;

    const frame = (now) => {
      const elapsed = now - startTime;
      const progress = Math.min(1.0, elapsed / duration);

      const totalStars = constellation.stars.length;
      const currentStar = Math.floor(Math.min(1.0, progress * 1.3) * totalStars);
      if (currentStar > lastStarIdx && currentStar < totalStars) {
        lastStarIdx = currentStar;
        if (window.soundEngine) window.soundEngine.playConstellationStar(currentStar);
      }

      window.constellationManager.drawSingleConstellation(canvas, constellation, progress, { showStarNames: true });

      if (progress < 1.0) {
        this.constellationAnimTimer = requestAnimationFrame(frame);
      } else {
        this.constellationAnimTimer = null;
        if (window.soundEngine) window.soundEngine.playConstellationComplete();
        if (window.easterEggs) window.easterEggs.burstConfetti(50, [constellation.color, '#ffd166', '#00f5d4']);
      }
    };

    this.constellationAnimTimer = requestAnimationFrame(frame);
  }

  async saveBadge() {
    if (!this.badgeReport) return;
    if (window.soundEngine) window.soundEngine.playKeyClick();
    const saved = await window.badgeMaker.saveImage(this.badgeCanvas, this.badgeReport);
    if (saved && window.easterEggs) {
      window.easterEggs.showMascotMessage('💾 Badge saved! Show it off, {name}! 🌟', 3000);
    }
  }

  // =========================================================================
  // Interactive Visual Help System
  // =========================================================================

  // Show Me! unlocks only after one real try on the current problem
  setHintLocked(locked) {
    this.hintLocked = locked;
    this.helpBtn.classList.toggle('locked', locked);
    this.helpIcon.textContent = locked ? '🔒' : '💡';
    this.helpText.textContent = locked ? 'Show Me! (Try first)' : 'Show Me! (Hint)';
  }

  openHelpModal() {
    if (!this.currentProblem) return;
    if (this.hintLocked) {
      if (window.soundEngine) window.soundEngine.playKeyClick();
      if (window.easterEggs) {
        window.easterEggs.showMascotMessage('🔒 Give it one try first! Then your hint power-up unlocks! 💡', 3000);
      }
      return;
    }
    this.problemPeeked = true;
    window.badgeMaker.recordHelp();
    const data = window.mathEngine.getHelpExplanation(this.currentProblem);
    this.helpTitle.textContent = `✨ Breaking Down ${data.title}`;
    this.helpContentBody.innerHTML = '';

    const tipBox = document.createElement('div');
    tipBox.className = 'help-tip-box';
    tipBox.innerHTML = `<strong>Concept:</strong> ${data.tip}`;
    this.helpContentBody.appendChild(tipBox);

    const visualContainer = document.createElement('div');
    visualContainer.className = 'help-visual-container';

    if (data.triangle) {
      this.renderFactFamilyTriangle(visualContainer, data.triangle, data);
    }

    if (data.type === 'mul') {
      this.renderStarArray(visualContainer, data);
    } else if (data.type === 'div') {
      this.renderDivisionModel(visualContainer, data);
    } else if (data.type === 'add') {
      this.renderTenFrames(visualContainer, data);
    } else {
      this.renderSubtractionModel(visualContainer, data);
    }

    this.helpContentBody.appendChild(visualContainer);
    this.helpModal.classList.remove('hidden');
    if (window.soundEngine) window.soundEngine.playKeyClick();
  }

  renderFactFamilyTriangle(container, tri) {
    const wrap = document.createElement('div');
    wrap.className = 'fact-family-triangle';
    const topCls = tri.top === '?' ? 'tri-node tri-missing' : 'tri-node';
    const leftCls = tri.left === '?' ? 'tri-node tri-missing' : 'tri-node';
    const rightCls = tri.right === '?' ? 'tri-node tri-missing' : 'tri-node';
    wrap.innerHTML = `
      <svg viewBox="0 0 220 156" width="220" height="156" role="img" aria-label="Fact family triangle with ${tri.top} at the top, ${tri.left} and ${tri.right} at the bottom">
        <polygon points="110,24 28,134 192,134" class="tri-outline" />
        <text x="110" y="106" text-anchor="middle" class="tri-ops">×  ÷</text>
        <circle cx="110" cy="24" r="21" class="${topCls}" />
        <text x="110" y="30" text-anchor="middle" class="tri-val ${tri.top === '?' ? 'tri-val-missing' : ''}">${tri.top}</text>
        <circle cx="28" cy="134" r="21" class="${leftCls}" />
        <text x="28" y="140" text-anchor="middle" class="tri-val ${tri.left === '?' ? 'tri-val-missing' : ''}">${tri.left}</text>
        <circle cx="192" cy="134" r="21" class="${rightCls}" />
        <text x="192" y="140" text-anchor="middle" class="tri-val ${tri.right === '?' ? 'tri-val-missing' : ''}">${tri.right}</text>
      </svg>
      <div class="tri-caption">Fact Family: top = left × right</div>
    `;
    container.appendChild(wrap);
  }

  closeHelpModal() {
    this.helpModal.classList.add('hidden');
    if (window.soundEngine) window.soundEngine.playKeyClick();
  }

  renderStarArray(container, data) {
    if (data.rows === 0 || data.cols === 0) {
      const note = document.createElement('div');
      note.className = 'zero-array-note';
      note.textContent = '0 groups means an empty star field!';
      container.appendChild(note);
      const labels = document.createElement('div');
      labels.className = 'array-labels';
      labels.innerHTML = `<span>${data.rows} Rows</span><span>${data.cols} Columns = <strong>? Total</strong></span>`;
      container.appendChild(labels);
      return;
    }

    const grid = document.createElement('div');
    grid.className = 'star-array-grid';
    grid.style.gridTemplateColumns = `repeat(${data.cols}, 1fr)`;

    const symbol = this.buddies[this.currentBuddyIndex].arraySymbol;

    for (let r = 1; r <= data.rows; r++) {
      for (let c = 1; c <= data.cols; c++) {
        const star = document.createElement('span');
        star.className = 'array-star';
        star.textContent = symbol;
        star.title = `Row ${r}, Column ${c}`;

        if (data.highlightRow && r > data.highlightRow) {
          star.classList.add('chunk-highlight');
        }
        grid.appendChild(star);
      }
    }

    const labels = document.createElement('div');
    labels.className = 'array-labels';
    labels.innerHTML = `<span>${data.rows} Rows</span><span>${data.cols} Columns = <strong>? Total</strong></span>`;

    container.appendChild(grid);
    container.appendChild(labels);
  }

  renderDivisionModel(container, data) {
    const grid = document.createElement('div');
    grid.className = 'division-groups-grid';
    if (data.dividend > 48) grid.classList.add('compact');

    const symbol = this.buddies[this.currentBuddyIndex].arraySymbol;

    for (let g = 1; g <= data.divisor; g++) {
      const pod = document.createElement('div');
      pod.className = 'division-pod';
      if (g === 1) pod.classList.add('pod-focus');

      const label = document.createElement('div');
      label.className = 'division-pod-label';
      label.textContent = `Group ${g}`;
      pod.appendChild(label);

      const items = document.createElement('div');
      items.className = 'division-pod-items';
      for (let i = 0; i < data.quotient; i++) {
        const item = document.createElement('span');
        item.className = 'division-pod-item';
        item.textContent = symbol;
        items.appendChild(item);
      }
      pod.appendChild(items);
      grid.appendChild(pod);
    }

    const labels = document.createElement('div');
    labels.className = 'array-labels';
    labels.innerHTML = `<span>Total: ${data.dividend}</span><span>${data.divisor} Equal Groups</span><span>Each Group: <strong>?</strong></span>`;

    container.appendChild(grid);
    container.appendChild(labels);
  }

  renderTenFrames(container, data) {
    const num1 = data.num1;
    const num2 = data.num2;
    const total = num1 + num2;

    if (total > 20) {
      const aT = Math.floor(num1 / 10) * 10;
      const aO = num1 % 10;
      const bT = Math.floor(num2 / 10) * 10;
      const bO = num2 % 10;
      const tensSum = aT + bT;
      const onesSum = aO + bO;

      const split = document.createElement('div');
      split.className = 'place-value-split';
      split.innerHTML = `
        <div class="pv-row"><span>Tens</span><strong>${aT} + ${bT} = ${tensSum}</strong></div>
        <div class="pv-row"><span>Ones</span><strong>${aO} + ${bO} = ${onesSum}</strong></div>
        <div class="pv-row pv-total"><span>Put together</span><strong>${tensSum} + ${onesSum} = ?</strong></div>
      `;
      container.appendChild(split);
      return;
    }

    const wrapper = document.createElement('div');
    wrapper.className = 'ten-frames-wrapper';

    const frame1 = document.createElement('div');
    frame1.className = 'ten-frame-box';

    const frame2 = document.createElement('div');
    frame2.className = 'ten-frame-box';

    for (let i = 0; i < 10; i++) {
      const cell = document.createElement('div');
      cell.className = 'ten-frame-cell';
      if (i < num1) {
        const dot = document.createElement('div');
        dot.className = 'ten-frame-dot dot-primary';
        cell.appendChild(dot);
      } else if (i < num1 + num2) {
        const dot = document.createElement('div');
        dot.className = 'ten-frame-dot dot-secondary';
        cell.appendChild(dot);
      }
      frame1.appendChild(cell);
    }

    if (total > 10) {
      const remainingDots = total - 10;
      for (let i = 0; i < 10; i++) {
        const cell = document.createElement('div');
        cell.className = 'ten-frame-cell';
        if (i < remainingDots) {
          const dot = document.createElement('div');
          dot.className = 'ten-frame-dot dot-secondary';
          cell.appendChild(dot);
        }
        frame2.appendChild(cell);
      }
      wrapper.appendChild(frame1);
      wrapper.appendChild(frame2);
    } else {
      wrapper.appendChild(frame1);
    }

    const labels = document.createElement('div');
    labels.className = 'array-labels';
    labels.innerHTML = `<span>First: ${num1}</span><span>Second: ${num2}</span><span>Total: <strong>?</strong></span>`;

    container.appendChild(wrapper);
    container.appendChild(labels);
  }

  renderSubtractionModel(container, data) {
    if (data.total > 20) {
      const bT = Math.floor(data.takeAway / 10) * 10;
      const bO = data.takeAway % 10;
      const line = document.createElement('div');
      line.className = 'jump-line';

      if (data.takeAway >= 10 && bO !== 0) {
        line.innerHTML = `
          <span class="jump-step">${data.total}</span>
          <span class="jump-arrow">−${bT} →</span>
          <span class="jump-step">${data.total - bT}</span>
          <span class="jump-arrow">−${bO} →</span>
          <span class="jump-step jump-target">?</span>
        `;
      } else {
        line.innerHTML = `
          <span class="jump-step">${data.total}</span>
          <span class="jump-arrow">−${data.takeAway} →</span>
          <span class="jump-step jump-target">?</span>
        `;
      }
      container.appendChild(line);

      const labels = document.createElement('div');
      labels.className = 'array-labels';
      labels.innerHTML = `<span>Start: ${data.total}</span><span>Take away: ${data.takeAway}</span><span>Left: <strong>?</strong></span>`;
      container.appendChild(labels);
      return;
    }

    const wrapper = document.createElement('div');
    wrapper.className = 'ten-frames-wrapper';

    const frame = document.createElement('div');
    frame.className = 'ten-frame-box';
    frame.style.gridTemplateColumns = `repeat(${Math.min(10, Math.ceil(data.total / 2))}, 32px)`;

    for (let i = 0; i < data.total; i++) {
      const cell = document.createElement('div');
      cell.className = 'ten-frame-cell';
      const dot = document.createElement('div');
      dot.className = 'ten-frame-dot dot-primary';

      if (i >= data.remain) {
        dot.classList.add('dot-crossed');
      }
      cell.appendChild(dot);
      frame.appendChild(cell);
    }

    const labels = document.createElement('div');
    labels.className = 'array-labels';
    labels.innerHTML = `<span>Start: ${data.total}</span><span>Take away: ${data.takeAway}</span><span>Left: <strong>?</strong></span>`;

    container.appendChild(frame);
    container.appendChild(labels);
  }

  // =========================================================================
  // Night Sky Constellation Modal & Canvas
  // =========================================================================

  // =========================================================================
  // Celestial Sky Gallery Modal & Interactive Firmament
  // =========================================================================

  setupSkyGalleryEvents() {
    if (!this.skyCanvasContainer || !this.constellationCanvas) return;

    if (this.skyViewDomeBtn) {
      this.skyViewDomeBtn.addEventListener('click', () => this.setSkyViewMode('sky'));
    }
    if (this.skyViewCardsBtn) {
      this.skyViewCardsBtn.addEventListener('click', () => this.setSkyViewMode('cards'));
    }

    if (this.skyZoomInBtn) {
      this.skyZoomInBtn.addEventListener('click', () => this.zoomSky(0.2));
    }
    if (this.skyZoomOutBtn) {
      this.skyZoomOutBtn.addEventListener('click', () => this.zoomSky(-0.2));
    }
    if (this.skyResetBtn) {
      this.skyResetBtn.addEventListener('click', () => this.resetSky());
    }
    if (this.saveSkySnapshotBtn) {
      this.saveSkySnapshotBtn.addEventListener('click', () => this.saveSkySnapshot());
    }

    if (this.closeSpotlightBtn) {
      this.closeSpotlightBtn.addEventListener('click', () => this.hideConstellationSpotlight());
    }
    if (this.centerSpotlightBtn) {
      this.centerSpotlightBtn.addEventListener('click', () => this.centerCurrentSpotlight());
    }

    const canvas = this.constellationCanvas;
    const container = this.skyCanvasContainer;

    const startDrag = (clientX, clientY) => {
      this.isSkyDragging = true;
      this.skyHasDragged = false;
      this.skyDragStartX = clientX;
      this.skyDragStartY = clientY;
      this.skyDragStartPanX = window.constellationManager.panX;
      this.skyDragStartPanY = window.constellationManager.panY;
      container.classList.add('grabbing');
    };

    const moveDrag = (clientX, clientY) => {
      if (!this.isSkyDragging) return;
      const dx = clientX - this.skyDragStartX;
      const dy = clientY - this.skyDragStartY;
      if (Math.hypot(dx, dy) > 4) this.skyHasDragged = true;

      window.constellationManager.panX = this.skyDragStartPanX + dx;
      window.constellationManager.panY = this.skyDragStartPanY + dy;
    };

    const endDrag = (clientX, clientY) => {
      if (!this.isSkyDragging) return;
      this.isSkyDragging = false;
      container.classList.remove('grabbing');

      if (!this.skyHasDragged) {
        const rect = canvas.getBoundingClientRect();
        const clickX = clientX - rect.left;
        const clickY = clientY - rect.top;
        const scaleX = canvas.width / rect.width;
        const scaleY = canvas.height / rect.height;

        const hit = window.constellationManager.hitTest(
          clickX * scaleX,
          clickY * scaleY,
          canvas.width,
          canvas.height
        );

        if (hit) {
          window.constellationManager.selectedId = hit.id;
          this.showConstellationSpotlight(hit);
          this.updateRibbonActive(hit.id);
          if (window.soundEngine) window.soundEngine.playConstellationStar(3);
        } else {
          this.hideConstellationSpotlight();
        }
      }
    };

    container.addEventListener('mousedown', (e) => startDrag(e.clientX, e.clientY));
    window.addEventListener('mousemove', (e) => {
      if (this.isSkyDragging) moveDrag(e.clientX, e.clientY);
    });
    window.addEventListener('mouseup', (e) => {
      if (this.isSkyDragging) endDrag(e.clientX, e.clientY);
    });

    container.addEventListener('touchstart', (e) => {
      if (e.touches.length === 1) startDrag(e.touches[0].clientX, e.touches[0].clientY);
    }, { passive: true });

    container.addEventListener('touchmove', (e) => {
      if (this.isSkyDragging && e.touches.length === 1) {
        moveDrag(e.touches[0].clientX, e.touches[0].clientY);
      }
    }, { passive: true });

    container.addEventListener('touchend', (e) => {
      if (this.isSkyDragging) {
        const touch = e.changedTouches[0];
        endDrag(touch ? touch.clientX : 0, touch ? touch.clientY : 0);
      }
    });

    container.addEventListener('wheel', (e) => {
      e.preventDefault();
      const delta = e.deltaY < 0 ? 0.15 : -0.15;
      this.zoomSky(delta);
    }, { passive: false });
  }

  openConstellationModal(spotlightId = null) {
    if (window.soundEngine) window.soundEngine.playKeyClick();
    this.constellationModal.classList.remove('hidden');

    this.resizeSkyCanvas();

    const targetId = spotlightId || window.constellationManager.selectedId || 'lyra';
    const target = window.constellationManager.getConstellation(targetId);
    if (target) {
      window.constellationManager.centerOnConstellation(target.id, this.constellationCanvas.width, this.constellationCanvas.height);
      this.showConstellationSpotlight(target);
    }

    this.updateSkyGalleryUI();
    this.renderConstellationRibbon();
    this.setSkyViewMode(this.skyViewMode || 'sky');
    this.startSkyRenderLoop();
  }

  closeConstellationModal() {
    this.constellationModal.classList.add('hidden');
    if (this.skyRafId) {
      cancelAnimationFrame(this.skyRafId);
      this.skyRafId = null;
    }
  }

  resizeSkyCanvas() {
    const canvas = this.constellationCanvas;
    const container = this.skyCanvasContainer;
    if (!canvas || !container) return;

    const rect = container.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const targetW = Math.round((rect.width || 900) * dpr);
    const targetH = Math.round((rect.height || 480) * dpr);

    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }
  }

  startSkyRenderLoop() {
    if (this.skyRafId) cancelAnimationFrame(this.skyRafId);

    const loop = () => {
      if (this.constellationModal.classList.contains('hidden')) {
        this.skyRafId = null;
        return;
      }
      if (this.skyViewMode !== 'cards') {
        window.constellationManager.drawSkyGallery(this.constellationCanvas);
      }
      this.skyRafId = requestAnimationFrame(loop);
    };

    this.skyRafId = requestAnimationFrame(loop);
  }

  updateSkyGalleryUI() {
    const mgr = window.constellationManager;
    const totalUnlocked = mgr.unlockedIds.length;
    const totalCatalog = mgr.catalog.length;

    if (this.skyConstellationCount) {
      this.skyConstellationCount.textContent = `✨ ${totalUnlocked} of ${totalCatalog} Constellations Present`;
    }
    if (this.constellationDaysCount) {
      this.constellationDaysCount.textContent = `${totalUnlocked} of ${totalCatalog} Constellations Shining 🌟`;
    }

    const ranks = [
      { count: 1, title: "🦄 Celestial Stargazer" },
      { count: 3, title: "🐱 Cosmic Kitten Voyager" },
      { count: 6, title: "✨ Galaxy Commander" },
      { count: 10, title: "🪐 Celestial Constellation Master" },
      { count: 14, title: "👑 Legend of the Cosmic Firmament" }
    ];
    let userRank = ranks[0].title;
    for (const r of ranks) {
      if (totalUnlocked >= r.count) userRank = r.title;
    }
    if (this.currentRankBadge) {
      this.currentRankBadge.textContent = userRank;
    }

    if (this.skyTableMasteryBar) {
      const mastered = mgr.masteredTables || [];
      this.skyTableMasteryBar.innerHTML = '';
      const heading = document.createElement('span');
      heading.className = 'sky-table-mastery-label';
      heading.textContent = mastered.length > 0
        ? `👑 ${mastered.length}/24 Tables Mastered:`
        : '👑 0/24 Tables Mastered — Master any 1–12 table for a bonus constellation!';
      this.skyTableMasteryBar.appendChild(heading);

      mastered.forEach(t => {
        const pill = document.createElement('span');
        pill.className = 'table-crown-pill';
        pill.textContent = `👑 ${t.label}`;
        this.skyTableMasteryBar.appendChild(pill);
      });
    }
  }

  showTableMasteryModal(tableEntry, forgeRes) {
    if (!this.tableMasteryModal) return;
    if (!this.isPaused && !this.questCompletedToday) {
      this.pausedByTableMastery = true;
      this.isPaused = true;
    }
    this.tableMasteryConstId = forgeRes.constellation.id;
    const isMul = tableEntry.opType === 'mul';
    if (this.tableMasteryTitle) {
      this.tableMasteryTitle.textContent = `👑 ${tableEntry.label} MASTERED!`;
    }
    if (this.tableMasterySubtitle) {
      this.tableMasterySubtitle.textContent = isMul
        ? `You mastered every fact in the ${tableEntry.label} table! Bonus constellation unlocked!`
        : `You mastered every ${tableEntry.label} division fact! Bonus constellation unlocked!`;
    }
    if (this.tableMasteryConstTitle) {
      this.tableMasteryConstTitle.textContent = `${forgeRes.constellation.icon} ${forgeRes.constellation.name.toUpperCase()} — ${forgeRes.constellation.english}`;
    }
    if (this.tableMasteryConstStar) {
      this.tableMasteryConstStar.textContent = `🌟 Key Star: ${forgeRes.constellation.bestStar}`;
    }

    this.tableMasteryModal.classList.remove('hidden');
    if (window.soundEngine) window.soundEngine.playConstellationComplete();
    if (window.easterEggs) window.easterEggs.burstConfetti(90, ['#ffd166', forgeRes.constellation.color, '#00f5d4']);

    if (this.tableMasteryCanvas && window.constellationManager) {
      if (this.tableMasteryAnimTimer) cancelAnimationFrame(this.tableMasteryAnimTimer);
      const start = performance.now();
      const duration = 1600;
      const frame = (now) => {
        const progress = Math.min(1, (now - start) / duration);
        window.constellationManager.drawSingleConstellation(this.tableMasteryCanvas, forgeRes.constellation, progress, { showStarNames: true });
        if (progress < 1) {
          this.tableMasteryAnimTimer = requestAnimationFrame(frame);
        } else {
          this.tableMasteryAnimTimer = null;
        }
      };
      this.tableMasteryAnimTimer = requestAnimationFrame(frame);
    }
  }

  closeTableMasteryModal() {
    if (this.tableMasteryAnimTimer) {
      cancelAnimationFrame(this.tableMasteryAnimTimer);
      this.tableMasteryAnimTimer = null;
    }
    if (this.tableMasteryModal) this.tableMasteryModal.classList.add('hidden');
    if (this.pausedByTableMastery) {
      this.pausedByTableMastery = false;
      this.isPaused = false;
    }
  }

  setSkyViewMode(mode) {
    this.skyViewMode = mode;
    if (window.soundEngine) window.soundEngine.playKeyClick();

    const isSky = mode === 'sky';
    if (this.skyViewDomeBtn) this.skyViewDomeBtn.classList.toggle('active', isSky);
    if (this.skyViewCardsBtn) this.skyViewCardsBtn.classList.toggle('active', !isSky);
    if (this.skyDomeView) this.skyDomeView.classList.toggle('hidden', !isSky);
    if (this.skyCardsView) this.skyCardsView.classList.toggle('hidden', isSky);

    if (!isSky) {
      this.renderSkyCardsGrid();
    } else {
      this.resizeSkyCanvas();
      window.constellationManager.drawSkyGallery(this.constellationCanvas);
    }
  }

  renderConstellationRibbon() {
    if (!this.constellationRibbon) return;
    const mgr = window.constellationManager;
    this.constellationRibbon.innerHTML = '';

    mgr.catalog.forEach(c => {
      const isUnlocked = mgr.isUnlocked(c.id);
      const isSelected = c.id === mgr.selectedId;

      const item = document.createElement('button');
      item.type = 'button';
      item.className = `ribbon-item ${isUnlocked ? 'unlocked' : 'locked'} ${isSelected ? 'active' : ''}`;
      item.dataset.id = c.id;
      item.innerHTML = `<span>${c.icon}</span> <span>${c.name}</span> <span>${isUnlocked ? '✓' : '🔒'}</span>`;

      item.addEventListener('click', () => {
        if (window.soundEngine) window.soundEngine.playKeyClick();
        mgr.selectedId = c.id;
        mgr.centerOnConstellation(c.id, this.constellationCanvas.width, this.constellationCanvas.height);
        this.showConstellationSpotlight(c);
        this.updateRibbonActive(c.id);
      });

      this.constellationRibbon.appendChild(item);
    });
  }

  updateRibbonActive(id) {
    if (!this.constellationRibbon) return;
    const items = this.constellationRibbon.querySelectorAll('.ribbon-item');
    items.forEach(el => {
      el.classList.toggle('active', el.dataset.id === id);
    });
  }

  renderSkyCardsGrid() {
    if (!this.skyCardsGrid) return;
    const mgr = window.constellationManager;
    this.skyCardsGrid.innerHTML = '';

    mgr.catalog.forEach(c => {
      const isUnlocked = mgr.isUnlocked(c.id);

      const card = document.createElement('div');
      card.className = `sky-card-item ${isUnlocked ? 'unlocked' : 'locked'}`;

      const thumb = document.createElement('canvas');
      thumb.className = 'sky-card-thumb';
      thumb.width = 320;
      thumb.height = 180;
      mgr.drawSingleConstellation(thumb, c, isUnlocked ? 1.0 : 0.3, { showStarNames: false });

      const header = document.createElement('div');
      header.className = 'sky-card-header';
      header.innerHTML = `<h4 class="sky-card-title">${c.icon} ${c.name} — ${c.english}</h4>`;

      const starInfo = document.createElement('p');
      starInfo.className = 'sky-card-star';
      starInfo.textContent = `🌟 ${c.bestStar}`;

      const lore = document.createElement('p');
      lore.className = 'sky-card-lore';
      lore.textContent = isUnlocked ? c.lore : "🔒 Complete daily math quests to discover this constellation in your night sky!";

      card.appendChild(thumb);
      card.appendChild(header);
      card.appendChild(starInfo);
      card.appendChild(lore);

      if (isUnlocked) {
        const focusBtn = document.createElement('button');
        focusBtn.type = 'button';
        focusBtn.className = 'pill-btn mini-btn primary-btn';
        focusBtn.textContent = 'View in Night Sky 🌌';
        focusBtn.addEventListener('click', () => {
          this.setSkyViewMode('sky');
          mgr.selectedId = c.id;
          mgr.centerOnConstellation(c.id, this.constellationCanvas.width, this.constellationCanvas.height);
          this.showConstellationSpotlight(c);
          this.updateRibbonActive(c.id);
        });
        card.appendChild(focusBtn);
      }

      this.skyCardsGrid.appendChild(card);
    });
  }

  showConstellationSpotlight(constellation) {
    if (!this.skyConstellationSpotlight || !constellation) return;
    const mgr = window.constellationManager;
    const isUnlocked = mgr.isUnlocked(constellation.id);

    if (this.spotlightIcon) this.spotlightIcon.textContent = constellation.icon;
    if (this.spotlightTitle) this.spotlightTitle.textContent = constellation.name;
    if (this.spotlightEnglish) this.spotlightEnglish.textContent = constellation.english;
    if (this.spotlightStar) this.spotlightStar.textContent = `🌟 Key Star: ${constellation.bestStar}`;
    if (this.spotlightLore) {
      this.spotlightLore.textContent = isUnlocked
        ? constellation.lore
        : "🔒 Practice math quests to light up this constellation in your personal sky!";
    }
    if (this.spotlightStatus) {
      this.spotlightStatus.textContent = isUnlocked ? "✨ Shining in Sky" : "🔒 Awaiting Discovery";
    }

    this.skyConstellationSpotlight.classList.remove('hidden');
  }

  hideConstellationSpotlight() {
    if (this.skyConstellationSpotlight) {
      this.skyConstellationSpotlight.classList.add('hidden');
    }
  }

  centerCurrentSpotlight() {
    const mgr = window.constellationManager;
    const c = mgr.getConstellation(mgr.selectedId);
    if (c) {
      mgr.centerOnConstellation(c.id, this.constellationCanvas.width, this.constellationCanvas.height);
      if (window.soundEngine) window.soundEngine.playConstellationStar(2);
    }
  }

  zoomSky(delta) {
    const mgr = window.constellationManager;
    mgr.zoom = Math.max(0.65, Math.min(2.4, mgr.zoom + delta));
    if (window.soundEngine) window.soundEngine.playKeyClick();
  }

  resetSky() {
    const mgr = window.constellationManager;
    mgr.resetSkyView();
    if (window.soundEngine) window.soundEngine.playKeyClick();
  }

  async saveSkySnapshot() {
    if (!window.constellationManager) return;
    if (window.soundEngine) window.soundEngine.playKeyClick();
    const name = playerName() || 'Player';
    const saved = await window.constellationManager.saveSkySnapshot(name);
    if (saved && window.easterEggs) {
      window.easterEggs.showMascotMessage('💾 Night Sky image saved! Show it off, {name}! 🌌', 3200);
      window.easterEggs.burstConfetti(60, ['#00f5d4', '#ffd166', '#f472b6']);
    }
  }

  // =========================================================================
  // Badge Gallery Modal
  // =========================================================================

  openGalleryModal() {
    if (window.soundEngine) window.soundEngine.playKeyClick();
    this.showGalleryGrid();
    this.galleryModal.classList.remove('hidden');
  }

  showGalleryGrid() {
    const gallery = window.badgeMaker.getGallery();
    this.galleryDetailView.classList.add('hidden');
    this.galleryGridView.classList.remove('hidden');
    this.galleryTitle.textContent = `🏅 ${playerName() || 'Player'}'s Trophy Room`;
    this.galleryIntro.textContent = gallery.length === 0
      ? 'Clear a daily quest to win your very first badge! It will shine right here. 🌟'
      : `${gallery.length} badge${gallery.length === 1 ? '' : 's'} unlocked! Tap one to see it up close.`;

    this.galleryGrid.innerHTML = '';
    gallery.forEach(report => {
      const item = document.createElement('button');
      item.type = 'button';
      item.className = 'gallery-item';

      const thumb = document.createElement('canvas');
      window.badgeMaker.renderThumb(thumb, report);

      const title = document.createElement('span');
      title.className = 'gallery-item-title';
      title.textContent = report.title;

      const date = document.createElement('span');
      date.className = 'gallery-item-date';
      date.textContent = window.badgeMaker.prettyDate(report.date);

      item.append(thumb, title, date);
      item.addEventListener('click', () => this.showGalleryBadge(report));
      this.galleryGrid.appendChild(item);
    });
  }

  showGalleryBadge(report) {
    if (window.soundEngine) window.soundEngine.playKeyClick();
    this.galleryReport = report;
    this.galleryGridView.classList.add('hidden');
    this.galleryDetailView.classList.remove('hidden');
    this.galleryTitle.textContent = `🏅 ${report.title}`;
    window.badgeMaker.render(this.galleryDetailCanvas, report);
    this.galleryModal.querySelector('.modal-card').scrollTop = 0;
  }

  async saveGalleryBadge() {
    if (!this.galleryReport) return;
    if (window.soundEngine) window.soundEngine.playKeyClick();
    const saved = await window.badgeMaker.saveImage(this.galleryDetailCanvas, this.galleryReport);
    if (saved && window.easterEggs) {
      window.easterEggs.showMascotMessage('💾 Badge saved! Show it off, {name}! 🌟', 3000);
    }
  }

  // =========================================================================
  // Fact Mastery Garden Modal (Leitner System Visualization)
  // =========================================================================

  updateMasteryCount() {
    const stats = window.mathEngine.leitner.getMasteryStats();
    if (this.gardenCountEl) {
      this.gardenCountEl.textContent = stats.mastered;
    }
  }

  openGardenModal() {
    if (!this.gardenModal) return;
    const stats = window.mathEngine.leitner.getMasteryStats();

    if (this.gardenLearningCount) this.gardenLearningCount.textContent = stats.learning;
    if (this.gardenGrowingCount) this.gardenGrowingCount.textContent = stats.growing;
    if (this.gardenMasteredCount) this.gardenMasteredCount.textContent = stats.mastered;

    // Populate mastered & growing facts lists
    const symbols = { mul: '×', div: '÷', add: '+', sub: '−' };
    const formatFact = (key) => {
      const [opType, a, b] = key.split('_');
      return `${a} ${symbols[opType] || '?'} ${b}`;
    };
    const mastery = window.mathEngine.leitner.masteryMap;

    if (this.gardenMasteredList) {
      this.gardenMasteredList.innerHTML = '';
      const masteredFacts = Object.entries(mastery)
        .filter(([, rec]) => rec.box === 3)
        .map(([key]) => formatFact(key));

      if (masteredFacts.length === 0) {
        this.gardenMasteredList.innerHTML = '<p class="garden-empty">Keep practicing! Your mastered facts will bloom here! 🌱</p>';
      } else {
        masteredFacts.forEach(fact => {
          const tag = document.createElement('span');
          tag.className = 'garden-fact-tag';
          tag.textContent = `🌟 ${fact}`;
          this.gardenMasteredList.appendChild(tag);
        });
      }
    }

    if (this.gardenGrowingList && this.gardenGrowingTitle) {
      this.gardenGrowingList.innerHTML = '';
      const growingFacts = Object.entries(mastery)
        .filter(([, rec]) => rec.box === 2)
        .map(([key]) => formatFact(key));

      const hasGrowing = growingFacts.length > 0;
      this.gardenGrowingTitle.classList.toggle('hidden', !hasGrowing);
      this.gardenGrowingList.classList.toggle('hidden', !hasGrowing);

      growingFacts.forEach(fact => {
        const chip = document.createElement('span');
        chip.className = 'garden-fact-chip chip-growing';
        chip.textContent = `🌿 ${fact}`;
        this.gardenGrowingList.appendChild(chip);
      });
    }

    this.updateTrickyCount();
    this.switchGardenTab(this.gardenTab || 'mul', true);
    this.gardenModal.classList.remove('hidden');
    if (window.soundEngine) window.soundEngine.playKeyClick();
  }

  switchGardenTab(tab, silent = false) {
    this.gardenTab = tab;
    if (!silent && window.soundEngine) window.soundEngine.playKeyClick();

    const tabs = [
      [this.gardenTabMul, 'mul'],
      [this.gardenTabDiv, 'div'],
      [this.gardenTabList, 'list']
    ];
    tabs.forEach(([el, name]) => {
      if (!el) return;
      const active = tab === name;
      el.classList.toggle('active', active);
      el.setAttribute('aria-selected', String(active));
    });

    const showGrid = tab === 'mul' || tab === 'div';
    if (this.gardenGridView) this.gardenGridView.classList.toggle('hidden', !showGrid);
    if (this.gardenListView) this.gardenListView.classList.toggle('hidden', showGrid);
    if (showGrid) this.renderMasteryGrid(tab);
  }

  renderMasteryGrid(opType) {
    if (!this.masteryGrid) return;
    const leitner = window.mathEngine.leitner;
    const isMul = opType === 'mul';
    this.masteryGrid.innerHTML = '';

    if (this.gardenCellInfo) {
      this.gardenCellInfo.textContent = isMul
        ? 'Tap a star cell to inspect a × fact, or tap a row number to drill that table!'
        : 'Tap a star cell to inspect a ÷ fact, or tap a divisor row to drill it!';
    }

    // Top-left corner header
    const corner = document.createElement('div');
    corner.className = 'mg-header mg-corner';
    corner.textContent = isMul ? '×' : '÷';
    this.masteryGrid.appendChild(corner);

    // Column headers (1..12)
    for (let c = 1; c <= 12; c++) {
      const ch = document.createElement('div');
      ch.className = 'mg-header';
      ch.textContent = isMul ? String(c) : `=${c}`;
      this.masteryGrid.appendChild(ch);
    }

    const statusIcons = { unseen: '·', learning: '🌱', growing: '🌿', mastered: '★' };
    const statusLabels = { unseen: 'New', learning: 'Lv.1 Sprouting', growing: 'Lv.2 Growing', mastered: 'MAX Mastered' };

    for (let r = 1; r <= 12; r++) {
      const tm = leitner.getTableMastery(opType, r);
      const rowBtn = document.createElement('button');
      rowBtn.type = 'button';
      rowBtn.className = `mg-header mg-row-btn${tm.isMastered ? ' row-mastered' : ''}`;
      rowBtn.textContent = isMul ? `${r}` : `÷${r}`;
      rowBtn.title = `Drill ${isMul ? `${r}s` : `÷${r}s`} (${tm.masteredCount}/12 mastered)`;
      rowBtn.addEventListener('click', () => {
        window.mathEngine.setOperation(opType);
        window.mathEngine.settings.drills[opType] = [r];
        window.mathEngine.saveSettings(window.mathEngine.settings);
        this.quickOpGroup.querySelectorAll('.op-pill').forEach(p => {
          p.classList.toggle('active', p.dataset.op === opType);
        });
        this.syncModeTogglePills();
        this.updateDrillBar();
        this.closeGardenModal();
        if (window.easterEggs) {
          window.easterEggs.showMascotMessage(`🎯 Drilling the ${isMul ? `${r}s` : `÷${r}s`}!`, 2500);
        }
        this.nextProblem();
      });
      this.masteryGrid.appendChild(rowBtn);

      for (let c = 1; c <= 12; c++) {
        const a = isMul ? r : r * c;
        const b = isMul ? c : r;
        const ans = isMul ? r * c : c;
        const status = leitner.getFactStatus(opType, a, b);
        const key = leitner.getFactKey(opType, a, b);
        const rec = leitner.masteryMap[key];
        const eq = `${a} ${isMul ? '×' : '÷'} ${b} = ${ans}`;

        const cell = document.createElement('button');
        cell.type = 'button';
        cell.className = `mg-cell mg-${status}`;
        cell.textContent = statusIcons[status];
        cell.title = `${eq} — ${statusLabels[status]}`;
        cell.setAttribute('aria-label', `${eq}, ${statusLabels[status]}`);
        cell.addEventListener('click', () => {
          if (window.soundEngine) window.soundEngine.playKeyClick();
          if (this.gardenCellInfo) {
            const streakNote = rec ? ` (streak ${rec.streak}, misses ${rec.wrong})` : '';
            this.gardenCellInfo.textContent = `${eq} • ${statusLabels[status]}${streakNote}`;
          }
        });
        this.masteryGrid.appendChild(cell);
      }
    }
  }

  closeGardenModal() {
    if (this.gardenModal) this.gardenModal.classList.add('hidden');
  }

  // =========================================================================
  // Settings Modal & Parent Controls
  // =========================================================================

  openSettingsModal() {
    const s = window.mathEngine.settings;
    this.playerNameInput.value = playerName();
    this.dailyMinutesSelect.value = String(s.dailyMinutes || 5);
    this.settingOpAdd.checked = !!s.customOps.add;
    this.settingOpSub.checked = !!s.customOps.sub;
    this.settingOpMul.checked = !!s.customOps.mul;
    if (this.settingOpDiv) this.settingOpDiv.checked = !!s.customOps.div;
    this.addMaxSumSelect.value = String(s.addMaxSum || 20);
    this.modalDifficultySelect.value = s.difficulty || 'medium';
    this.modalBuddySelect.value = this.currentBuddy;

    this.settingsTableGrid.innerHTML = '';
    for (let i = 0; i <= 12; i++) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'table-toggle-btn';
      btn.textContent = `${i}×`;
      if (s.mulTables.includes(i)) btn.classList.add('active');

      btn.addEventListener('click', () => {
        btn.classList.toggle('active');
        this.modalDifficultySelect.value = 'custom';
        if (window.soundEngine) window.soundEngine.playKeyClick();
      });
      this.settingsTableGrid.appendChild(btn);
    }

    this.settingsModal.classList.remove('hidden');
    if (window.soundEngine) window.soundEngine.playKeyClick();
  }

  closeSettingsModal() {
    this.settingsModal.classList.add('hidden');
  }

  saveSettingsFromModal() {
    const activeTables = [];
    this.settingsTableGrid.querySelectorAll('.table-toggle-btn').forEach((btn, idx) => {
      if (btn.classList.contains('active')) {
        activeTables.push(idx);
      }
    });

    const chosenDiff = this.modalDifficultySelect.value;
    const chosenBuddy = this.modalBuddySelect.value;
    this.savePlayerName(this.playerNameInput.value);

    const customOps = {
      add: this.settingOpAdd.checked,
      sub: this.settingOpSub.checked,
      mul: this.settingOpMul.checked,
      div: this.settingOpDiv ? this.settingOpDiv.checked : true
    };
    if (!customOps.add && !customOps.sub && !customOps.mul && !customOps.div) {
      customOps.mul = true;
    }

    const newSettings = {
      dailyMinutes: parseInt(this.dailyMinutesSelect.value, 10),
      difficulty: chosenDiff,
      customOps,
      addMaxSum: parseInt(this.addMaxSumSelect.value, 10),
      mulTables: activeTables.length > 0 ? activeTables : [0, 1, 2, 3, 4, 5, 10]
    };

    window.mathEngine.saveSettings(newSettings);
    this.totalQuestSeconds = newSettings.dailyMinutes * 60;

    // Apply buddy
    const bIdx = this.buddies.findIndex(b => b.id === chosenBuddy);
    if (bIdx !== -1) {
      this.currentBuddyIndex = bIdx;
      this.applyBuddyVisuals();
      localStorage.setItem('lyra_active_buddy', chosenBuddy);
    }

    // Sync quick difficulty pills
    this.quickDifficultyGroup.querySelectorAll('.diff-btn').forEach(b => {
      b.classList.toggle('active', b.dataset.diff === chosenDiff);
    });

    this.closeSettingsModal();
    this.nextProblem();
  }

  resetTodayTimer() {
    if (confirm(`Reset today's timer so ${playerName() || 'the player'} can practice again?`)) {
      const settings = window.mathEngine.settings;
      this.totalQuestSeconds = (settings.dailyMinutes || 5) * 60;
      this.remainingSeconds = this.totalQuestSeconds;
      this.questCompletedToday = false;
      localStorage.setItem('lyra_quest_done_today', 'false');
      localStorage.removeItem('lyra_timer_remaining');
      window.badgeMaker.reset();
      this.updateTimerDisplay();
      this.timerTitleEl.textContent = `Daily Quest: ${settings.dailyMinutes || 5} Minutes`;
      this.timerSubEl.textContent = "Player 1, you got this! 🎮";
      this.closeSettingsModal();
    }
  }

  resetAllData() {
    if (confirm("Reset all streak, constellation, and progress data?")) {
      localStorage.clear();
      window.location.reload();
    }
  }
}

document.addEventListener('DOMContentLoaded', () => {
  window.app = new StarQuestApp();
});
