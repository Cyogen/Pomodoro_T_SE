// === PomTimer — StreamElements Custom Widget JS ===

const MAX_LOG_LINES = 7;
const PROGRESS_WIDTH = 20;

let config = {};
let state = {
  phase: 'work',        // 'work' | 'shortBreak' | 'longBreak'
  timeRemaining: 0,     // seconds
  totalTime: 0,         // total seconds for current phase
  running: false,
  paused: false,
  currentSession: 1,
  totalSessions: 4,
  intervalId: null
};

// ── Refs ──
const $log     = document.getElementById('log');
const $phase   = document.getElementById('phase');
const $session = document.getElementById('session');
const $timer   = document.getElementById('timer');
const $bar     = document.getElementById('progress-bar');
const $pct     = document.getElementById('progress-pct');
const $body    = document.querySelector('.terminal-body');

// ── StreamElements Lifecycle ──

window.addEventListener('onWidgetLoad', function (obj) {
  const f = obj.detail.fieldData;

  config = {
    workDuration:           (parseInt(f.workDuration)           || 25) * 60,
    shortBreakDuration:     (parseInt(f.shortBreakDuration)     || 5)  * 60,
    longBreakDuration:      (parseInt(f.longBreakDuration)      || 15) * 60,
    sessionsBeforeLongBreak: parseInt(f.sessionsBeforeLongBreak) || 4,
    autoStart:              f.autoStart === 'true' || f.autoStart === true,
    commandPrefix:          f.commandPrefix || '!pom',
    commandPermission:      f.commandPermission || 'mods',
    bgColor:                f.bgColor    || '#1e1e2e',
    accentColor:            f.accentColor || '#50fa7b',
    fontFamily:             f.fontFamily  || "'Source Code Pro', monospace"
  };

  state.totalSessions = config.sessionsBeforeLongBreak;

  // Boot sequence
  addLog('system', 'PomTimer v1.0.0 loaded');
  addLog('info',   'Work: ' + (config.workDuration / 60) + 'm | Break: ' +
                   (config.shortBreakDuration / 60) + 'm | Long: ' +
                   (config.longBreakDuration / 60) + 'm');
  addLog('info',   'Sessions per cycle: ' + config.sessionsBeforeLongBreak);
  addLog('system', 'Type ' + config.commandPrefix + ' start to begin');

  setPhase('work');
  updateDisplay();

  if (config.autoStart) {
    addLog('command', '$ pom --start --auto');
    startTimer();
  }
});

window.addEventListener('onEventReceived', function (obj) {
  if (!obj.detail || obj.detail.listener !== 'message') return;

  var data    = obj.detail.event.data || obj.detail.event;
  var message = (data.text || '').trim();
  var user    = data.displayName || data.nick || 'anonymous';

  if (!message.toLowerCase().startsWith(config.commandPrefix.toLowerCase())) return;

  // Permission check
  if (!hasPermission(data)) return;

  var args    = message.slice(config.commandPrefix.length).trim().split(/\s+/);
  var command = (args[0] || '').toLowerCase();

  switch (command) {
    case 'start':
      addLog('command', user + '$ pom --start');
      if (state.paused) {
        resumeTimer();
      } else {
        startTimer();
      }
      break;

    case 'pause':
      addLog('command', user + '$ pom --pause');
      pauseTimer();
      break;

    case 'skip':
      addLog('command', user + '$ pom --skip');
      skipPhase();
      break;

    case 'reset':
      addLog('command', user + '$ pom --reset');
      resetTimer();
      break;

    case 'status':
      addLog('command', user + '$ pom --status');
      showStatus();
      break;

    default:
      addLog('warn', 'Unknown command: ' + command);
      addLog('info', 'Usage: start | pause | skip | reset | status');
      break;
  }
});

// ── Permission Check ──

function hasPermission(data) {
  if (config.commandPermission === 'everyone') return true;

  var badges = data.badges || [];
  var isBroadcaster = false;
  var isMod = false;

  // Handle badges as array of objects
  for (var i = 0; i < badges.length; i++) {
    var badge = badges[i];
    var type = (badge.type || badge.name || '').toLowerCase();
    if (type === 'broadcaster') isBroadcaster = true;
    if (type === 'moderator')   isMod = true;
  }

  // Also check tags if available (some SE versions)
  if (data.tags) {
    if (data.tags.mod === '1')   isMod = true;
    if (data.tags.badges && data.tags.badges.indexOf('broadcaster') !== -1) isBroadcaster = true;
  }

  if (config.commandPermission === 'broadcaster') return isBroadcaster;
  if (config.commandPermission === 'mods') return isBroadcaster || isMod;

  return false;
}

// ── Timer Controls ──

function startTimer() {
  if (state.running) return;

  state.running = true;
  state.paused = false;

  addLog('success', phaseLabel(state.phase) + ' started (' +
         Math.ceil(state.timeRemaining / 60) + 'm)');

  state.intervalId = setInterval(tick, 1000);
  updateDisplay();
}

function pauseTimer() {
  if (!state.running) return;

  clearInterval(state.intervalId);
  state.intervalId = null;
  state.running = false;
  state.paused = true;

  addLog('warn', 'Timer paused — ' + formatTime(state.timeRemaining) + ' remaining');
  updateDisplay();
}

function resumeTimer() {
  if (state.running) return;

  state.running = true;
  state.paused = false;

  addLog('success', 'Timer resumed');
  state.intervalId = setInterval(tick, 1000);
  updateDisplay();
}

function skipPhase() {
  clearInterval(state.intervalId);
  state.intervalId = null;
  state.running = false;
  state.paused = false;

  addLog('warn', 'Skipping ' + phaseLabel(state.phase) + '...');
  onPhaseComplete();
}

function resetTimer() {
  clearInterval(state.intervalId);
  state.intervalId = null;
  state.running = false;
  state.paused = false;
  state.currentSession = 1;

  setPhase('work');
  addLog('error', 'Timer reset to initial state');
  addLog('system', 'Type ' + config.commandPrefix + ' start to begin');
  updateDisplay();
}

function showStatus() {
  var phaseStr = phaseLabel(state.phase);
  var timeStr  = formatTime(state.timeRemaining);
  var runStr   = state.running ? 'RUNNING' : (state.paused ? 'PAUSED' : 'STOPPED');

  addLog('info', '[' + runStr + '] ' + phaseStr + ' — ' + timeStr +
         ' — Session ' + state.currentSession + '/' + state.totalSessions);
}

// ── Timer Engine ──

function tick() {
  state.timeRemaining--;

  if (state.timeRemaining <= 0) {
    clearInterval(state.intervalId);
    state.intervalId = null;
    state.running = false;
    onPhaseComplete();
    return;
  }

  updateDisplay();
}

function onPhaseComplete() {
  // Flash effect
  $body.classList.add('flash');
  setTimeout(function () { $body.classList.remove('flash'); }, 600);

  if (state.phase === 'work') {
    addLog('success', 'Session ' + state.currentSession + '/' +
           state.totalSessions + ' complete!');

    if (state.currentSession >= state.totalSessions) {
      setPhase('longBreak');
      addLog('info', 'Starting long break. You earned it!');
    } else {
      setPhase('shortBreak');
      addLog('info', 'Short break. Stretch and breathe.');
    }
  } else if (state.phase === 'shortBreak') {
    state.currentSession++;
    setPhase('work');
    addLog('info', 'Break over. Work session ' + state.currentSession +
           '/' + state.totalSessions + ' starting...');
  } else if (state.phase === 'longBreak') {
    state.currentSession = 1;
    setPhase('work');
    addLog('info', 'New cycle! Work session 1/' + state.totalSessions + ' starting...');
  }

  updateDisplay();

  if (config.autoStart) {
    startTimer();
  } else {
    addLog('system', 'Type ' + config.commandPrefix + ' start to continue');
  }
}

// ── Phase Management ──

function setPhase(phase) {
  state.phase = phase;

  switch (phase) {
    case 'work':
      state.timeRemaining = config.workDuration;
      state.totalTime     = config.workDuration;
      break;
    case 'shortBreak':
      state.timeRemaining = config.shortBreakDuration;
      state.totalTime     = config.shortBreakDuration;
      break;
    case 'longBreak':
      state.timeRemaining = config.longBreakDuration;
      state.totalTime     = config.longBreakDuration;
      break;
  }
}

function phaseLabel(phase) {
  switch (phase) {
    case 'work':       return 'WORK';
    case 'shortBreak': return 'SHORT BREAK';
    case 'longBreak':  return 'LONG BREAK';
    default:           return phase;
  }
}

// ── Display ──

function updateDisplay() {
  // Phase label
  $phase.textContent = phaseLabel(state.phase);
  $phase.className = 'phase-' + state.phase;

  // Session counter
  $session.textContent = state.currentSession + '/' + state.totalSessions;

  // Timer
  $timer.textContent = formatTime(state.timeRemaining);

  // Timer color warning
  $timer.className = 'timer';
  if (state.running && state.timeRemaining <= 30) {
    $timer.classList.add('critical');
  } else if (state.running && state.timeRemaining <= 60) {
    $timer.classList.add('warning');
  }

  // Progress bar
  var elapsed  = state.totalTime - state.timeRemaining;
  var progress = state.totalTime > 0 ? elapsed / state.totalTime : 0;
  var filled   = Math.round(progress * PROGRESS_WIDTH);
  var empty    = PROGRESS_WIDTH - filled;
  var bar      = '[' + repeat('█', filled) + repeat('░', empty) + ']';
  var pct      = Math.round(progress * 100);

  $bar.textContent = bar;
  $pct.textContent = padLeft(pct + '%', 4);
}

// ── Logging ──

function addLog(type, message) {
  var line = document.createElement('div');
  line.className = 'log-line ' + type;

  var ts = timestamp();
  var prefix = '';

  switch (type) {
    case 'system':  prefix = '[SYS]  '; break;
    case 'info':    prefix = '[INFO] '; break;
    case 'success': prefix = '[DONE] '; break;
    case 'warn':    prefix = '[WARN] '; break;
    case 'error':   prefix = '[ERR]  '; break;
    case 'command': prefix = '';         break;
  }

  var tsSpan = '<span class="log-timestamp">' + ts + ' </span>';

  if (type === 'command') {
    line.innerHTML = tsSpan + message;
  } else {
    line.innerHTML = tsSpan + prefix + message;
  }

  $log.appendChild(line);

  // Trim old lines
  while ($log.children.length > MAX_LOG_LINES) {
    $log.removeChild($log.firstChild);
  }

  // Scroll to bottom
  $log.scrollTop = $log.scrollHeight;
}

// ── Helpers ──

function formatTime(seconds) {
  var m = Math.floor(seconds / 60);
  var s = seconds % 60;
  return padLeft(m, 2) + ':' + padLeft(s, 2);
}

function padLeft(val, len) {
  var str = String(val);
  while (str.length < len) str = '0' + str;
  return str;
}

function repeat(char, count) {
  var result = '';
  for (var i = 0; i < count; i++) result += char;
  return result;
}

function timestamp() {
  var now = new Date();
  return padLeft(now.getHours(), 2) + ':' +
         padLeft(now.getMinutes(), 2) + ':' +
         padLeft(now.getSeconds(), 2);
}
