const path = require('node:path');
try {
  process.loadEnvFile(path.join(__dirname, '..', '.env'));
} catch (error) {
  if (error.code !== 'ENOENT') throw error;
}

function required(name) {
  const value = process.env[name];
  if (!value || !value.trim()) throw new Error('Variável obrigatória ausente: ' + name);
  return value;
}

function port(name, fallback) {
  const value = Number(process.env[name] || fallback);
  if (!Number.isInteger(value) || value < 1 || value > 65535) {
    throw new Error('Porta inválida: ' + name);
  }
  return value;
}

function getDatabaseConfig() {
  const username = required('DB_USER');
  if (username.toLowerCase() === 'root' || username.toLowerCase() === 'techstore_root') {
    throw new Error('A aplicação não deve utilizar um usuário administrativo.');
  }
  return {
    host: required('DB_HOST'),
    port: port('DB_PORT', 3306),
    database: required('DB_NAME'),
    username,
    password: required('DB_PASSWORD')
  };
}

function getAppConfig() {
  return {
    port: port('PORT', 3000),
    database: getDatabaseConfig(),
    paymentApiKey: required('PAYMENT_API_KEY'),
    internalApiToken: required('INTERNAL_API_TOKEN')
  };
}

module.exports = { getDatabaseConfig, getAppConfig, required };
