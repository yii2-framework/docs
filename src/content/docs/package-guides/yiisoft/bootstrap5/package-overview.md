---
# Imported by scripts/import-package-guide.mjs from https://github.com/yiisoft/bootstrap5/blob/46d48f44b35e2c938b78733a7f479f2b48041c6c/README.md; edit the package repository instead.
title: "Installation and package overview"
description: "[](https://shepherd.dev/github/yiisoft/bootstrap5)"
editUrl: false
sidebar:
  order: 1
---

[![type-coverage](https://shepherd.dev/github/yiisoft/bootstrap5/coverage.svg)](https://shepherd.dev/github/yiisoft/bootstrap5)

This [Yii Framework] extension encapsulates [Twitter Bootstrap 5] components
and plugins in terms of Yii widgets, and thus makes using Bootstrap components/plugins
in Yii applications extremely easy.

For example, to use the [Bootstrap 5 Carousel](https://getbootstrap.com/docs/5.3/components/carousel/) component, you
can do the following:

```php
<?php

declare(strict_types=1);

use Yiisoft\Bootstrap5\Carousel;
use Yiisoft\Bootstrap5\CarouselItem;
use Yiisoft\Html\Tag\Div;
use Yiisoft\Html\Tag\H2;
use Yiisoft\Html\Tag\P;

?>

<?= Carousel::widget()
    ->id('carouselExampleOnlyText')
    ->items(
        CarouselItem::to(
            Div::tag()
                ->addClass('bg-primary text-white p-5 text-center')
                ->addContent(
                    H2::tag()->content('Title 1'),
                    P::tag()->content('This is the first slide with text.'),
                ),
        ),
        CarouselItem::to(
            Div::tag()
                ->addClass('bg-success text-white p-5 text-center')
                ->addContent(
                    H2::tag()->content('Title 2'),
                    P::tag()->content('This is the second slide with text.'),
                ),
        ),
        CarouselItem::to(
            Div::tag()
                ->addClass('bg-danger text-white p-5 text-center')
                ->addContent(
                    H2::tag()->content('Title 3'),
                    P::tag()->content('This is the third slide with text.'),
                ),
        ),
    );
```

## Requirements

- PHP 8.1 - 8.5.

## Installation

The package could be installed with [Composer](https://getcomposer.org):

```shell
composer require yiisoft/bootstrap5
```

## Install assets

There are several ways to install the assets, they are:

1. Using the [AssetPackagist](https://asset-packagist.org/) package manager.

    Add to composer.json the following:

    ```json
    {
        "require": {
            "npm-asset/bootstrap": "^5.3",
            "oomphinc/composer-installers-extender": "^2.0"
        },
        "extra": {
            "installer-types": [
                "npm-asset"
            ],
            "installer-paths": {
                "./node_modules/{$name}": [
                    "type:npm-asset"
                ]
            }
        },
        "repositories": [
            {
                "type": "composer",
                "url": "https://asset-packagist.org"
            }
        ]
    }
    ```

    Once the changes are made, you can install the assets using the following command:

    ```shell
    composer update
    ```

2. Using the [npm-asset](https://www.npmjs.com/) package manager.

    Run the following command at the root directory of your application.

    ```shell
    npm i bootstrap@5.3.1
    ```

## Using the [yiisoft/assets](https://github.com/yiisoft/assets) package

To use the asset classes in the `src/Assets` directory (such as `BootstrapAsset` and `BootstrapCdnAsset`), you need to
install additional packages:

```shell
composer require yiisoft/assets yiisoft/files
```

## Documentation

- [Twitter Bootstrap 5.3](https://getbootstrap.com/docs/5.3/getting-started/introduction/)
- Guide:
  - [English](./index.md)
- [Internals](./internals.md)

If you need help or have a question, the [Yii Forum](https://forum.yiiframework.com/c/yii-3-0/63) is a good place for that.
You may also check out other [Yii Community Resources](https://www.yiiframework.com/community).

## License

The Yii Framework Twitter Bootstrap 5 Extension is free software. It is released under the terms of the BSD License.
Please see [`LICENSE`](/docs/package-licenses/yiisoft/bootstrap5.txt) for more information.

Maintained by [Yii Software](https://www.yiiframework.com/).

## Support the project

[Open Collective](https://opencollective.com/yiisoft)

## Follow updates

[Official website](https://www.yiiframework.com/)
[Twitter](https://twitter.com/yiiframework)
[Telegram](https://t.me/yii3en)
[Facebook](https://www.facebook.com/groups/yiitalk)
[Slack](https://yiiframework.com/go/slack)

[Yii Framework]: https://www.yiiframework.com/
[Twitter Bootstrap 5]: https://getbootstrap.com/docs/5.3/getting-started/introduction/
