// --- CONSTANTS & CONFIGURATION ---
const XP_PER_TASK = 25;
const XP_TO_LEVEL_UP_BASE = 400; // 4x Harder Difficulty
const STORAGE_KEY = 'arise_system_v6';

// --- DEFAULT STATE ---
const defaultState = {
    level: 1,
    xp: 0,
    xpToNext: 400,
    stats: { str: 10, agi: 10, vit: 10, sense: 10 },
    streak: 0,
    totalSuccess: 0,
    lastDate: null,
    wakeTime: '03:30',
    alertTime: '08:00',
    sleepData: { napTaken: false, nightSleepHours: 0 },
    reps: {},
    subTasks: {},
    completedTasks: [],
    exercises: [
        { id: 'warmup', title: 'گرم کردن عمومی', meta: '۵ دقیقه نرمش', type: 'warmup', xp: XP_PER_TASK },
        { id: 'pushup', title: 'شنا سوئدی', meta: '۴ ست ۲۰ تایی', type: 'reps', target: 80, xp: XP_PER_TASK * 1.5, subs: ['کشش سینه', 'حالت پلانک'] },
        { id: 'squat', title: 'اسکوات', meta: '۳ ست ۳۰ تایی', type: 'reps', target: 90, xp: XP_PER_TASK },
        { id: 'plank', title: 'پلانک', meta: '۳ ست ۶۰ ثانیه', type: 'timer', xp: XP_PER_TASK * 1.2 },
        { id: 'cooldown', title: 'سرد کردن و کشش', meta: '۵ دقیقه یوگا', type: 'cooldown', xp: XP_PER_TASK }
    ]
};

let state = JSON.parse(localStorage.getItem(STORAGE_KEY)) || JSON.parse(JSON.stringify(defaultState));

// --- CORE LOGIC ---
function saveState() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function addXP(amount) {
    state.xp += amount;
    if (state.xp >= state.xpToNext) {
        levelUp();
    }
    renderHome();
}

function levelUp() {
    state.level++;
    state.xp -= state.xpToNext;
    state.xpToNext = Math.floor(XP_TO_LEVEL_UP_BASE * Math.pow(1.5, state.level - 1));
    state.stats.str += 5;
    state.stats.agi += 5;
    state.stats.vit += 5;
    state.stats.sense += 5;
    alert(`🎉 LEVEL UP! تبریک! به سطح ${state.level} رسیدی.`);
    saveState();
}

function checkNewDay() {
    const today = new Date().toDateString();
    if (state.lastDate !== today) {
        // Reset daily progress
        state.reps = {};
        state.subTasks = {};
        state.completedTasks = [];
        state.sleepData.napTaken = false;
        
        // Check streak
        const yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);
        if (state.lastDate === yesterday.toDateString()) {
            state.streak++;
        } else if (state.lastDate && state.lastDate !== today) {
            state.streak = 0;
        }
        
        state.lastDate = today;
        saveState();
    }
}

// --- RENDER FUNCTIONS ---
function renderHome() {
    document.getElementById('home-level').textContent = state.level;
    
    const percent = Math.min(100, Math.round((state.xp / state.xpToNext) * 100));
    document.getElementById('home-percent').textContent = `${percent}%`;
    document.getElementById('home-bar').style.width = `${percent}%`;
    
    document.getElementById('home-streak').textContent = state.streak;
    document.getElementById('home-total').textContent = state.totalSuccess;
    document.getElementById('home-wake-time').textContent = state.wakeTime;
    
    const now = new Date();
    const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    document.getElementById('home-gregorian').textContent = now.toLocaleDateString('fa-IR', options);
}

function renderWorkout() {
    const list = document.getElementById('workout-list');
    list.innerHTML = '';
    
    let completedCount = 0;
    const totalTasks = state.exercises.length;
    
    state.exercises.forEach(ex => {
        const isDone = state.completedTasks.includes(ex.id);
        if (isDone) completedCount++;
        
        const card = document.createElement('div');
        card.className = 'card';
        card.style.marginBottom = '16px';
        
        let content = `
            <div class="task-header">
                <div>
                    <div class="task-title">${ex.title}</div>
                    <div class="task-meta">${ex.meta}</div>
                </div>
                ${isDone ? '<span style="color:var(--success); font-size:1.2rem;">✓</span>' : ''}
            </div>
        `;
        
        // Render Sub-tasks
        if (ex.subs && ex.subs.length > 0) {
            content += `<div class="sub-tasks">`;
            ex.subs.forEach((sub, idx) => {
                const isActive = state.subTasks[ex.id] && state.subTasks[ex.id].includes(idx);
                content += `<button class="sub-btn ${isActive ? 'active' : ''}" onclick="toggleSubTask('${ex.id}', ${idx})">${sub}</button>`;
            });
            content += `</div>`;
        }
        
        // Render Rep Counter
        if (ex.type === 'reps') {
            const currentReps = state.reps[ex.id] || 0;
            content += `
                <div class="counter-row">
                    <button class="cnt-btn cnt-minus" onclick="updateReps('${ex.id}', -1)">-</button>
                    <span style="font-weight:bold; color:white;">${currentReps} / ${ex.target || '?'}</span>
                    <button class="cnt-btn cnt-plus" onclick="updateReps('${ex.id}', 1)">+</button>
                </div>
            `;
        }
        
        // Main Complete Button
        content += `<button class="main-check ${isDone ? 'done' : ''}" onclick="toggleTask('${ex.id}')">
            ${isDone ? 'تکمیل شد ✓' : 'ثبت تکمیل'}
        </button>`;
        
        card.innerHTML = content;
        list.appendChild(card);
    });
    
    const workoutPercent = Math.round((completedCount / totalTasks) * 100);
    document.getElementById('workout-percent-text').textContent = `${workoutPercent}%`;
    document.getElementById('workout-bar').style.width = `${workoutPercent}%`;
    
    const now = new Date();
    document.getElementById('workout-date').textContent = now.toLocaleDateString('fa-IR', { month: 'long', day: 'numeric' });
}

function renderSettings() {
    document.getElementById('set-wake').value = state.wakeTime;
    document.getElementById('set-alert').value = state.alertTime;
    
    const container = document.getElementById('settings-exercises');
    container.innerHTML = '';
    
    state.exercises.forEach((ex, index) => {
        const div = document.createElement('div');
        div.style.cssText = 'display:flex; justify-content:space-between; align-items:center; padding:12px 0; border-bottom:1px solid var(--border);';
        div.innerHTML = `
            <div>
                <div style="font-size:0.9rem; color:white;">${ex.title}</div>
                <div style="font-size:0.75rem; color:var(--dim);">${ex.meta}</div>
            </div>
            <button onclick="removeExercise(${index})" style="background:#ff4444; color:white; border:none; padding:6px 12px; border-radius:6px; cursor:pointer; font-size:0.8rem;">حذف</button>
        `;
        container.appendChild(div);
    });
}

function renderHistory() {
    document.getElementById('hist-active').textContent = state.totalSuccess;
    const rate = state.totalSuccess > 0 ? Math.round((state.totalSuccess / Math.max(1, state.streak + state.totalSuccess)) * 100) : 0;
    document.getElementById('hist-rate').textContent = rate;
    
    // Simple calendar rendering for current month
    const grid = document.getElementById('calendar-grid');
    grid.innerHTML = '';
    const days = ['ش', 'ی', 'د', 'س', 'چ', 'پ', 'ج'];
    days.forEach(d => {
        grid.innerHTML += `<div class="cal-day header">${d}</div>`;
    });
    
    const now = new Date();
    document.getElementById('cal-month-title').textContent = now.toLocaleDateString('fa-IR', { month: 'long', year: 'numeric' });
    
    // Placeholder calendar logic (replace with full Jalali calendar lib for production)
    for(let i=1; i<=30; i++) {
        const isToday = i === now.getDate();
        const isSuccess = i <= now.getDate() && Math.random() > 0.3; // Mock data
        let cls = 'cal-day';
        if(isToday) cls += ' today';
        else if(isSuccess) cls += ' success';
        else if(i < now.getDate()) cls += ' fail';
        
        grid.innerHTML += `<div class="${cls}">${i}</div>`;
    }
}

function updateSleepUI() {
    const wake = document.getElementById('wakeTime').value || state.wakeTime;
    const sleep = document.getElementById('sleepTime').value || '22:00';
    
    // Calculate duration
    let [wH, wM] = wake.split(':').map(Number);
    let [sH, sM] = sleep.split(':').map(Number);
    let diff = (wH * 60 + wM) - (sH * 60 + sM);
    if(diff < 0) diff += 24 * 60;
    
    const hours = Math.floor(diff / 60);
    const mins = diff % 60;
    document.getElementById('sleepDuration').textContent = `${hours} ساعت و ${mins} دقیقه`;
    
    const btn = document.getElementById('napBtn');
    if(state.sleepData.napTaken) {
        btn.classList.add('taken');
        btn.textContent = 'چرت ثبت شد ✓';
    } else {
        btn.classList.remove('taken');
        btn.textContent = 'ثبت چرت (+15 XP)';
    }
}

// --- ACTION HANDLERS ---
function navTo(pageId) {
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
    
    document.getElementById(`page-${pageId}`).classList.add('active');
    document.getElementById(`nav-${pageId}`).classList.add('active');
    
    if(pageId === 'workout') renderWorkout();
    if(pageId === 'history') renderHistory();
    if(pageId === 'settings') renderSettings();
    if(pageId === 'life') updateSleepUI();
}

function toggleTask(id) {
    if(state.completedTasks.includes(id)) {
        state.completedTasks = state.completedTasks.filter(t => t !== id);
    } else {
        state.completedTasks.push(id);
        const ex = state.exercises.find(e => e.id === id);
        if(ex) addXP(ex.xp);
    }
    saveState();
    renderWorkout();
}

function toggleSubTask(exId, subIdx) {
    if(!state.subTasks[exId]) state.subTasks[exId] = [];
    const arr = state.subTasks[exId];
    const pos = arr.indexOf(subIdx);
    if(pos > -1) arr.splice(pos, 1);
    else arr.push(subIdx);
    saveState();
    renderWorkout();
}

function updateReps(exId, delta) {
    if(!state.reps[exId]) state.reps[exId] = 0;
    state.reps[exId] = Math.max(0, state.reps[exId] + delta);
    saveState();
    renderWorkout();
}

function claimNap() {
    if(!state.sleepData.napTaken) {
        state.sleepData.napTaken = true;
        addXP(15);
        updateSleepUI();
        saveState();
    }
}

function saveSetting(key, value) {
    if(key === 'wake') state.wakeTime = value;
    if(key === 'alert') state.alertTime = value;
    saveState();
    renderHome();
}

function updateSleep() {
    state.wakeTime = document.getElementById('wakeTime').value;
    saveState();
    updateSleepUI();
}

// NEW FUNCTION: Add Exercise with Sub-tasks
function addNewExercise() {
    const title = document.getElementById('new-ex-title').value.trim();
    const meta = document.getElementById('new-ex-meta').value.trim();
    const type = document.getElementById('new-ex-type').value;
    const subsText = document.getElementById('new-ex-subs').value.trim();
    
    if (!title || !meta) {
        alert('لطفاً نام حرکت و توضیحات/زمان را وارد کنید.');
        return;
    }

    let subs = [];
    if (subsText) {
        subs = subsText.split('\n').map(s => s.trim()).filter(s => s.length > 0);
    }

    const newEx = {
        id: 'custom_' + Date.now(),
        title: title,
        meta: meta,
        type: type,
        xp: XP_PER_TASK,
        target: type === 'reps' ? 10 : undefined,
        subs: subs.length > 0 ? subs : undefined
    };

    state.exercises.push(newEx);
    
    if (type === 'reps') state.reps[newEx.id] = 0;
    if (subs.length > 0) state.subTasks[newEx.id] = [];

    saveState();
    
    document.getElementById('new-ex-title').value = '';
    document.getElementById('new-ex-meta').value = '';
    document.getElementById('new-ex-subs').value = '';
    
    renderSettings();
    renderWorkout();
    alert(`تمرین "${title}" با موفقیت اضافه شد!`);
}

function removeExercise(index) {
    if(confirm('آیا از حذف این تمرین مطمئن هستید؟')) {
        const ex = state.exercises[index];
        state.exercises.splice(index, 1);
        delete state.reps[ex.id];
        delete state.subTasks[ex.id];
        saveState();
        renderSettings();
        renderWorkout();
    }
}

function changeMonth(dir) {
    // Placeholder for calendar navigation
    alert('قابلیت تغییر ماه در نسخه بعدی فعال می‌شود.');
}

function closeTimer() {
    document.getElementById('timer-modal').style.display = 'none';
}

// --- INITIALIZATION ---
checkNewDay();
renderHome();
updateSleepUI();
function resetAllData() {
    if (confirm('آیا مطمئن هستید؟ تمام سطوح، تمرینات و تاریخچه برای همیشه حذف خواهند شد.')) {
        localStorage.removeItem(STORAGE_KEY);
        alert('تمام اطلاعات پاک شد. صفحه در حال بارگذاری مجدد...');
        location.reload();
    }
}
