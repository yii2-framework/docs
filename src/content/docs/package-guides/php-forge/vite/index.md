---
# Imported by scripts/import-package-guide.mjs from https://github.com/php-forge/vite/blob/adfda8b861bd77875e824809b78085a9c42c4156/README.md; edit the package repository instead.
title: "Vite integration"
description: "A framework-agnostic PHP integration for resolving Vite development and production assets."
editUrl: false
sidebar:
  label: "Overview"
  order: 0
---

**A framework-agnostic PHP integration for resolving Vite development and production assets.**

## Features

<picture>
    <source media="(min-width: 768px)" srcset="/docs/package-media/php-forge/vite/svgs/features.svg">
    <img src="/docs/package-media/php-forge/vite/svgs/features-mobile.svg" alt="Feature overview" style="width: 100%;">
</picture>

## Installation

```bash
composer require php-forge/vite:^0.5
```

The consuming application owns Vite and every JavaScript dependency. Production resolution needs Vite's build
manifest; see [Installation](./installation.md) for the `vite.config.js` settings and the resulting manifest path.

## Quick start

### Development

```php
use PHPForge\Vite\Configuration\DevelopmentConfiguration;
use PHPForge\Vite\Html\HtmlRenderer;
use PHPForge\Vite\Vite;

$vite = Vite::create(
    DevelopmentConfiguration::create(
        devServerUrl: 'http://localhost:5173',
    ),
    entrypoints: ['resources/js/app.js'],
);

echo HtmlRenderer::create()->render($vite->resolve());
```

### Production

```php
use PHPForge\Vite\Configuration\ProductionConfiguration;
use PHPForge\Vite\Html\HtmlRenderer;
use PHPForge\Vite\Vite;

$vite = Vite::create(
    ProductionConfiguration::create(
        manifestPath: '/srv/app/public/build/.vite/manifest.json',
        assetBaseUrl: '/build',
    ),
    entrypoints: ['resources/js/app.js'],
);

echo HtmlRenderer::create()->render($vite->resolve());
```

## Debugger integration

`Vite::resolve()` emits `AssetsResolved` through an optional PSR-14 dispatcher. The asset resolution path never
imports a debug contract or calls a collector, so installing the package does not activate a debugger and a call
without a dispatcher emits no events. The collector and panel that do implement those contracts live apart, in
`PHPForge\Vite\Debug`, owned by this package.

See [Debugger integration](./debugging.md) for the Yii2 and Yii3 wiring. It remains an unreleased prototype.

<details>
<summary>Yii2</summary>
<picture>
    <source media="(prefers-color-scheme: dark)" srcset="/docs/package-media/php-forge/vite/images/yii2-dark.png">
    <source media="(prefers-color-scheme: light)" srcset="/docs/package-media/php-forge/vite/images/yii2-light.png">
    <img src="/docs/package-media/php-forge/vite/images/yii2-light.png" alt="Vite panel in Yii2">
</picture>
</details>

<details>
<summary>Yii3</summary>
<picture>
    <source media="(prefers-color-scheme: dark)" srcset="/docs/package-media/php-forge/vite/images/yii3-dark.png">
    <source media="(prefers-color-scheme: light)" srcset="/docs/package-media/php-forge/vite/images/yii3-light.png">
    <img src="/docs/package-media/php-forge/vite/images/yii3-light.png" alt="Vite panel in Yii3">
</picture>
</details>

## Documentation

- 📚 [Installation guide](./installation.md)
- ⚙️ [Configuration reference](./configuration.md)
- 🗂️ [Manifest resolution](./manifest.md)
- 💡 [Usage examples](./examples.md)
- 🛡️ [Security and CSP](./security.md)
- 🐞 [Debugger integration](./debugging.md)
- 🧪 [Testing guide](./testing.md)

## Social networks

[Follow on X](https://x.com/Terabytesoftw)

## License

[License](/docs/package-licenses/php-forge/vite.txt)

## About this edition

This guide follows [php-forge/vite 0.5.2](https://github.com/php-forge/vite/tree/adfda8b861bd77875e824809b78085a9c42c4156).
[Package details](/docs/packages/php-forge/vite/) · [Changelog](./changelog.md) · [License](/docs/package-licenses/php-forge/vite.txt).
