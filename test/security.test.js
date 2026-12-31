const { test } = require('node:test');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const { randomBytes } = require('node:crypto');

const marker = randomBytes(24).toString('hex');
const environment = {
  ...process.env, DB_HOST: 'localhost', DB_PORT: '3306', DB_NAME: 'techstore',
  DB_USER: 'techstore_app', DB_PASSWORD: marker, PAYMENT_API_KEY: marker,
  INTERNAL_API_TOKEN: marker, BACKUP_API_KEY: marker
};

test('configuração não permite usuário root', () => {
  const run = spawnSync(process.execPath, ['-e', "require('./src/config').getDatabaseConfig()"], {
    env: { ...environment, DB_USER: 'root' }, encoding: 'utf8'
  });
  assert.notEqual(run.status, 0);
  assert.ok(!run.stderr.includes(marker));
});

test('configuração exige senha sem imprimir segredos', () => {
  const run = spawnSync(process.execPath, ['-e', "require('./src/config').getDatabaseConfig()"], {
    env: { ...environment, DB_PASSWORD: '' }, encoding: 'utf8'
  });
  assert.notEqual(run.status, 0);
  assert.ok(!run.stderr.includes(marker));
});

test('backup não imprime a chave de API', () => {
  const run = spawnSync(process.execPath, ['scripts/backup.js'], {
    env: environment, encoding: 'utf8'
  });
  assert.equal(run.status, 0);
  assert.ok(!run.stdout.includes(marker));
  assert.ok(!run.stderr.includes(marker));
});
