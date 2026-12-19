const days = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];
const hours = ['08:00', '10:00', '12:00', '14:00', '16:00', '18:00', '20:00'];
const palette = ['#cfe2ff', '#fff3cd', '#f8d7da', '#e2d9f3', '#d1e7dd', '#cff4fc'];

let subjects = [];
let busySlots = {};
let studyPlan = {};

async function loadData() {
  const res = await fetch('/api/data');
  const data = await res.json();
  subjects = data.subjects || [];
  busySlots = data.busySlots || {};
  studyPlan = data.studyPlan || {};
  renderSubjects();
  renderTable();
  updateStats();
}

async function saveData() {
  await fetch('/api/data', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ subjects, busySlots, studyPlan })
  });
}

function addSubject() {
  const nameInput = document.getElementById('subjectName');
  if (!nameInput) return;
  const name = nameInput.value.trim();
  const daysLeft = Math.max(1, parseInt(document.getElementById('daysLeft').value) || 1);
  const difficulty = parseInt(document.getElementById('difficulty').value);

  if (!name) return alert('Veuillez saisir le nom de la matière !');

  const color = palette[subjects.length % palette.length];
  const priority = (difficulty * 10) / daysLeft;

  subjects.push({ id: Date.now(), name, daysLeft, difficulty, priority, color });
  nameInput.value = '';
  saveData();
  renderSubjects();
  updateStats();
}

function removeSubject(id) {
  subjects = subjects.filter(s => s.id !== id);
  saveData();
  renderSubjects();
  updateStats();
}

function renderSubjects() {
  const list = document.getElementById('subjectList');
  if (!list) return;
  if (subjects.length === 0) {
    list.innerHTML = '<p class="text-muted small mb-0">Aucune matière ajoutée pour le moment.</p>';
    return;
  }
  const diffLabels = { 1: 'Facile', 2: 'Moyenne', 3: 'Difficile' };
  list.innerHTML = subjects.map(s => `
    <div class="d-flex justify-content-between align-items-center p-3 rounded border-start border-4 bg-light" style="border-color: ${s.color} !important;">
      <div>
        <div class="fw-bold">${s.name}</div>
        <div class="text-muted small">Examen dans J-${s.daysLeft} | Difficulté : ${diffLabels[s.difficulty]}</div>
      </div>
      <button class="btn btn-sm btn-outline-danger" onclick="removeSubject(${s.id})">Supprimer</button>
    </div>
  `).join('');
}

function renderTable() {
  const table = document.getElementById('timetable');
  if (!table) return;
  let html = '<thead class="table-light"><tr><th>Heure</th>';
  days.forEach(d => html += `<th>${d}</th>`);
  html += '</tr></thead><tbody>';

  hours.forEach(h => {
    html += `<tr><th class="table-light">${h}</th>`;
    days.forEach((_, dIndex) => {
      const key = `${dIndex}-${h}`;
      let cls = 'slot';
      let style = '';
      let content = '';

      if (busySlots[key]) {
        cls += ' slot-busy';
        content = 'Cours 🏫';
      } else if (studyPlan[key]) {
        const s = studyPlan[key];
        cls += s.done ? ' slot-done' : ' fw-semibold';
        style = `background-color: ${s.color};`;
        content = s.done ? `✔ ${s.name}` : `📖 ${s.name}`;
      }
      html += `<td class="${cls}" style="${style}" onclick="handleSlotClick('${key}')">${content}</td>`;
    });
    html += '</tr>';
  });
  html += '</tbody>';
  table.innerHTML = html;
}

function handleSlotClick(key) {
  if (studyPlan[key]) {
    studyPlan[key].done = !studyPlan[key].done;
  } else if (busySlots[key]) {
    delete busySlots[key];
  } else {
    busySlots[key] = true;
  }
  saveData();
  renderTable();
  updateStats();
}

function generateSchedule() {
  if (subjects.length === 0) return alert('Ajoutez d\'abord vos matières dans la page « Matières » !');

  studyPlan = {};
  const sorted = [...subjects].sort((a, b) => b.priority - a.priority);
  const freeSlots = [];
  days.forEach((_, dIndex) => {
    hours.forEach(h => {
      const key = `${dIndex}-${h}`;
      if (!busySlots[key]) freeSlots.push(key);
    });
  });

  if (freeSlots.length === 0) return alert('Aucun créneau libre disponible !');

  const pool = [];
  sorted.forEach(s => {
    const weight = Math.max(1, Math.round(s.difficulty + (8 / s.daysLeft)));
    for (let i = 0; i < weight; i++) {
      pool.push({ name: s.name, color: s.color, done: false });
    }
  });

  freeSlots.forEach((key, idx) => {
    studyPlan[key] = { ...pool[idx % pool.length] };
  });

  saveData();
  renderTable();
  updateStats();
}

function updateStats() {
  const elSubjects = document.getElementById('statSubjects');
  if (!elSubjects) return;
  const total = Object.keys(studyPlan).length;
  const done = Object.values(studyPlan).filter(s => s.done).length;
  const pct = total === 0 ? 0 : Math.round((done / total) * 100);

  elSubjects.textContent = subjects.length;
  document.getElementById('statTotalSessions').textContent = total;
  document.getElementById('statDoneSessions').textContent = done;
  document.getElementById('statProgress').textContent = `${pct}%`;
  document.getElementById('progressBar').style.width = `${pct}%`;
}

function clearAll() {
  if (confirm('Voulez-vous vraiment tout effacer ?')) {
    subjects = [];
    busySlots = {};
    studyPlan = {};
    saveData();
    renderSubjects();
    renderTable();
    updateStats();
  }
}

// --- Pomodoro ---
let timerDuration = 25 * 60;
let timeLeft = timerDuration;
let timerInterval = null;

function updateTimerDisplay() {
  const el = document.getElementById('timerDisplay');
  if (!el) return;
  const m = String(Math.floor(timeLeft / 60)).padStart(2, '0');
  const s = String(timeLeft % 60).padStart(2, '0');
  el.textContent = `${m}:${s}`;
}

function setTimerMode(minutes, btn) {
  clearInterval(timerInterval);
  timerInterval = null;
  document.getElementById('startTimerBtn').textContent = 'Démarrer';
  btn.parentElement.querySelectorAll('button').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  timerDuration = minutes * 60;
  timeLeft = timerDuration;
  updateTimerDisplay();
}

function toggleTimer() {
  const btn = document.getElementById('startTimerBtn');
  if (timerInterval) {
    clearInterval(timerInterval);
    timerInterval = null;
    btn.textContent = 'Reprendre';
  } else {
    btn.textContent = 'Pause';
    timerInterval = setInterval(() => {
      if (timeLeft > 0) {
        timeLeft--;
        updateTimerDisplay();
      } else {
        clearInterval(timerInterval);
        timerInterval = null;
        btn.textContent = 'Démarrer';
        alert('Temps écoulé !');
      }
    }, 1000);
  }
}

function resetTimer() {
  clearInterval(timerInterval);
  timerInterval = null;
  timeLeft = timerDuration;
  document.getElementById('startTimerBtn').textContent = 'Démarrer';
  updateTimerDisplay();
}

loadData();
updateTimerDisplay();