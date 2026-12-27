# MRV · Plano de marca empregadora

Ferramenta do plano de ação de marca empregadora da MRV&CO (2027 a 2029), feita pela Compadre.

## O que tem

- **Estratégia**: destino 2029, os quatro pilares do EVP, as três fases com objetivo e resultados-chave (editáveis) e os quatro pilares de DHO.
- **Fases**: cada fase com seus resultados-chave, macroações e as ações dentro de cada uma.
- **Ação**: ficha completa em 5W2H, responsável, áreas envolvidas, impacto e esforço, conexão com DHO e EVP, referências de mercado. Dá para criar, editar, mandar para o backlog e excluir.
- **Matriz**: esforço × impacto, um ponto por ação. Arrastar muda a nota; clicar abre o resumo.
- **Priorizar**: liga e desliga cada ação entre “no plano” e “backlog”, com o motivo.
- **Ações**: banco completo em lista ou cards, com filtros. Por padrão mostra só o que está no plano.

## Como funciona

- Front-end: Vite + React + TypeScript, publicado no Netlify.
- Dados: Supabase, projeto **Compadre Clientes**, schema `mrv` (fechado). O site só lê e grava pelas funções `public.mrv_*`, que conferem se o e-mail logado está em `mrv.usuarios_autorizados`.
- Estrutura do banco em `supabase/migrations`. Os dados do plano não ficam neste repositório.

## Rodar localmente

```bash
npm install
npm run dev
```

As variáveis `VITE_SUPABASE_URL` e `VITE_SUPABASE_KEY` (chave publicável) são opcionais; sem elas o app usa o projeto Compadre Clientes.

## Acesso

Login por e-mail e senha. Para liberar alguém, inclua o e-mail em `mrv.usuarios_autorizados` e a pessoa cria a senha em “Primeiro acesso”.
