---
# Imported by scripts/import-package-guide.mjs from https://github.com/php-forge/inertia/blob/d0765eda94ee70615c79e95488ad5eab403d0e26/README.md; edit the package repository instead.
title: "Inertia protocol"
description: "A framework-agnostic PHP core for negotiating and producing current Inertia.js protocol data."
editUrl: false
sidebar:
  label: "Overview"
  order: 0
---

**A framework-agnostic PHP core for negotiating and producing current Inertia.js protocol data.**

## Features

<picture>
    <source media="(min-width: 768px)" srcset="/docs/package-media/php-forge/inertia/svgs/features.svg">
    <img src="/docs/package-media/php-forge/inertia/svgs/features-mobile.svg" alt="Feature overview" style="width: 100%;">
</picture>

## Installation

```bash
composer require php-forge/inertia:^0.5
```

PHP 8.3 or later and the JSON extension are required.

## Quick start

```php
use PHPForge\Inertia\{PageInput, Protocol, RequestContext};
use PHPForge\Inertia\Prop\Prop;

$request = new RequestContext(
    method: 'GET',
    url: '/users?page=1',
    absoluteUrl: 'https://example.com/users?page=1',
    headers: [
        'X-Inertia' => 'true',
        'X-Inertia-Version' => 'assets-v1',
    ],
);

$input = PageInput::create(
    component: 'Users/Index',
    props: [
        'users' => Prop::merge(fn (): array => loadUsers())->append('data', 'id'),
        'analytics' => Prop::defer(fn (): array => loadAnalytics(), group: 'analytics'),
        'filters' => Prop::optional(fn (): array => availableFilters()),
    ],
    version: 'assets-v1',
)
->withSharedProps(
    [
        'auth' => Prop::once(fn (): array => currentUser())->as('authenticated-user'),
    ],
)
->withErrors(validationErrors())
->withFlash(flashedData());

$result = Protocol::create()->page($request, $input);
```

`Protocol` does not return a framework response. An adapter inspects the result, applies `statusCode()` and `headers()`,
serializes `page()` for an Inertia visit, or embeds the page JSON in the root HTML document for an initial visit.

## Resolved-page observation

The existing `ResolvedPageObserver` callback remains available to older adapters. New diagnostic integrations use
`Event/ProtocolResultCreated` through the optional PSR-14 dispatcher instead; see [debugging](./debugging.md).
Do not wire both paths to the same diagnostic collector.

## Adapter boundary

The core owns protocol decisions and page shaping. A framework adapter remains responsible for:

- extracting the method, relative URL, absolute URL, and supported request headers;
- resolving shared props, validation errors, flash data, and the asset version;
- rendering the root HTML document and embedding the initial page JSON;
- translating neutral results into its HTTP response implementation;
- managing sessions, flash persistence or reflashing, redirects, routes, CSRF, and asset tooling;
- JSON encoding the final page with the framework application's selected flags.

See the [configuration reference](./configuration.md) for the complete result mapping.

## Debugger integration

`Protocol` emits `ProtocolResultCreated` through an optional PSR-14 dispatcher. The protocol core never imports a debug
contract or calls a collector, so installing the package does not activate a debugger and a call without a dispatcher
emits no events. The collector and panel that do implement those contracts live apart, in `PHPForge\Inertia\Debug`,
owned by this package.

See [Debugger integration](./debugging.md) for the Yii2 and Yii3 wiring. It remains an unreleased prototype.

<details>
<summary>Yii2</summary>
<picture>
    <source media="(prefers-color-scheme: dark)" srcset="/docs/package-media/php-forge/inertia/images/yii2-dark.png">
    <source media="(prefers-color-scheme: light)" srcset="/docs/package-media/php-forge/inertia/images/yii2-light.png">
    <img src="/docs/package-media/php-forge/inertia/images/yii2-light.png" alt="Inertia panel in Yii2">
</picture>
</details>

<details>
<summary>Yii3</summary>
<picture>
    <source media="(prefers-color-scheme: dark)" srcset="/docs/package-media/php-forge/inertia/images/yii3-dark.png">
    <source media="(prefers-color-scheme: light)" srcset="/docs/package-media/php-forge/inertia/images/yii3-light.png">
    <img src="/docs/package-media/php-forge/inertia/images/yii3-light.png" alt="Inertia panel in Yii3">
</picture>
</details>

## Documentation

- 📚 [Installation guide](./installation.md)
- ⚙️ [Configuration and adapter reference](./configuration.md)
- 💡 [Usage examples](./examples.md)
- 🐞 [Debugger integration](./debugging.md)
- 📖 [Inertia.js protocol documentation](https://inertiajs.com/docs/v3/core-concepts/the-protocol)
- 🧪 [Testing guide](./testing.md)

## Social networks

[Follow on X](https://x.com/Terabytesoftw)

## License

[License](/docs/package-licenses/php-forge/inertia.txt)

## About this edition

This guide follows [php-forge/inertia 0.5.1](https://github.com/php-forge/inertia/tree/d0765eda94ee70615c79e95488ad5eab403d0e26).
[Package details](/docs/packages/php-forge/inertia/) · [Changelog](./changelog.md) · [License](/docs/package-licenses/php-forge/inertia.txt).
