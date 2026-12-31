const { getDatabaseConfig } = require('./config');

// O laboratório representa uma configuração de conexão; não executa consultas MySQL.
function connect() {
  const connection = getDatabaseConfig();
  console.log('Configuração de banco de dados carregada.');
  return connection;
}

module.exports = { connect };
