const { required } = require('../src/config');

try {
  required('BACKUP_API_KEY');
  console.log('Inicializando rotina de backup...');
  // Simulação educacional: não transfere dados a serviços externos.
  console.log('Simulação de backup concluída.');
} catch {
  console.error('Backup não executado: configuração obrigatória ausente.');
  process.exitCode = 1;
}
