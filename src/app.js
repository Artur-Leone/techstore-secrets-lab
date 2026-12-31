const express = require('express');
const { getAppConfig } = require('./config');
const { connect } = require('./database');

function createApp() {
  getAppConfig(); // Falha antes de atender requisições se houver configuração ausente.
  const app = express();
  app.disable('x-powered-by');
  app.get('/', (req, res) => res.json({ message: 'TechStore API' }));
  app.get('/health', (req, res) => res.json({ status: 'healthy' }));
  app.get('/config-check', (req, res) => res.json({ status: 'configured' }));
  return app;
}

if (require.main === module) {
  try {
    const app = createApp();
    connect();
    const { port } = getAppConfig();
    app.listen(port, () => console.log('API TechStore iniciada na porta ' + port));
  } catch {
    console.error('Falha na configuração ou inicialização da API.');
    process.exitCode = 1;
  }
}

module.exports = { createApp };
