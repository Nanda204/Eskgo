# Eskgo — plano e checklist de validação

## Escopo atual
React 19, TypeScript, Vite e Tailwind v4. Interface local, sem requests de
autenticação, Supabase, OpenAI ou upload. `.env` é um arquivo na raiz,
não uma pasta. `.gitignore` protege arquivos de ambiente e `.vercel`.
Somente `.env.example`, sem valores, pode ser versionado futuramente.

## Plano de entrega
1. Proteger ambiente e documentar fronteira client/servidor.
2. Login e cadastro livres: botões entram sem validar credenciais.
3. Home, carteira, metas e folhas manuais com estado compartilhado.
4. Fatura: seleção, erro, leitura simulada, revisão e confirmação local.
5. Assistente: sugestões, espera e respostas determinísticas dos dados locais.
6. Conferir cobertura e TypeScript; validar visualmente no preview.

## Checklist de implementação (revisão de código)
- [x] Login e cadastro, sem Google e sem campos obrigatórios.
- [x] Conta e confirmação de saída; voltar ao login.
- [x] Home, saldo ocultável, resumo, lista e estado vazio.
- [x] Adicionar, editar e apagar compra em folha.
- [x] Carteira com seleção/pilha, fatura, limite e próximos vencimentos.
- [x] Novo/editar cartão.
- [x] Metas: teto mensal e tetos por categoria ajustáveis.
- [x] Objetivos na mesma tela Metas; criar e guardar valor.
- [x] Fatura PDF/foto, erro de arquivo, progresso, revisão selecionável.
- [x] Confirmar compras demonstrativas na mesma lista manual.
- [x] Insight em Metas e Assistente sem quinta aba.
- [x] Chat local com espera e respostas com números dos registros.
- [x] Toasts e identificação explícita de demonstração.
- [x] Folhas com Escape, foco inicial, contenção e restauração de foco.
- [x] Ambiente de exemplo sem credenciais; nenhum SDK ou chamada remota.

## Validação manual pendente no preview
- [ ] Percorrer login → home → compra → editar/apagar → sair.
- [ ] Percorrer carteira → trocar cartão → criar/editar.
- [ ] Percorrer metas → teto/categoria → objetivo → aporte.
- [ ] Percorrer fatura → arquivo inválido → demonstração → desmarcar → confirmar.
- [ ] Percorrer metas → insight → chat → sugestões → voltar.
- [ ] Conferir teclado, contraste, leitor de tela e zoom 200%.
- [ ] Conferir 375, 800, 1024, 1100, 1280, 1920 e 3840 px.

Não se declara teste de navegador automatizado nem integração real.
O checklist de implementação não substitui homologação visual.

## Integração futura
- Preservar modelos e fluxos locais; substituir persistência por uma camada
  de repositório Supabase quando a integração for autorizada.
- Implementar auth real, sessão, recuperação de senha e RLS antes de produção.
- Backend deverá receber arquivo, validar tipo/tamanho, chamar OpenAI,
  devolver compras para revisão e somente então persistir.
- Chat deverá enviar contexto autorizado e receber respostas do servidor.
- APP_OPENAI_API_KEY e SUPABASE_SERVICE_ROLE_KEY ficam somente no servidor.
  Não há fallback para credenciais de ambiente externas.
- Vercel: futuro build `pnpm build`, saída `dist`, preset Vite.
  Configurar variáveis por ambiente no painel; nunca enviar `.env`.
- Login livre e mocks devem ser removidos antes de uso com dados reais.
- Nesta etapa não foram feitos commit nem push.
