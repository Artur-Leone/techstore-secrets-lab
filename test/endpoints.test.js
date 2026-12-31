const { test } = require('node:test');
const assert = require('node:assert/strict');
const { randomBytes } = require('node:crypto');

test('rotas públicas funcionam e não expõem credenciais nem detalhes do banco', async () => {
  const marker = randomBytes(24).toString('hex');
  Object.assign(process.env, {
    DB_HOST: 'internal-test-host', DB_PORT: '3306', DB_NAME: 'internal-test-db',
    DB_USER: 'techstore_app', DB_PASSWORD: marker, PAYMENT_API_KEY: marker,
    INTERNAL_API_TOKEN: marker
  });
  const app = require('../src/app').createApp();
  const server = app.listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  try {
    const base = 'http://127.0.0.1:' + server.address().port;
    for (const [route, expected] of [
      ['/', { message: 'TechStore API' }],
      ['/health', { status: 'healthy' }],
      ['/config-check', { status: 'configured' }]
    ]) {
      const response = await fetch(base + route);
      assert.equal(response.status, 200);
      assert.equal(response.headers.get('x-powered-by'), null);
      const body = await response.text();
      assert.ok(!body.includes(marker));
      assert.ok(!body.includes('internal-test'));
      assert.deepEqual(JSON.parse(body), expected);
    }
  } finally {
    await new Promise(resolve => server.close(resolve));
  }
});
