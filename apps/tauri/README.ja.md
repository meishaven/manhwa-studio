# AiAN Studio — Tauri ワークスペース（実験版）

このディレクトリには、Tauri ベースの代替デスクトップシェルが含まれています。これは開発・検証用であり、現在サポートされている Windows インストーラーの配布経路ではありません。現在公開されているデスクトップ版は `apps/electron` からビルドされます。

## 必要な環境

- Bun 1.4 以降
- Node.js 22.18 以降
- Rust ツールチェーンと、お使いの OS 向け Tauri 2 前提環境
- ローカル処理用の Python 3.11 以降

## 開発モードで起動

リポジトリのルートから実行します。

```bash
bun install
cd apps/tauri
bun run tauri:dev
```

開発ゲートが必要に応じてローカル Python バックエンドを確認・準備します。UI のみを作業する場合は `bun run dev` を使用してください。

## チェックとビルド

```bash
bun run typecheck
bun run test
bun run build
bun run release:win
```

代替 Tauri シェルのインストーラー、アップデーター署名、アップグレード経路、データ移行が個別に検証されるまで、Tauri パッケージを AiAN の公式 Windows リリースとして配布しないでください。

## プロジェクトリンク

- [AiAN Studio リポジトリ](https://github.com/meishaven/manhwa-studio)
- [Windows リリース](https://github.com/meishaven/manhwa-studio/releases)
- [Issue トラッカー](https://github.com/meishaven/manhwa-studio/issues)
- [サードパーティ通知](../../docs/THIRD-PARTY-NOTICES.md)

以前のプロジェクトに由来するコードや依存関係に必要な MIT およびサードパーティ通知は保持します。互換性のための技術識別子は、テスト済みの移行方法が用意されるまで内部に残る場合があります。
