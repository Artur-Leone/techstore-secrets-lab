const fs = require('node:fs');
const path = require('node:path');
const { randomBytes } = require('node:crypto');

const root = path.join(__dirname, '..');
const secretKeys = ['DB_PASSWORD', 'MYSQL_ROOT_PASSWORD', 'PAYMENT_API_KEY',
  'INTERNAL_API_TOKEN', 'BACKUP_API_KEY'];
let content = fs.readFileSync(path.join(root, '.env.example'), 'utf8');
for (const key of secretKeys) {
  content = content.replace(new RegExp('^' + key + '=$', 'm'),
    key + '=' + randomBytes(32).toString('hex'));
}
try {
  fs.writeFileSync(path.join(root, '.env'), content, { flag: 'wx', mode: 0o600 });
  console.log('Configuração local criada. Não versione o arquivo .env.');
} catch (error) {
  console.error(error.code === 'EEXIST' ? 'O arquivo .env já existe; não foi alterado.' :
    'Não foi possível criar a configuração local.');
  process.exitCode = 1;
}
