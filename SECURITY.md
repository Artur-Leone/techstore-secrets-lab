# SECURITY — Relatório de análise

**Autor:** Artur Leone Rocha Marques de Melo

**Escopo:** revisão do commit original 8192ae33363e03f93d6b052f8eeacef26316a09b, laboratório educacional TechStore Secrets Lab. Os valores originais não são reproduzidos.

A numeração agrupa dez achados observados na revisão, não representa gabarito oficial.

## Problema 1 — .env versionado

### Local

.env, linhas 8, 11 e 13

### Problema identificado

O arquivo rastreado pelo Git contém senha, chave de pagamento e token interno.

### Risco

Acesso indevido por quem obtiver o repositório ou seu histórico.

### Correção aplicada

Remover .env do índice com git rm; distribuir somente .env.example sem valores sensíveis, e gerar credenciais exclusivas com npm run setup.

### Justificativa

A configuração local fica fora do controle de versão; a rotação é independente do código.

## Problema 2 — Arquivo .gitignore incompleto

### Local

.gitignore, linhas 1–3

### Problema identificado

Não há regras para .env, arquivos de credenciais ou backups.

### Risco

Novos segredos podem entrar em commits por engano.

### Correção aplicada

Adicionar regras para .env*, credentials.json, secrets, backups e logs; permitir apenas .env.example.

### Justificativa

Evita inclusões acidentais. Não remove arquivos já rastreados nem substitui revisão de commits.

## Problema 3 — Credenciais em JSON

### Local

config/credentials.json, linhas 2–11

### Problema identificado

Credenciais de banco, pagamento e API interna estão em texto puro no repositório.

### Risco

Exposição e duplicação de segredos, dificultando sua gestão.

### Correção aplicada

Excluir o JSON do Git e centralizar as configurações em variáveis de ambiente.

### Justificativa

Separa código e segredos e reduz cópias desnecessárias.

## Problema 4 — Segredos fixos no código

### Local

src/config.js, linhas 3–7

### Problema identificado

A função retorna usuário privilegiado e senha literal, ignorando a configuração externa.

### Risco

Qualquer leitor do código conhece a credencial; a rotação exige alteração de código.

### Correção aplicada

Ler variáveis do ambiente e validar valores obrigatórios, sem fallbacks sensíveis.

### Justificativa

Permite provisionar valores por ambiente, alterar credenciais sem mudar código e falhar com segurança.

## Problema 5 — Conexão com usuário root

### Local

src/database.js, linhas 1–7

### Problema identificado

A configuração fixa username como root.

### Risco

Comprometimento da aplicação pode ampliar o impacto para outras bases e operações administrativas.

### Correção aplicada

Usar DB_USER, rejeitar root e techstore_root; no Compose criar uma conta de aplicação restrita ao banco techstore.

### Justificativa

Aplica menor privilégio no escopo do laboratório. Em produção, restringir também os privilégios SQL às operações necessárias.

## Problema 6 — Vazamento potencial em logs

### Local

scripts/backup.js, linhas 3–7

### Problema identificado

A rotina tenta imprimir uma chave de API e contém uma referência a uma variável inexistente.

### Risco

Se a referência fosse válida, o segredo poderia vazar em logs acessíveis a terceiros.

### Correção aplicada

Usar BACKUP_API_KEY separada; validar presença e registrar somente status da simulação, sem imprimir o valor.

### Justificativa

Reduz a exposição em logs e permite rotacionar a credencial de backup separadamente.

## Problema 7 — Exposição de detalhes no health check

### Local

src/app.js, linhas 1–6

### Problema identificado

O endpoint /health tenta retornar o host do banco.

### Risco

Divulga topologia interna para um cliente que não precisa conhecê-la.

### Correção aplicada

Retornar apenas status do processo HTTP.

### Justificativa

Princípio de minimização da informação, sem confundir liveness com conectividade real do MySQL.

## Problema 8 — Exposição no config-check

### Local

src/app.js, linhas 9–15

### Problema identificado

A rota retorna o nome do banco e tenta indicar presença de credenciais individuais por meio de expressões com variáveis não declaradas.

### Risco

Reconhecimento do ambiente e descoberta de detalhes internos.

### Correção aplicada

Validar configuração na inicialização e retornar somente um status genérico, sem campos de banco ou segredos.

### Justificativa

Mantém o endpoint para o laboratório sem expor valores ou estado de chaves específicas.

## Problema 9 — Credenciais no Compose

### Local

docker-compose.yml, linhas 5–21

### Problema identificado

Há senhas literais e duplicação de MYSQL_ROOT_PASSWORD, além de reutilização de senha em declarações originais.

### Risco

Exposição no Git, privilégio excessivo e configuração inconsistente.

### Correção aplicada

Usar interpolação de variáveis obrigatórias, gerar senha administrativa separada, e injetá-la apenas no serviço MySQL.

### Justificativa

Separa infraestrutura de credenciais. Variáveis de ambiente ainda são legíveis por administradores do Docker; em produção usar secrets montados ou um cofre.

## Problema 10 — Banco exposto no host

### Local

docker-compose.yml, linhas 22–23

### Problema identificado

Publica a porta 3306 no host sem necessidade para comunicação entre containers.

### Risco

Aumenta a superfície de acesso ao serviço MySQL.

### Correção aplicada

Remover ports do MySQL, usar rede interna backend, publicar a API somente em 127.0.0.1.

### Justificativa

A comunicação entre serviços ocorre na rede privada e a exposição externa fica limitada.

## Problemas de funcionamento e melhorias complementares

- Inicialização do Express e importações ausentes, variáveis não declaradas e interpolação inválida no JavaScript foram corrigidas.
- O Compose original não possuía uma estrutura de serviços válida; foi reorganizado, com Dockerfile, rede interna e usuário não root no container Node.js.
- Um .dockerignore evita incluir .env e credenciais no contexto de build. O lockfile permite instalação reproduzível com npm ci.
- A aplicação permanece um laboratório: a configuração do banco é simulada e não há operações reais de backup ou pagamento.

## Ciclo de vida dos segredos

A remoção de arquivos do commit atual não elimina cópias no histórico, forks ou logs. Se credenciais forem reais, revogar/rotacionar imediatamente no provedor e coordenar limpeza de histórico (git-filter-repo) com responsáveis pelos repositórios. Não reescrever o histórico deste fork educacional sem orientação; os valores originais são fictícios.

Para produção, adotar um gerenciador como AWS Secrets Manager ou Vault, identidades de serviço com acesso mínimo, auditoria, rotação programada e secret scanning preventivo. No laboratório, o .env local é suficiente para demonstração, mas não deve ser compartilhado nem incluído em imagens. Evitar imprimir docker compose config sem --quiet ou docker inspect em relatórios, pois variáveis injetadas podem aparecer.

## Validação e parecer

- Testes automatizados: quatro passaram (rotas públicas, rejeição de root, ausência de senha, não exposição da chave no backup).
- Docker Compose: execução pendente por indisponibilidade do Docker no ambiente de revisão.
- Parecer: correções implementadas na versão proposta; liberação de deploy condicionada ao teste integrado e à revisão do Git no fork final.
