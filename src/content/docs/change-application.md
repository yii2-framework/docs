---
title: "Change an application with scaffold"
description: "How to replace the web server or the frontend of a Yii 22.0 application, or add PHP extensions, Xdebug, an IDE or agent skills, with vendor/bin/scaffold."
---

An application is the starter plus one frontend layer and optional runtime layers. `vendor/bin/scaffold add` replaces or
adds a layer in place, so any combination is reachable from any application, whether the
[installer](create-application.md) created it or it was cloned. There is no need to create the project again.

## Why not a project template

`composer create-project` copies a template once. The copy keeps no link to the template: a fix published later has to
be ported by hand, and every combination of frontend and web server needs a template repository of its own.

Here the starter and the layers are Composer dependencies of the application, and
[`php-forge/scaffold`](extensions/scaffold/index.md) copies their files and tracks them:

| With a project template                            | With the starter and its layers                                                              |
| -------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| One repository per combination                     | Three frontend layers and five web server layers combine in one project                      |
| A fix is ported by hand into every created project | `composer update` updates the files you have not edited and reports the ones you have        |
| Changing the web server means starting again       | `vendor/bin/scaffold add` replaces the layer in place                                        |
| Nothing tells a file of the template from yours    | `vendor/bin/scaffold status` lists every tracked file and whether it still matches its layer |

The files are still yours. Editing one is a decision to maintain it, and `config/*.php` is never overwritten; the
[scaffold guide of the starter](development-tools/starter/scaffold.md#what-to-expect-from-an-update) states what an
update does to each path.

## Ready-made applications

Three repositories hold only the manifest of an application; `composer install` assembles it from the starter and its
layers:

| Repository                                                                | Layers                                       |
| ------------------------------------------------------------------------- | -------------------------------------------- |
| [`yii2-framework/app`](https://github.com/yii2-framework/app)             | `bootstrap`, `nginx`, `vscode`, `skills`     |
| [`yii2-framework/app-react`](https://github.com/yii2-framework/app-react) | `inertia-react`, `nginx`, `vscode`, `skills` |
| [`yii2-framework/app-vue`](https://github.com/yii2-framework/app-vue)     | `inertia-vue`, `nginx`, `vscode`, `skills`   |

They need PHP 8.3 or higher with Composer, npm and Docker. On PHP 8.6, add `--ignore-platform-req=php` to every Composer
command. Run one of them:

```bash
git clone https://github.com/yii2-framework/app.git
cd app
composer install
php yii migrate --interactive=0
docker compose up --detach --wait
```

The application answers at `http://127.0.0.1:8080`.

## Change the web server

Replace `nginx` with another layer of [Starter Runtime](development-tools/starter-runtime/index.md), here `apache`:

```bash
docker compose down
vendor/bin/scaffold add yii2-framework/starter-runtime --layer=apache --yes
composer update --lock
vendor/bin/scaffold prune --force
docker compose up --detach --wait
```

- `docker compose down` goes first: the `web` container of `nginx` is not part of the other layers and would keep
  port 8080.
- [`add`](extensions/scaffold/console.md#add) replaces the layer of the group `runtime` and keeps the others, such as
  `vscode`.
- `apache` and `franken-php` need `composer update --lock`. `franken-php-worker` and `road-runner` require packages, so
  they need `composer update`, and `road-runner` a PHP with the `sockets` extension.
- [`prune --force`](extensions/scaffold/console.md#prune) deletes the files only the old layer shipped, here
  `docker/nginx/default.conf`.

To compare response times, memory, and errors before switching,
[benchmark the same page on both runtimes](benchmark.md).

## Change the frontend

The layers of [Starter Frontend](development-tools/starter-frontend/index.md) replace each other. The Composer command
depends on the pair:

| From                             | To                               | Composer command         |
| -------------------------------- | -------------------------------- | ------------------------ |
| `inertia-react` or `inertia-vue` | the other Inertia layer          | `composer update --lock` |
| `bootstrap`                      | `inertia-react` or `inertia-vue` | `composer update`        |
| `inertia-react` or `inertia-vue` | `bootstrap`                      | `composer update`        |

The two Inertia layers require the same packages, so a lock refresh is enough between them. From React to Vue:

```bash
vendor/bin/scaffold add yii2-framework/starter-frontend --layer=inertia-vue --yes
composer update --lock
vendor/bin/scaffold prune --force
```

Composer runs npm again, so `package.json` follows the new layer, and `npm run build` builds the client when the layer
has a build script.

## Add PHP extensions, Xdebug, an IDE or agent skills

The same command adds a layer of another group of Starter Runtime. Start the containers again afterwards with
`docker compose up --detach --wait`; the `skills` layer changes no container.

| To get                                               | Layer                                    | Then run                                       |
| ---------------------------------------------------- | ---------------------------------------- | ---------------------------------------------- |
| A PHP extension in the image                         | `memcached`, `mongodb`, `soap` or `yaml` | `composer update --lock`                       |
| Xdebug on every request                              | `xdebug-request`                         | `composer update --lock`                       |
| PhpStorm instead of VS Code                          | `phpstorm`                               | `composer update --lock`, then `prune --force` |
| Agent skills for Claude Code, Codex and other agents | `skills`                                 | `composer update`                              |

Add the `yaml` extension:

```bash
vendor/bin/scaffold add yii2-framework/starter-runtime --layer=yaml --yes
composer update --lock
```

Add the agent skills. The layer ships since Starter Runtime 0.1.4, so require that version first, which also widens a
constraint that excludes it; with an older package `add` answers `The provider has no layer "skills"`:

```bash
composer require "yii2-framework/starter-runtime:^0.1.4"
vendor/bin/scaffold add yii2-framework/starter-runtime --layer=skills --yes
composer update
```

- An extension is built into the image at the next `docker compose up`; several extension layers can be added.
- With `xdebug-request` and no IDE listening, Xdebug waits 200 ms at every request.
- `phpstorm` writes `.idea/php.xml` with the server `app` mapped to `/app`. `prune` keeps `.vscode/extensions.json` when
  an earlier `add` rewrote it; delete it by hand.
- `skills` requires the Composer plugin `llm/skills` and `yii2-extensions/skill` in `require-dev` and writes
  `skills.json`. Every `composer install` and `composer update` then synchronizes the skills of the installed packages
  of `php-forge`, `ui-awesome`, `yii2-extensions` and `yii2-framework` into `.agents/skills`, with `.claude/skills` as
  an alias. `composer skills:show` lists them by package with their state; both directories stay out of Git, and
  `skills.json` is the file to commit.
- A `skills.json` the project already has is kept as it is, with its `auto-sync` and its trusted packages. Review both
  after adding the layer; with `auto-sync` set to `false`, run `composer skills:update` to synchronize.

## Check the result

Compare the files of the project with what the starter and its layers ship:

```bash
vendor/bin/scaffold status --exit-code
```

It exits with `0` when the files match what the layers ship, and with `1` when a file has drifted or is still pending.
The build workflow of the three repositories runs this command. The
[console reference](extensions/scaffold/console.md#status) lists every state, and the
[scaffold guide of the starter](development-tools/starter/scaffold.md) explains how the starter and its layers are
tracked.
