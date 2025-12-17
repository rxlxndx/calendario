let currentDate = new Date();
let data = loadData();
let currentEditingDate = null;

const monthNames = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
    'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];

function loadData() {
    const saved = localStorage.getItem('calendarData');
    return saved ? JSON.parse(saved) : {};
}

function saveData() {
    localStorage.setItem('calendarData', JSON.stringify(data));
}

function getDateKey(date) {
    return `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;
}

// ===== PREDICCIÓN =====
function calculatePrediction() {
    const menstruationDates = Object.keys(data)
        .filter(key => data[key].menstruation)
        .map(key => {
            const [year, month, day] = key.split('-');
            return new Date(year, month - 1, day);
        })
        .sort((a, b) => a - b);

    if (menstruationDates.length < 2) {
        document.getElementById('nextPeriod').textContent = 'Registra más ciclos para predicción';
        return null;
    }

    // Agrupar por períodos
    const periods = [];
    let currentPeriod = [menstruationDates[0]];
    
    for (let i = 1; i < menstruationDates.length; i++) {
        const daysDiff = (menstruationDates[i] - menstruationDates[i-1]) / (1000 * 60 * 60 * 24);
        if (daysDiff <= 7) {
            currentPeriod.push(menstruationDates[i]);
        } else {
            periods.push(currentPeriod);
            currentPeriod = [menstruationDates[i]];
        }
    }
    periods.push(currentPeriod);

    if (periods.length < 2) {
        document.getElementById('nextPeriod').textContent = 'Registra más ciclos para predicción';
        return null;
    }

    // Calcular ciclo promedio
    const cycleLengths = [];
    for (let i = 1; i < periods.length; i++) {
        const days = (periods[i][0] - periods[i-1][0]) / (1000 * 60 * 60 * 24);
        cycleLengths.push(days);
    }

    const avgCycle = Math.round(cycleLengths.reduce((a, b) => a + b) / cycleLengths.length);
    const lastPeriodStart = periods[periods.length - 1][0];
    const nextPeriod = new Date(lastPeriodStart);
    nextPeriod.setDate(nextPeriod.getDate() + avgCycle);

    const today = new Date();
    const daysUntil = Math.ceil((nextPeriod - today) / (1000 * 60 * 60 * 24));

    if (daysUntil > 0) {
        document.getElementById('nextPeriod').textContent = 
            `${nextPeriod.getDate()}/${nextPeriod.getMonth() + 1}/${nextPeriod.getFullYear()} (en ${daysUntil} días)`;
    } else {
        document.getElementById('nextPeriod').textContent = 'Ya debería haber llegado';
    }

    return { nextPeriod, avgCycle };
}

// ===== ESTADÍSTICAS =====
function calculateStats() {
    const menstruationDates = Object.keys(data)
        .filter(key => data[key].menstruation)
        .map(key => {
            const [year, month, day] = key.split('-');
            return new Date(year, month - 1, day);
        })
        .sort((a, b) => a - b);

    if (menstruationDates.length === 0) {
        document.getElementById('avgCycle').textContent = '-';
        document.getElementById('avgPeriod').textContent = '-';
        document.getElementById('lastPeriod').textContent = '-';
        document.getElementById('totalDays').textContent = '0';
        return;
    }

    // Agrupar períodos
    const periods = [];
    let currentPeriod = [menstruationDates[0]];
    
    for (let i = 1; i < menstruationDates.length; i++) {
        const daysDiff = (menstruationDates[i] - menstruationDates[i-1]) / (1000 * 60 * 60 * 24);
        if (daysDiff <= 7) {
            currentPeriod.push(menstruationDates[i]);
        } else {
            periods.push(currentPeriod);
            currentPeriod = [menstruationDates[i]];
        }
    }
    periods.push(currentPeriod);

    // Ciclo promedio
    if (periods.length >= 2) {
        const cycleLengths = [];
        for (let i = 1; i < periods.length; i++) {
            const days = (periods[i][0] - periods[i-1][0]) / (1000 * 60 * 60 * 24);
            cycleLengths.push(days);
        }
        const avgCycle = Math.round(cycleLengths.reduce((a, b) => a + b) / cycleLengths.length);
        document.getElementById('avgCycle').textContent = `${avgCycle} días`;
    } else {
        document.getElementById('avgCycle').textContent = 'Faltan datos';
    }

    // Duración promedio del período
    const periodLengths = periods.map(p => p.length);
    const avgPeriod = Math.round(periodLengths.reduce((a, b) => a + b) / periodLengths.length);
    document.getElementById('avgPeriod').textContent = `${avgPeriod} días`;

    // Último período
    const lastPeriod = periods[periods.length - 1][0];
    document.getElementById('lastPeriod').textContent = 
        `${lastPeriod.getDate()}/${lastPeriod.getMonth() + 1}/${lastPeriod.getFullYear()}`;

    // Total días
    document.getElementById('totalDays').textContent = Object.keys(data).length;
}

function toggleStats() {
    const panel = document.getElementById('statsPanel');
    if (panel.style.display === 'none') {
        calculateStats();
        panel.style.display = 'block';
    } else {
        panel.style.display = 'none';
    }
}

// ===== CALENDARIO =====
function renderCalendar() {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    
    document.getElementById('currentMonth').textContent = 
        `${monthNames[month]} ${year}`;
    
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const prevLastDay = new Date(year, month, 0);
    
    const firstDayWeek = firstDay.getDay();
    const lastDate = lastDay.getDate();
    const prevLastDate = prevLastDay.getDate();
    
    const calendar = document.getElementById('calendar');
    calendar.innerHTML = '';
    
    // Headers
    const dayHeaders = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
    dayHeaders.forEach(day => {
        const header = document.createElement('div');
        header.className = 'day-header';
        header.textContent = day;
        calendar.appendChild(header);
    });
    
    // Obtener predicción
    const prediction = calculatePrediction();
    
    // Previous month days
    for (let i = firstDayWeek - 1; i >= 0; i--) {
        const day = document.createElement('div');
        day.className = 'day other-month';
        day.textContent = prevLastDate - i;
        calendar.appendChild(day);
    }
    
    // Current month days
    for (let i = 1; i <= lastDate; i++) {
        const day = document.createElement('div');
        day.className = 'day';
        day.textContent = i;
        
        const date = new Date(year, month, i);
        const key = getDateKey(date);
        
        // Marcar días con datos
        if (data[key]) {
            if (data[key].menstruation && data[key].activity) {
                day.classList.add('both');
            } else if (data[key].menstruation) {
                day.classList.add('menstruation');
            } else if (data[key].activity) {
                day.classList.add('activity');
            }
            
            if (data[key].note) {
                day.classList.add('has-note');
            }
        }
        
        // Marcar predicción
        if (prediction && prediction.nextPeriod) {
            const predDate = prediction.nextPeriod;
            if (date.getTime() >= predDate.getTime() && 
                date.getTime() < predDate.getTime() + (5 * 24 * 60 * 60 * 1000)) {
                if (!data[key] || (!data[key].menstruation && !data[key].activity)) {
                    day.classList.add('predicted');
                }
            }
        }
        
        day.onclick = () => toggleDay(date, day);
        day.oncontextmenu = (e) => {
            e.preventDefault();
            openNoteModal(date);
        };
        
        calendar.appendChild(day);
    }
    
    // Next month days
    const remainingDays = 42 - (firstDayWeek + lastDate);
    for (let i = 1; i <= remainingDays; i++) {
        const day = document.createElement('div');
        day.className = 'day other-month';
        day.textContent = i;
        calendar.appendChild(day);
    }
}

function toggleDay(date, element) {
    const key = getDateKey(date);
    
    if (!data[key]) {
        data[key] = { menstruation: false, activity: false };
    }
    
    const options = ['ninguno', 'menstruacion', 'actividad', 'ambos'];
    let current = 0;
    
    if (data[key].menstruation && data[key].activity) current = 3;
    else if (data[key].menstruation) current = 1;
    else if (data[key].activity) current = 2;
    
    const next = (current + 1) % 4;
    
    switch(next) {
        case 0:
            if (!data[key].note) {
                delete data[key];
            } else {
                data[key].menstruation = false;
                data[key].activity = false;
            }
            break;
        case 1:
            data[key].menstruation = true;
            data[key].activity = false;
            break;
        case 2:
            data[key].menstruation = false;
            data[key].activity = true;
            break;
        case 3:
            data[key].menstruation = true;
            data[key].activity = true;
            break;
    }
    
    saveData();
    renderCalendar();
}

function prevMonth() {
    currentDate.setMonth(currentDate.getMonth() - 1);
    renderCalendar();
}

function nextMonth() {
    currentDate.setMonth(currentDate.getMonth() + 1);
    renderCalendar();
}

// ===== MODAL DE NOTAS =====
function openNoteModal(date) {
    currentEditingDate = date;
    const key = getDateKey(date);
    
    document.getElementById('modalDate').textContent = 
        `${date.getDate()}/${date.getMonth() + 1}/${date.getFullYear()}`;
    
    // Limpiar formulario
    document.querySelectorAll('.symptom-btn').forEach(btn => btn.classList.remove('active'));
    document.querySelectorAll('.mood-btn').forEach(btn => btn.classList.remove('active'));
    document.getElementById('noteText').value = '';
    
    // Cargar datos existentes
    if (data[key] && data[key].note) {
        const note = data[key].note;
        
        if (note.symptoms) {
            note.symptoms.forEach(symptom => {
                const btn = document.querySelector(`.symptom-btn[onclick*="${symptom}"]`);
                if (btn) btn.classList.add('active');
            });
        }
        
        if (note.mood) {
            const btn = document.querySelector(`.mood-btn[onclick*="${note.mood}"]`);
            if (btn) btn.classList.add('active');
        }
        
        if (note.text) {
            document.getElementById('noteText').value = note.text;
        }
    }
    
    document.getElementById('noteModal').classList.add('active');
}

function closeModal() {
    document.getElementById('noteModal').classList.remove('active');
    currentEditingDate = null;
}

function toggleSymptom(symptom) {
    event.target.classList.toggle('active');
}

function setMood(mood) {
    document.querySelectorAll('.mood-btn').forEach(btn => btn.classList.remove('active'));
    event.target.classList.add('active');
}

function saveNote() {
    if (!currentEditingDate) return;
    
    const key = getDateKey(currentEditingDate);
    
    if (!data[key]) {
        data[key] = { menstruation: false, activity: false };
    }
    
    const symptoms = [];
    document.querySelectorAll('.symptom-btn.active').forEach(btn => {
        const symptom = btn.getAttribute('onclick').match(/'([^']+)'/)[1];
        symptoms.push(symptom);
    });
    
    const moodBtn = document.querySelector('.mood-btn.active');
    const mood = moodBtn ? moodBtn.getAttribute('onclick').match(/'([^']+)'/)[1] : null;
    
    const text = document.getElementById('noteText').value.trim();
    
    if (symptoms.length > 0 || mood || text) {
        data[key].note = {
            symptoms: symptoms,
            mood: mood,
            text: text
        };
    } else {
        delete data[key].note;
        if (!data[key].menstruation && !data[key].activity) {
            delete data[key];
        }
    }
    
    saveData();
    closeModal();
    renderCalendar();
}

// Register service worker
if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('/service-worker.js')
        .then(reg => console.log('Service Worker registrado'))
        .catch(err => console.log('Error:', err));
}

renderCalendar();