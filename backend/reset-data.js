/**
 * reset-data.js
 * Supprime toutes les données existantes et recharge le seed.json
 * Usage : node reset-data.js
 */
const fs   = require('fs-extra');
const path = require('path');

const DATA_DIR  = process.env.DATA_DIR || '/data';
const SEED_FILE = path.join(__dirname, 'data', 'seed.json');

async function reset() {
  console.log('🗑️  Suppression des données existantes...');
  const entities = ['risks','actions','constats','missions','tests','programmes','tffas','processes'];
  for (const e of entities) {
    const f = path.join(DATA_DIR, `${e}.json`);
    if (await fs.pathExists(f)) { await fs.remove(f); console.log(`  ✓ ${e}.json supprimé`); }
  }

  console.log('\n📥 Chargement du nouveau seed...');
  const seed = await fs.readJson(SEED_FILE);
  for (const [key, val] of Object.entries(seed)) {
    await fs.writeJson(path.join(DATA_DIR, `${key}.json`), val, { spaces: 2 });
    console.log(`  ✓ ${key}.json → ${val.length} entrées`);
  }
  console.log('\n✅ Réinitialisation terminée !');
}

reset().catch(console.error);
