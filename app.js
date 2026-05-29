/**
 * AURA Time Suite - Core Application Engine
 * Premium features:
 *  - Sweeping analog second hand chronograph
 *  - Web Audio API real-time synthesiser (4 pre-configured rich sounds)
 *  - Persistent alarm management (Local Storage)
 *  - High-accuracy performance-delta stopwatch
 *  - SVG circular countdown timer
 */

document.addEventListener('DOMContentLoaded', () => {
  // ==========================================================================
  // 1. STATE & CORE AUDIO OBJECTS
  // ==========================================================================
  let alarms = JSON.parse(localStorage.getItem('aura_alarms')) || [];
  let activeRingingAlarm = null;
  let activeRingingTimer = false;
  
  // Audio state
  let audioCtx = null;
  let activeSynthesizerInterval = null;
  let activeOscillators = [];
  let isMuted = false;

  // Tabs element bindings
  const tabButtons = document.querySelectorAll('.tab-btn');
  const tabContents = document.querySelectorAll('.tab-content');

  // Audio permission elements
  const audioBanner = document.getElementById('audio-banner');
  const btnCloseBanner = document.getElementById('btn-close-banner');

  // Init Audio Context on first interaction
  function initAudioContext() {
    if (!audioCtx) {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume();
    }
  }

  // Visual/Audio unlock hook
  document.body.addEventListener('click', () => {
    initAudioContext();
    if (audioCtx && audioCtx.state === 'running') {
      audioBanner.classList.add('hidden');
    }
  }, { once: false });

  // Show banner if blocked
  setTimeout(() => {
    if (!audioCtx || audioCtx.state === 'suspended') {
      audioBanner.classList.remove('hidden');
    }
  }, 1500);

  btnCloseBanner.addEventListener('click', (e) => {
    e.stopPropagation();
    audioBanner.classList.add('hidden');
  });

  // ==========================================================================
  // 2. TAB SWITCHING SYSTEM
  // ==========================================================================
  tabButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      const targetTabId = btn.getAttribute('data-tab');
      
      tabButtons.forEach(b => b.classList.remove('active'));
      tabContents.forEach(c => c.classList.remove('active'));
      
      btn.classList.add('active');
      const targetTab = document.getElementById(targetTabId);
      targetTab.classList.add('active');
      
      // Additional visual states or pauses
      if (targetTabId !== 'stopwatch-tab') {
        // Optimize resources if necessary
      }
    });
  });

  // ==========================================================================
  // 3. SOUND SYNTHESIZER (WEB AUDIO API)
  // ==========================================================================
  
  /**
   * Synthesizes audio triggers dynamically.
   * Prevents CORS and network latency.
   */
  function startSynthesizedAlarm(toneType) {
    initAudioContext();
    if (!audioCtx) return;
    
    // Clear any previous loops
    stopSynthesizedAlarm();

    let beat = 0;
    
    const playTone = () => {
      if (audioCtx.state === 'suspended') return;
      
      const now = audioCtx.currentTime;
      
      switch (toneType) {
        case 'classic': // Repetitive high pitch digital beeps
          {
            const osc = audioCtx.createOscillator();
            const gainNode = audioCtx.createGain();
            osc.type = 'square';
            osc.frequency.setValueAtTime(880, now); // A5 note
            
            gainNode.gain.setValueAtTime(0.3, now);
            gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.12);
            
            osc.connect(gainNode);
            gainNode.connect(audioCtx.destination);
            
            osc.start(now);
            osc.stop(now + 0.15);
            activeOscillators.push(osc);
          }
          break;
          
        case 'melodic': // Beautiful crystalline xylophone sweep
          {
            const notes = [523.25, 659.25, 783.99, 1046.50]; // C5, E5, G5, C6 arpeggio
            const currentNote = notes[beat % notes.length];
            
            const osc = audioCtx.createOscillator();
            const gainNode = audioCtx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(currentNote, now);
            
            gainNode.gain.setValueAtTime(0.25, now);
            gainNode.gain.exponentialRampToValueAtTime(0.005, now + 0.4);
            
            osc.connect(gainNode);
            gainNode.connect(audioCtx.destination);
            
            osc.start(now);
            osc.stop(now + 0.45);
            activeOscillators.push(osc);
          }
          break;
          
        case 'scifi': // Linear frequency sweeps (space whoop)
          {
            const osc = audioCtx.createOscillator();
            const gainNode = audioCtx.createGain();
            osc.type = 'sawtooth';
            
            // Sweep frequency upwards rapidly
            osc.frequency.setValueAtTime(300, now);
            osc.frequency.exponentialRampToValueAtTime(1200, now + 0.35);
            
            gainNode.gain.setValueAtTime(0.18, now);
            gainNode.gain.exponentialRampToValueAtTime(0.005, now + 0.38);
            
            osc.connect(gainNode);
            gainNode.connect(audioCtx.destination);
            
            osc.start(now);
            osc.stop(now + 0.4);
            activeOscillators.push(osc);
          }
          break;
          
        case 'zen': // Deep ambient expanding dome chime
          if (beat % 4 === 0) { // Slow ambient trigger
            const osc1 = audioCtx.createOscillator();
            const osc2 = audioCtx.createOscillator();
            const gainNode = audioCtx.createGain();
            
            osc1.type = 'triangle';
            osc1.frequency.setValueAtTime(220, now); // A3
            
            osc2.type = 'sine';
            osc2.frequency.setValueAtTime(221.5, now); // Binaural beat warmth
            
            gainNode.gain.setValueAtTime(0.35, now);
            gainNode.gain.linearRampToValueAtTime(0.1, now + 0.8);
            gainNode.gain.exponentialRampToValueAtTime(0.001, now + 2.8);
            
            osc1.connect(gainNode);
            osc2.connect(gainNode);
            gainNode.connect(audioCtx.destination);
            
            osc1.start(now);
            osc2.start(now);
            osc1.stop(now + 3.0);
            osc2.stop(now + 3.0);
            
            activeOscillators.push(osc1, osc2);
          }
          break;
      }
      
      beat++;
    };

    // Trigger immediately
    playTone();
    
    // Set looping interval matching the tone pace
    const intervalMs = toneType === 'zen' ? 1000 : (toneType === 'melodic' ? 250 : 500);
    activeSynthesizerInterval = setInterval(playTone, intervalMs);
  }

  function stopSynthesizedAlarm() {
    if (activeSynthesizerInterval) {
      clearInterval(activeSynthesizerInterval);
      activeSynthesizerInterval = null;
    }
    
    // Stop all active oscs cleanly to avoid crackling
    activeOscillators.forEach(osc => {
      try {
        osc.stop();
      } catch(e) {}
    });
    activeOscillators = [];
  }

  // ==========================================================================
  // 4. DIGITAL & ANALOG CLOCK ENGINE
  // ==========================================================================
  const analogHourHand = document.getElementById('analog-hour');
  const analogMinuteHand = document.getElementById('analog-minute');
  const analogSecondHand = document.getElementById('analog-second');
  
  const digitalDate = document.getElementById('digital-date');
  const digitalTime = document.getElementById('digital-time');
  const digitalAmPm = document.getElementById('digital-ampm');

  const DAYS_KO = ['일요일', '월요일', '화요일', '수요일', '목요일', '금요일', '토요일'];

  function updateClocks() {
    const now = new Date();
    const hours = now.getHours();
    const minutes = now.getMinutes();
    const seconds = now.getSeconds();
    const milliseconds = now.getMilliseconds();

    // 1. Smooth sweeping analog hands degrees
    const secDeg = (seconds * 6) + (milliseconds * 0.006);
    const minDeg = (minutes * 6) + (seconds * 0.1);
    const hrDeg = ((hours % 12) * 30) + (minutes * 0.5);

    analogSecondHand.setAttribute('transform', `rotate(${secDeg} 100 100)`);
    analogMinuteHand.setAttribute('transform', `rotate(${minDeg} 100 100)`);
    analogHourHand.setAttribute('transform', `rotate(${hrDeg} 100 100)`);

    // 2. Format digital time
    const displayHours = hours % 12 || 12;
    const ampmStr = hours >= 12 ? 'PM' : 'AM';
    const hrStr = String(displayHours).padStart(2, '0');
    const minStr = String(minutes).padStart(2, '0');
    const secStr = String(seconds).padStart(2, '0');

    digitalTime.textContent = `${hrStr}:${minStr}:${secStr}`;
    digitalAmPm.textContent = ampmStr;

    // 3. Format digital date (only update occasionally to optimize)
    if (milliseconds < 50) {
      const year = now.getFullYear();
      const month = String(now.getMonth() + 1).padStart(2, '0');
      const date = String(now.getDate()).padStart(2, '0');
      const dayName = DAYS_KO[now.getDay()];
      digitalDate.textContent = `${year}년 ${month}월 ${date}일 ${dayName}`;
      
      // 4. Background Scheduler Alarm Check
      if (seconds === 0) {
        checkAlarmsTrigger(now);
      }
    }

    requestAnimationFrame(updateClocks);
  }

  // Kick off sweeping clock loop
  requestAnimationFrame(updateClocks);

  // ==========================================================================
  // 5. ALARM SCHEDULER & DASHBOARD
  // ==========================================================================
  const alarmsListContainer = document.getElementById('alarms-list');
  const noAlarmsMsg = document.getElementById('no-alarms-msg');
  const btnAddAlarm = document.getElementById('btn-add-alarm');
  const alarmModal = document.getElementById('alarm-modal');
  const btnCloseModal = document.getElementById('btn-close-modal');
  const btnCancelAlarm = document.getElementById('btn-cancel-alarm');
  const alarmForm = document.getElementById('alarm-form');

  // Active overlay elements
  const alarmTriggerOverlay = document.getElementById('alarm-trigger-overlay');
  const triggerTimeDigits = document.getElementById('trigger-time-digits');
  const triggerAlarmTitle = document.getElementById('trigger-alarm-title');
  const triggerSoundName = document.getElementById('trigger-sound-name');
  const btnTriggerSnooze = document.getElementById('btn-trigger-snooze');
  const btnTriggerDismiss = document.getElementById('btn-trigger-dismiss');

  // Trigger sound maps
  const SOUND_NAMES = {
    classic: '클래식 디지털',
    melodic: '부드러운 실로폰',
    scifi: '우주 정거장 경보',
    zen: '평온한 젠(Zen)'
  };

  // Render alarms to the container
  function renderAlarms() {
    // Clear list but retain the message template if empty
    const alarmCards = alarmsListContainer.querySelectorAll('.alarm-card');
    alarmCards.forEach(card => card.remove());

    if (alarms.length === 0) {
      noAlarmsMsg.classList.remove('hidden');
      return;
    }

    noAlarmsMsg.classList.add('hidden');

    // Sort alarms by time
    alarms.sort((a, b) => {
      if (a.hour !== b.hour) return a.hour - b.hour;
      return a.minute - b.minute;
    });

    alarms.forEach(alarm => {
      const card = document.createElement('div');
      card.className = `alarm-card ${alarm.active ? 'active-ring' : 'inactive-alarm'}`;
      card.dataset.id = alarm.id;

      const displayHour = alarm.hour % 12 || 12;
      const ampm = alarm.hour >= 12 ? 'PM' : 'AM';
      const timeStr = `${String(displayHour).padStart(2, '0')}:${String(alarm.minute).padStart(2, '0')}`;
      const labelText = alarm.label || '알람';
      const toneLabel = SOUND_NAMES[alarm.sound] || '클래식';

      // Weekdays rendering
      const daysAbbr = ['일', '월', '화', '수', '목', '금', '토'];
      let daysHtml = '';
      
      if (!alarm.repeatDays || alarm.repeatDays.length === 0) {
        daysHtml = '<span class="day-badge">한 번만 울림</span>';
      } else if (alarm.repeatDays.length === 7) {
        daysHtml = '<span class="day-badge active-day">매일</span>';
      } else {
        daysHtml = daysAbbr.map((day, idx) => {
          const isSelected = alarm.repeatDays.includes(idx);
          return `<span class="day-badge ${isSelected ? 'active-day' : ''}">${day}</span>`;
        }).join('');
      }

      card.innerHTML = `
        <div class="alarm-card-header">
          <div class="alarm-card-time">
            <span>${timeStr}</span>
            <span class="alarm-card-ampm">${ampm}</span>
          </div>
          <label class="toggle-switch">
            <input type="checkbox" class="alarm-toggle-btn" ${alarm.active ? 'checked' : ''}>
            <span class="slider"></span>
          </label>
        </div>
        <div class="alarm-card-body">
          <div class="alarm-card-label">${labelText}</div>
          <div class="alarm-card-days">${daysHtml}</div>
        </div>
        <div class="alarm-card-footer">
          <span class="alarm-tone-tag">
            <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M9 18V5l12-2v13"/>
              <circle cx="6" cy="18" r="3"/>
              <circle cx="18" cy="16" r="3"/>
            </svg>
            ${toneLabel}
          </span>
          <button class="btn-delete-alarm" title="알람 삭제">
            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <polyline points="3 6 5 6 21 6"/>
              <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
              <line x1="10" y1="11" x2="10" y2="17"/>
              <line x1="14" y1="11" x2="14" y2="17"/>
            </svg>
          </button>
        </div>
      `;

      // Attach event listeners to card elements
      const toggleCheckbox = card.querySelector('.alarm-toggle-btn');
      toggleCheckbox.addEventListener('change', () => {
        alarm.active = toggleCheckbox.checked;
        saveAlarms();
        renderAlarms();
      });

      const btnDelete = card.querySelector('.btn-delete-alarm');
      btnDelete.addEventListener('click', () => {
        alarms = alarms.filter(a => a.id !== alarm.id);
        saveAlarms();
        renderAlarms();
      });

      alarmsListContainer.appendChild(card);
    });
  }

  function saveAlarms() {
    localStorage.setItem('aura_alarms', JSON.stringify(alarms));
  }

  // Modal Open & Close logic
  btnAddAlarm.addEventListener('click', () => {
    // Prefill form defaults with current hour
    const now = new Date();
    document.getElementById('alarm-hr-input').value = String(now.getHours()).padStart(2, '0');
    document.getElementById('alarm-min-input').value = String(now.getMinutes()).padStart(2, '0');
    document.getElementById('alarm-label-input').value = '';
    document.getElementById('alarm-snooze-toggle').checked = true;
    
    // Clear repeat checkboxes
    const dayCheckboxes = document.querySelectorAll('input[name="alarm-days"]');
    dayCheckboxes.forEach(cb => cb.checked = false);

    alarmModal.style.display = 'flex';
  });

  const closeModal = () => {
    alarmModal.style.display = 'none';
  };

  btnCloseModal.addEventListener('click', closeModal);
  btnCancelAlarm.addEventListener('click', closeModal);
  
  // Submit new alarm form
  alarmForm.addEventListener('submit', (e) => {
    e.preventDefault();
    
    const hr = parseInt(document.getElementById('alarm-hr-input').value, 10);
    const min = parseInt(document.getElementById('alarm-min-input').value, 10);
    const sound = document.getElementById('alarm-sound-select').value;
    const label = document.getElementById('alarm-label-input').value.trim() || '알람';
    const snooze = document.getElementById('alarm-snooze-toggle').checked;
    
    const dayCheckboxes = document.querySelectorAll('input[name="alarm-days"]:checked');
    const repeatDays = Array.from(dayCheckboxes).map(cb => parseInt(cb.value, 10));

    const newAlarm = {
      id: Date.now().toString(),
      hour: hr,
      minute: min,
      sound: sound,
      label: label,
      snoozeEnabled: snooze,
      repeatDays: repeatDays,
      active: true
    };

    alarms.push(newAlarm);
    saveAlarms();
    renderAlarms();
    closeModal();
  });

  // Verify and trigger alarms
  function checkAlarmsTrigger(dateObj) {
    if (activeRingingAlarm || activeRingingTimer) return; // Prevent multiple overlaps

    const currentHour = dateObj.getHours();
    const currentMin = dateObj.getMinutes();
    const currentDay = dateObj.getDay();

    alarms.forEach(alarm => {
      if (!alarm.active) return;
      
      // Match hour & minute
      if (alarm.hour === currentHour && alarm.minute === currentMin) {
        
        // Match day repeating if set
        if (alarm.repeatDays && alarm.repeatDays.length > 0) {
          if (!alarm.repeatDays.includes(currentDay)) {
            return; // Not scheduled for today
          }
        } else {
          // If a one-shot alarm triggers, turn it off for next run
          alarm.active = false;
          saveAlarms();
          setTimeout(renderAlarms, 1000); // Defer list update slightly
        }

        // Fire alarm overlay & tone!
        triggerAlarmOverlay(alarm);
      }
    });
  }

  // Triggering visual overlay & sound synthesizer
  function triggerAlarmOverlay(alarm) {
    activeRingingAlarm = alarm;
    
    const hrStr = String(alarm.hour).padStart(2, '0');
    const minStr = String(alarm.minute).padStart(2, '0');
    
    triggerTimeDigits.textContent = `${hrStr}:${minStr}`;
    triggerAlarmTitle.textContent = alarm.label || '알람 울림';
    triggerSoundName.textContent = SOUND_NAMES[alarm.sound] || '클래식';
    
    // Hide snooze if disabled
    if (alarm.snoozeEnabled) {
      btnTriggerSnooze.classList.remove('hidden');
    } else {
      btnTriggerSnooze.classList.add('hidden');
    }

    alarmTriggerOverlay.classList.remove('hidden');
    
    // Sound on!
    startSynthesizedAlarm(alarm.sound);
  }

  // Dismiss Alarm Action
  function dismissActiveAlarm() {
    if (!activeRingingAlarm) return;
    
    stopSynthesizedAlarm();
    alarmTriggerOverlay.classList.add('hidden');
    activeRingingAlarm = null;
  }

  // Snooze Action (Adds a temporary alarm 5 mins in the future)
  function snoozeActiveAlarm() {
    if (!activeRingingAlarm) return;
    
    stopSynthesizedAlarm();
    alarmTriggerOverlay.classList.add('hidden');
    
    const now = new Date();
    const snoozeMinutes = 5;
    now.setMinutes(now.getMinutes() + snoozeMinutes);
    
    const snoozedAlarm = {
      id: `snooze_${Date.now()}`,
      hour: now.getHours(),
      minute: now.getMinutes(),
      sound: activeRingingAlarm.sound,
      label: `[다시 울림] ${activeRingingAlarm.label}`,
      snoozeEnabled: false, // Don't let it infinite snooze without re-enabling
      repeatDays: [],
      active: true
    };
    
    // Push temporary snooze alarm to volatile stack
    alarms.push(snoozedAlarm);
    renderAlarms();
    
    activeRingingAlarm = null;
  }

  btnTriggerDismiss.addEventListener('click', dismissActiveAlarm);
  btnTriggerSnooze.addEventListener('click', snoozeActiveAlarm);

  // Bind keyboard hotkeys (Esc to dismiss, Space to snooze)
  window.addEventListener('keydown', (e) => {
    if (activeRingingAlarm || activeRingingTimer) {
      if (e.key === 'Escape') {
        if (activeRingingAlarm) dismissActiveAlarm();
        if (activeRingingTimer) dismissActiveTimerAlarm();
      } else if (e.key === ' ' || e.code === 'Space') {
        e.preventDefault();
        if (activeRingingAlarm && activeRingingAlarm.snoozeEnabled) {
          snoozeActiveAlarm();
        } else if (activeRingingTimer) {
          dismissActiveTimerAlarm();
        }
      }
    }
  });

  // Render alarms on startup
  renderAlarms();

  // ==========================================================================
  // 6. STOPWATCH COMPONENT LOGIC
  // ==========================================================================
  let swStartTime = 0;
  let swElapsedTime = 0;
  let swInterval = null;
  let swRunning = false;
  let swLaps = [];
  let lastLapTime = 0;

  const swTimeDisplay = document.getElementById('sw-time');
  const btnSwStartStop = document.getElementById('btn-sw-start-stop');
  const btnSwLap = document.getElementById('btn-sw-lap');
  const btnSwReset = document.getElementById('btn-sw-reset');
  const swPlayIcon = document.getElementById('sw-play-icon');
  const swBtnText = document.getElementById('sw-btn-text');
  const swLapsBox = document.getElementById('sw-laps-box');
  const swLapsList = document.getElementById('sw-laps-list');
  const btnClearLaps = document.getElementById('btn-clear-laps');

  function updateStopwatchDisplay() {
    const elapsed = swRunning ? (performance.now() - swStartTime + swElapsedTime) : swElapsedTime;
    
    const minutes = Math.floor(elapsed / 60000);
    const seconds = Math.floor((elapsed % 60000) / 1000);
    const centiseconds = Math.floor((elapsed % 1000) / 10);
    
    swTimeDisplay.textContent = 
      `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}.${String(centiseconds).padStart(2, '0')}`;
  }

  function startStopwatch() {
    initAudioContext();
    swStartTime = performance.now();
    swRunning = true;
    
    // Sweeping high precision interval
    swInterval = setInterval(updateStopwatchDisplay, 10);
    
    // Transform Start button state
    btnSwStartStop.classList.remove('btn-accent');
    btnSwStartStop.classList.add('btn-secondary');
    swBtnText.textContent = '일시 정지';
    swPlayIcon.innerHTML = `
      <rect x="6" y="4" width="4" height="16"/>
      <rect x="14" y="4" width="4" height="16"/>
    `;
    
    btnSwLap.disabled = false;
    btnSwReset.disabled = true;
  }

  function stopStopwatch() {
    swElapsedTime += performance.now() - swStartTime;
    swRunning = false;
    clearInterval(swInterval);
    swInterval = null;
    
    // Restore button styles
    btnSwStartStop.classList.add('btn-accent');
    btnSwStartStop.classList.remove('btn-secondary');
    swBtnText.textContent = '시작';
    swPlayIcon.innerHTML = `<polygon points="5 3 19 12 5 21 5 3"/>`;
    
    btnSwLap.disabled = true;
    btnSwReset.disabled = false;
  }

  btnSwStartStop.addEventListener('click', () => {
    if (swRunning) {
      stopStopwatch();
    } else {
      startStopwatch();
    }
  });

  btnSwReset.addEventListener('click', () => {
    swElapsedTime = 0;
    swLaps = [];
    lastLapTime = 0;
    updateStopwatchDisplay();
    
    // UI resets
    btnSwReset.disabled = true;
    btnSwLap.disabled = true;
    swLapsBox.classList.add('hidden');
    swLapsList.innerHTML = '';
  });

  // Log Lap row
  btnSwLap.addEventListener('click', () => {
    const totalElapsed = swRunning ? (performance.now() - swStartTime + swElapsedTime) : swElapsedTime;
    const lapTime = totalElapsed - lastLapTime;
    lastLapTime = totalElapsed;
    
    const lapNumber = swLaps.length + 1;
    swLaps.push({ lapNumber, lapTime, totalElapsed });
    
    swLapsBox.classList.remove('hidden');
    
    // Sort laps visualization
    renderLapsTable();
  });

  function formatTimeShort(ms) {
    const minutes = Math.floor(ms / 60000);
    const seconds = Math.floor((ms % 60000) / 1000);
    const centiseconds = Math.floor((ms % 1000) / 10);
    return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}.${String(centiseconds).padStart(2, '0')}`;
  }

  function renderLapsTable() {
    swLapsList.innerHTML = '';
    
    // Find min and max laps to color code fastest/slowest
    let minIndex = -1;
    let maxIndex = -1;
    
    if (swLaps.length >= 2) {
      let minLap = Infinity;
      let maxLap = -Infinity;
      
      swLaps.forEach((lap, idx) => {
        if (lap.lapTime < minLap) {
          minLap = lap.lapTime;
          minIndex = idx;
        }
        if (lap.lapTime > maxLap) {
          maxLap = lap.lapTime;
          maxIndex = idx;
        }
      });
    }

    // Insert records in reverse order
    for (let i = swLaps.length - 1; i >= 0; i--) {
      const lap = swLaps[i];
      const tr = document.createElement('tr');
      
      if (i === minIndex) tr.className = 'lap-fastest';
      if (i === maxIndex) tr.className = 'lap-slowest';
      
      tr.innerHTML = `
        <td>구간 ${lap.lapNumber} ${i === minIndex ? '⚡' : ''}${i === maxIndex ? '🐢' : ''}</td>
        <td>${formatTimeShort(lap.lapTime)}</td>
        <td>${formatTimeShort(lap.totalElapsed)}</td>
      `;
      swLapsList.appendChild(tr);
    }
  }

  btnClearLaps.addEventListener('click', () => {
    swLaps = [];
    lastLapTime = 0;
    swLapsBox.classList.add('hidden');
    swLapsList.innerHTML = '';
  });

  // ==========================================================================
  // 7. TIMER COMPONENT LOGIC
  // ==========================================================================
  let timerTotalSec = 0;
  let timerRemainingSec = 0;
  let timerInterval = null;
  let timerRunning = false;
  let timerFinishedSound = 'classic';

  const timerPickers = document.getElementById('timer-pickers');
  const timerCountdownDisplay = document.getElementById('timer-countdown-display');
  const timerCountdownTime = document.getElementById('timer-countdown-time');
  
  const timerHr = document.getElementById('timer-hr');
  const timerMin = document.getElementById('timer-min');
  const timerSec = document.getElementById('timer-sec');
  
  const btnTimerStartPause = document.getElementById('btn-timer-start-pause');
  const btnTimerCancel = document.getElementById('btn-timer-cancel');
  const timerProgressBar = document.getElementById('timer-progress-bar');
  const timerSoundSelect = document.getElementById('timer-sound');
  const timerSoundBox = document.getElementById('timer-sound-box');

  // Input corrections on blur
  [timerHr, timerMin, timerSec].forEach(input => {
    input.addEventListener('blur', () => {
      let val = parseInt(input.value, 10) || 0;
      if (val < 0) val = 0;
      
      const maxVal = input === timerHr ? 23 : 59;
      if (val > maxVal) val = maxVal;
      
      input.value = String(val).padStart(2, '0');
    });
  });

  function updateTimerRing(percent) {
    // Circle path max dash offset: 534
    const offset = 534 - (percent * 534);
    timerProgressBar.style.strokeDashoffset = offset;
  }

  function updateTimerDisplay() {
    const hr = Math.floor(timerRemainingSec / 3600);
    const min = Math.floor((timerRemainingSec % 3600) / 60);
    const sec = timerRemainingSec % 60;
    
    timerCountdownTime.textContent = 
      `${String(hr).padStart(2, '0')}:${String(min).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
  }

  function startTimer() {
    initAudioContext();
    
    if (!timerRunning && timerRemainingSec === 0) {
      // Fetch user values from pickers
      const hrs = parseInt(timerHr.value, 10) || 0;
      const mins = parseInt(timerMin.value, 10) || 0;
      const secs = parseInt(timerSec.value, 10) || 0;
      
      timerTotalSec = (hrs * 3600) + (mins * 60) + secs;
      timerRemainingSec = timerTotalSec;
    }

    if (timerRemainingSec <= 0) return; // Prevent triggering empty timers

    timerRunning = true;
    timerFinishedSound = timerSoundSelect.value;
    
    // Hide dial pickers and show display countdown
    timerPickers.classList.add('hidden');
    timerCountdownDisplay.classList.remove('hidden');
    timerSoundBox.classList.add('hidden');
    
    btnTimerStartPause.textContent = '일시 정지';
    btnTimerStartPause.classList.remove('btn-accent');
    btnTimerStartPause.classList.add('btn-secondary');
    btnTimerCancel.disabled = false;
    
    updateTimerDisplay();
    updateTimerRing(timerRemainingSec / timerTotalSec);

    timerInterval = setInterval(() => {
      timerRemainingSec--;
      
      if (timerRemainingSec <= 0) {
        clearInterval(timerInterval);
        timerInterval = null;
        timerRunning = false;
        
        updateTimerDisplay();
        updateTimerRing(0);
        triggerTimerFinishedAlarm();
      } else {
        updateTimerDisplay();
        updateTimerRing(timerRemainingSec / timerTotalSec);
      }
    }, 1000);
  }

  function pauseTimer() {
    timerRunning = false;
    clearInterval(timerInterval);
    timerInterval = null;
    
    btnTimerStartPause.textContent = '계속';
    btnTimerStartPause.classList.add('btn-accent');
    btnTimerStartPause.classList.remove('btn-secondary');
  }

  btnTimerStartPause.addEventListener('click', () => {
    if (timerRunning) {
      pauseTimer();
    } else {
      startTimer();
    }
  });

  btnTimerCancel.addEventListener('click', () => {
    timerRunning = false;
    clearInterval(timerInterval);
    timerInterval = null;
    timerRemainingSec = 0;
    timerTotalSec = 0;

    // Reset components visualization
    timerPickers.classList.remove('hidden');
    timerCountdownDisplay.classList.add('hidden');
    timerSoundBox.classList.remove('hidden');
    
    btnTimerStartPause.textContent = '시작';
    btnTimerStartPause.classList.add('btn-accent');
    btnTimerStartPause.classList.remove('btn-secondary');
    btnTimerCancel.disabled = true;

    updateTimerRing(1.0);
  });

  // Timer complete alert overlay trigger
  function triggerTimerFinishedAlarm() {
    activeRingingTimer = true;
    
    triggerTimeDigits.textContent = '00:00:00';
    triggerAlarmTitle.textContent = '타이머 시간 종료!';
    triggerSoundName.textContent = SOUND_NAMES[timerFinishedSound] || '클래식';
    
    btnTriggerSnooze.classList.add('hidden'); // No snooze on Timer

    alarmTriggerOverlay.classList.remove('hidden');
    
    // Play sound loop
    startSynthesizedAlarm(timerFinishedSound);
  }

  function dismissActiveTimerAlarm() {
    if (!activeRingingTimer) return;
    
    stopSynthesizedAlarm();
    alarmTriggerOverlay.classList.add('hidden');
    activeRingingTimer = false;
    
    // Reset timer dashboard visually
    btnTimerCancel.click();
  }
});
