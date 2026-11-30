# AiAN Studio — Workspace Tauri (Experimental)

Esta pasta contém uma shell desktop alternativa baseada em Tauri. Ela é um ambiente de engenharia, não o canal oficial de instaladores do Windows. O aplicativo desktop atualmente publicado é compilado a partir de `apps/electron`.

## Requisitos

- Bun 1.4 ou mais recente.
- Node.js 22.18 ou mais recente.
- Rust e os pré-requisitos do Tauri 2 para seu sistema operacional.
- Python 3.11 ou mais recente para processamento local.

## Executar em desenvolvimento

Na raiz do repositório:

```bash
bun install
cd apps/tauri
bun run tauri:dev
```

O gate de desenvolvimento verifica e prepara o backend Python local quando necessário. Para trabalhar apenas na interface, use `bun run dev`.

## Verificação e build

```bash
bun run typecheck
bun run test
bun run build
bun run release:win
```

Os pacotes Tauri não devem ser distribuídos como a versão oficial do AiAN para Windows até que instalador, atualização, assinatura e migração de dados sejam verificados.

## Links do projeto

- [Repositório AiAN Studio](https://github.com/meishaven/manhwa-studio)
- [Versões para Windows](https://github.com/meishaven/manhwa-studio/releases)
- [Problemas e solicitações](https://github.com/meishaven/manhwa-studio/issues)
- [Avisos de terceiros](../../docs/THIRD-PARTY-NOTICES.md)

Os avisos MIT e de terceiros necessários para códigos e dependências derivados de projetos anteriores são mantidos. Identificadores técnicos de compatibilidade podem permanecer internamente até que exista uma migração testada.
