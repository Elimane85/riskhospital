require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const compression = require('compression');
const rateLimit = require('express-rate-limit');
const path = require('path');
const fs = require('fs-extra');

const app = express();
const PORT = process.env.PORT || 3001;
const DATA_DIR = process.env.DATA_DIR || '/data';

// Ensure data directory exists
fs.ensureDirSync(DATA_DIR);

// ── MIDDLEWARE ──
app.use(helmet({ contentSecurityPolicy: false }));
app.use(compression());
app.use(morgan('combined'));
app.use(express.json({ limit: '10mb' }));
app.use(cors({
  origin: process.env.FRONTEND_URL || '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 500,
  message: { error: 'Trop de requêtes, réessayez plus tard.' }
});
app.use('/api/', limiter);

// ── DATA HELPERS ──
const dataFile = (name) => path.join(DATA_DIR, `${name}.json`);

async function readData(name, defaultVal = []) {
  try {
    const exists = await fs.pathExists(dataFile(name));
    if (!exists) {
      await fs.writeJson(dataFile(name), defaultVal, { spaces: 2 });
      return defaultVal;
    }
    return await fs.readJson(dataFile(name));
  } catch {
    return defaultVal;
  }
}

async function writeData(name, data) {
  await fs.writeJson(dataFile(name), data, { spaces: 2 });
}

// ── SEED DEFAULT DATA ──
async function seedIfEmpty() {
  const risks = await readData('risks');
  if (risks.length === 0) {
    let defaultData; try { defaultData = require('./data/seed.json'); } catch(e) { console.log('Pas de seed'); return; }
    for (const [key, val] of Object.entries(defaultData)) {
      const existing = await readData(key, []);
      if (!existing.length) await writeData(key, val);
    }
    console.log('✅ Données initiales chargées');
  }
}

// ── GENERIC CRUD FACTORY ──
function crudRouter(entity, defaultVal = []) {
  const router = express.Router();

  router.get('/', async (req, res) => {
    try {
      const data = await readData(entity, defaultVal);
      res.json({ success: true, data, count: data.length });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  router.get('/:id', async (req, res) => {
    try {
      const data = await readData(entity, defaultVal);
      const item = data.find(i => i.id === req.params.id);
      if (!item) return res.status(404).json({ success: false, error: 'Non trouvé' });
      res.json({ success: true, data: item });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  router.post('/', async (req, res) => {
    try {
      const data = await readData(entity, defaultVal);
      const { v4: uuidv4 } = require('uuid');
      const item = {
        id: req.body.id || uuidv4(),
        ...req.body,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      data.push(item);
      await writeData(entity, data);
      res.status(201).json({ success: true, data: item });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  router.put('/:id', async (req, res) => {
    try {
      const data = await readData(entity, defaultVal);
      const idx = data.findIndex(i => i.id === req.params.id);
      if (idx === -1) return res.status(404).json({ success: false, error: 'Non trouvé' });
      data[idx] = { ...data[idx], ...req.body, id: req.params.id, updatedAt: new Date().toISOString() };
      await writeData(entity, data);
      res.json({ success: true, data: data[idx] });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  router.patch('/:id', async (req, res) => {
    try {
      const data = await readData(entity, defaultVal);
      const idx = data.findIndex(i => i.id === req.params.id);
      if (idx === -1) return res.status(404).json({ success: false, error: 'Non trouvé' });
      data[idx] = { ...data[idx], ...req.body, updatedAt: new Date().toISOString() };
      await writeData(entity, data);
      res.json({ success: true, data: data[idx] });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  router.delete('/:id', async (req, res) => {
    try {
      let data = await readData(entity, defaultVal);
      const idx = data.findIndex(i => i.id === req.params.id);
      if (idx === -1) return res.status(404).json({ success: false, error: 'Non trouvé' });
      data.splice(idx, 1);
      await writeData(entity, data);
      res.json({ success: true, message: 'Supprimé' });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  return router;
}

// ── ROUTES ──
app.use('/api/risks',      crudRouter('risks'));
app.use('/api/actions',    crudRouter('actions'));
app.use('/api/constats',   crudRouter('constats'));
app.use('/api/missions',   crudRouter('missions'));
app.use('/api/tests',      crudRouter('tests'));
app.use('/api/programmes', crudRouter('programmes'));
app.use('/api/tffas',      crudRouter('tffas'));
app.use('/api/processes',  crudRouter('processes'));

// ── BULK SAVE (whole state from frontend) ──
app.post('/api/sync', async (req, res) => {
  try {
    const allowed = ['risks','actions','constats','missions','tests','programmes','tffas','processes',
      'activites','objectifs','incidents','auditeurs','qci','docs','users','projets'];
    for (const key of allowed) {
      if (req.body[key] !== undefined) {
        await writeData(key, req.body[key]);
      }
    }
    res.json({ success: true, message: 'Données synchronisées', savedAt: new Date().toISOString() });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ── BULK LOAD (whole state for frontend) ──
app.get('/api/sync', async (req, res) => {
  try {
    const entities = ['risks','actions','constats','missions','tests','programmes','tffas','processes',
      'activites','objectifs','incidents','auditeurs','qci','docs','users','projets'];
    const result = {};
    for (const e of entities) {
      result[e] = await readData(e, []);
    }
    res.json({ success: true, data: result, loadedAt: new Date().toISOString() });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ── STATS / DASHBOARD ──
app.get('/api/stats', async (req, res) => {
  try {
    const risks      = await readData('risks', []);
    const actions    = await readData('actions', []);
    const constats   = await readData('constats', []);
    const missions   = await readData('missions', []);

    res.json({
      success: true,
      data: {
        risks: {
          total: risks.length,
          critical: risks.filter(r => r.niv === 'Critique').length,
          elevated: risks.filter(r => r.niv === 'Élevé').length,
          moderate: risks.filter(r => r.niv === 'Modéré').length,
          low: risks.filter(r => r.niv === 'Faible').length,
        },
        actions: {
          total: actions.length,
          done: actions.filter(a => a.statut === 'Réalisée').length,
          inProgress: actions.filter(a => a.statut === 'En cours').length,
          overdue: actions.filter(a => new Date(a.date) < new Date() && a.statut !== 'Réalisée').length,
        },
        constats: { total: constats.length },
        missions: {
          total: missions.length,
          planned: missions.filter(m => m.statut === 'Planifiée').length,
          ongoing: missions.filter(m => m.statut === 'En cours').length,
          closed: missions.filter(m => m.statut === 'Clôturée').length,
        }
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ── EXPORT JSON ──
app.get('/api/export', async (req, res) => {
  try {
    const entities = ['risks','actions','constats','missions','tests','programmes','tffas','processes',
      'activites','objectifs','incidents','auditeurs','qci','docs','users','projets'];
    const result = {};
    for (const e of entities) result[e] = await readData(e, []);
    const filename = `riskhospital-export-${new Date().toISOString().split('T')[0]}.json`;
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('Content-Type', 'application/json');
    res.json({ exportedAt: new Date().toISOString(), hospital: 'Hôpital de Fann', ...result });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ── IMPORT JSON ──
app.post('/api/import', async (req, res) => {
  try {
    const allowed = ['risks','actions','constats','missions','tests','programmes','tffas','processes',
      'activites','objectifs','incidents','auditeurs','qci','docs','users','projets'];
    let count = 0;
    for (const key of allowed) {
      if (Array.isArray(req.body[key])) {
        await writeData(key, req.body[key]);
        count++;
      }
    }
    res.json({ success: true, message: `${count} collections importées`, importedAt: new Date().toISOString() });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ── HEALTH CHECK ──
app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'RiskHospital API', timestamp: new Date().toISOString() });
});

// ── ERROR HANDLER ──
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ success: false, error: 'Erreur interne du serveur' });
});

// ── START ──
seedIfEmpty().then(() => {
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`🏥 RiskHospital API démarré sur le port ${PORT}`);
    console.log(`📁 Données stockées dans: ${DATA_DIR}`);
  });
});

