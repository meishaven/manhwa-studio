# AiAN Studio — Espacio de trabajo Tauri (Experimental)

Esta carpeta contiene una shell de escritorio alternativa basada en Tauri. Es un entorno de ingeniería, no el canal oficial de instaladores de Windows. La aplicación de escritorio publicada actualmente se compila desde `apps/electron`.

## Requisitos

- Bun 1.4 o posterior.
- Node.js 22.18 o posterior.
- Rust y los requisitos de Tauri 2 para tu sistema operativo.
- Python 3.11 o posterior para el procesamiento local.

## Ejecutar en desarrollo

Desde la raíz del repositorio:

```bash
bun install
cd apps/tauri
bun run tauri:dev
```

La puerta de desarrollo comprueba y prepara el backend Python local cuando es necesario. Para trabajar solo en la interfaz, usa `bun run dev`.

## Comprobaciones y compilación

```bash
bun run typecheck
bun run test
bun run build
bun run release:win
```

Los paquetes Tauri no deben distribuirse como la versión oficial de AiAN para Windows hasta verificar su instalador, actualización, firma y migración de datos.

## Enlaces del proyecto

- [Repositorio AiAN Studio](https://github.com/meishaven/manhwa-studio)
- [Versiones de Windows](https://github.com/meishaven/manhwa-studio/releases)
- [Problemas y solicitudes](https://github.com/meishaven/manhwa-studio/issues)
- [Avisos de terceros](../../docs/THIRD-PARTY-NOTICES.md)

Se conservan los avisos MIT y de terceros necesarios para el código y las dependencias derivadas de proyectos anteriores. Los identificadores técnicos de compatibilidad pueden permanecer internamente hasta que exista una migración probada.
