# TechStore Secrets Lab — revisão DevSecOps

**Autor:** Artur Leone Rocha Marques de Melo

Laboratório educacional de gerenciamento de segredos, baseado no [repositório original](https://github.com/MatheusDarlyson/techstore-secrets-lab) (commit `8192ae3`). A versão corrigida mantém a API Express, o módulo de configuração de banco, a simulação de backup e o Docker Compose. As credenciais são fictícias e devem ser geradas localmente; não use credenciais de produção.

## Problemas encontrados, correções e justificativas

| Nº | Problema | Correção | Justificativa |
|---|---|---|---|
| 1 | .env versionado: .env | Remover .env do índice com git rm; distribuir somente .env.example sem valores sensíveis, e gerar credenciais exclusivas com npm run setup. | A configuração local fica fora do controle de versão; a rotação é independente do código. |
| 2 | Arquivo .gitignore incompleto: .gitignore | Adicionar regras para .env*, credentials.json, secrets, backups e logs; permitir apenas .env.example. | Evita inclusões acidentais. Não remove arquivos já rastreados nem substitui revisão de commits. |
| 3 | Credenciais em JSON: config/credentials.json | Excluir o JSON do Git e centralizar as configurações em variáveis de ambiente. | Separa código e segredos e reduz cópias desnecessárias. |
| 4 | Segredos fixos no código: src/config.js | Ler variáveis do ambiente e validar valores obrigatórios, sem fallbacks sensíveis. | Permite provisionar valores por ambiente, alterar credenciais sem mudar código e falhar com segurança. |
| 5 | Conexão com usuário root: src/database.js | Usar DB_USER, rejeitar root e techstore_root; no Compose criar uma conta de aplicação restrita ao banco techstore. | Aplica menor privilégio no escopo do laboratório. Em produção, restringir também os privilégios SQL às operações necessárias. |
| 6 | Vazamento potencial em logs: scripts/backup.js | Usar BACKUP_API_KEY separada; validar presença e registrar somente status da simulação, sem imprimir o valor. | Reduz a exposição em logs e permite rotacionar a credencial de backup separadamente. |
| 7 | Exposição de detalhes no health check: src/app.js | Retornar apenas status do processo HTTP. | Princípio de minimização da informação, sem confundir liveness com conectividade real do MySQL. |
| 8 | Exposição no config-check: src/app.js | Validar configuração na inicialização e retornar somente um status genérico, sem campos de banco ou segredos. | Mantém o endpoint para o laboratório sem expor valores ou estado de chaves específicas. |
| 9 | Credenciais no Compose: docker-compose.yml | Usar interpolação de variáveis obrigatórias, gerar senha administrativa separada, e injetá-la apenas no serviço MySQL. | Separa infraestrutura de credenciais. Variáveis de ambiente ainda são legíveis por administradores do Docker; em produção usar secrets montados ou um cofre. |
| 10 | Banco exposto no host: docker-compose.yml | Remover ports do MySQL, usar rede interna backend, publicar a API somente em 127.0.0.1. | A comunicação entre serviços ocorre na rede privada e a exposição externa fica limitada. |

Detalhamento dos riscos e evidências: [SECURITY.md](SECURITY.md).

## Execução local

Pré-requisitos: Node.js 22 ou superior e npm. No clone do fork, após remover os arquivos sensíveis rastreados, execute:

```sh
npm ci
npm run setup
npm start
```

O setup gera um arquivo .env exclusivo com valores aleatórios de laboratório e se recusa a sobrescrever um existente. O arquivo .env.example contém apenas nomes e configurações não sensíveis. O Node.js usa seu carregador nativo de variáveis; não é mais necessário dotenv. O arquivo local fica fora do Git e do contexto de build. Em sistemas Unix, sua criação usa permissão 0600; no Windows, proteger também pelas permissões do diretório.

| Endpoint | Resposta esperada |
|---|---|
| GET / | 200: mensagem da API |
| GET /health | 200: status healthy (processo HTTP, não uma consulta ao banco) |
| GET /config-check | 200: status configured (sem detalhes de credenciais) |

A API roda em http://localhost:3000. Em outro terminal, execute `npm run backup` e `npm test`. O procedimento de backup é uma simulação, não realiza transferência nem cópia real.

## Docker Compose

Pare a API local antes de iniciar os containers para evitar conflito na porta 3000. Com o .env gerado e Docker Compose instalado:

```sh
docker compose config --quiet
docker compose up -d --build
docker compose ps
docker compose logs
docker compose exec database mysql -u techstore_app -p techstore
docker compose down
```

No comando MySQL, informe a senha DB_PASSWORD local apenas no prompt; execute `SELECT CURRENT_USER(), DATABASE();` e `exit` para verificar a conta e o banco. Não copie a senha para o terminal ou para a documentação.

O MySQL não publica a porta 3306 no host e usa a rede interna backend. O usuário da aplicação é limitado ao banco designado; o root é reservado para administração. O container Node utiliza o usuário não root da imagem.

Senhas são injetadas na inicialização, sem valores literais no YAML. O Compose não altera automaticamente senhas de um volume MySQL já inicializado; em ambientes existentes, rotacione as contas no banco pelo procedimento administrativo adequado. Não apague volumes que contenham dados necessários.

## Segurança e decisões técnicas

- Falha imediata quando variáveis essenciais estão ausentes ou o usuário de banco é administrativo.
- Segredos distintos para pagamento, API interna, banco, root e backup.
- Endpoints e logs não retornam valores sensíveis. O backup permanece executável localmente.
- .gitignore e .dockerignore reduzem o risco de versionamento e inclusão de segredos no build.
- A aplicação original não implementava uma conexão real com o MySQL. A versão corrigida preserva esse caráter educacional; o Compose prepara o banco para testes manuais.
- A substituição de arquivos não apaga segredos de commits anteriores. Se forem reais, revogue e rotacione imediatamente, e coordene a limpeza do histórico quando necessária.
- Variáveis de ambiente são adequadas ao laboratório, mas podem ser inspecionadas por administradores do Docker. Para produção, preferir cofre de segredos, Docker secrets/Kubernetes Secrets com proteção adequada, identidade de serviço, permissões restritas e secret scanning no CI.

## Validação

| Teste | Resultado nesta revisão |
|---|---|
| Instalação npm e execução dos testes | 4 testes passaram |
| Rotas /, /health e /config-check | HTTP 200, conteúdo esperado sem segredos |
| Configuração com root ou sem senha | Rejeitada |
| Backup com credencial de teste | Sem exposição no stdout/stderr |
| Docker Compose e MySQL | Pendente de execução em ambiente com Docker |
| Revisão final dos arquivos no fork | Pendente no clone do aluno |

Antes de entregar, verifique `git status`, `git diff --cached --stat` e confirme que `git ls-files .env config/credentials.json` não retorna arquivos. Nunca publique um diff contendo valores sensíveis; revise-o localmente.

**Parecer:** aprovação de deploy condicionada aos testes do Compose, à revisão final do fork e à gestão das credenciais no ambiente de destino.
