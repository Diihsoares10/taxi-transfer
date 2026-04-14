# Avaliações do Google (sem scraping e sem API paga)

Este projeto renderiza avaliações a partir de um arquivo local `reviews.json`.

Para manter as avaliações atualizadas **sem scraping** e **sem usar APIs pagas**, use a Google Business Profile API (OAuth), que retorna as avaliações do seu próprio estabelecimento (conta verificada/gerenciada).

## Pré-requisitos

- Você precisa ser **proprietário/gerente** do Perfil da Empresa no Google.
- A unidade (location) precisa estar **verificada** para listar avaliações.

## Configuração (Google Cloud)

1. Acesse o Google Cloud Console e selecione/crie um projeto.
2. Ative a API usada para avaliações:
   - Serviço: `mybusiness.googleapis.com` (Google Business Profile APIs / My Business API v4).
3. Crie credenciais OAuth:
   - Tipo: OAuth Client ID
   - Aplicativo: Desktop (recomendado para uso local)
4. Copie o **Client ID** e **Client Secret**.

## Gerar/atualizar `reviews.json`

No PowerShell (Windows), na raiz do projeto:

```powershell
$env:GBP_OAUTH_CLIENT_ID="SEU_CLIENT_ID"
$env:GBP_OAUTH_CLIENT_SECRET="SEU_CLIENT_SECRET"
node .\tools\fetch_gbp_reviews.mjs
```

O script vai imprimir uma URL. Abra no navegador, faça login e autorize. Ao concluir, ele escreve:

- Token local em `tools/gbp_token.local.json` (não commitar).
- Avaliações em `reviews.json`.

## Selecionar conta e unidade corretas

Se você tiver mais de uma conta/unidade no Perfil da Empresa, use:

- `GBP_ACCOUNT_NAME` (ex.: `accounts/1234567890`)
- `GBP_LOCATION_NAME` (ex.: `accounts/1234567890/locations/9876543210`)

Ou busque por nome:

- `GBP_LOCATION_MATCH` (substring do nome da unidade, ex.: `táxi do léo`)

Exemplo:

```powershell
$env:GBP_LOCATION_MATCH="táxi do léo"
node .\tools\fetch_gbp_reviews.mjs
```

## Atualização periódica (Windows)

Crie uma tarefa no Agendador de Tarefas para rodar o comando diariamente, mantendo o site sincronizado sem duplicar avaliações (merge por `reviewId`).

## Referências (endpoints oficiais)

- Listar contas: `GET https://mybusiness.googleapis.com/v4/accounts`
- Listar unidades: `GET https://mybusiness.googleapis.com/v4/{parent=accounts/*}/locations`
- Listar avaliações: `GET https://mybusiness.googleapis.com/v4/{parent=accounts/*/locations/*}/reviews`
