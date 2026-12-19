const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_FILE = path.join(__dirname, 'data.json');

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Lire les données depuis data.json
function readData() {
  if (!fs.existsSync(DATA_FILE)) {
    const initialData = { subjects: [], busySlots: {}, studyPlan: {} };
    fs.writeFileSync(DATA_FILE, JSON.stringify(initialData, null, 2));
    return initialData;
  }
  return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
}

// Sauvegarder les données dans data.json
function writeData(data) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
}

// API : Récupérer toutes les données
app.get('/api/data', (req, res) => {
  res.json(readData());
});

// API : Sauvegarder toutes les données (CRUD complet)
app.post('/api/data', (req, res) => {
  const { subjects, busySlots, studyPlan } = req.body;
  writeData({ subjects, busySlots, studyPlan });
  res.json({ success: true });
});

app.listen(PORT, () => {
  console.log(`Serveur démarré sur http://localhost:${PORT}`);
});