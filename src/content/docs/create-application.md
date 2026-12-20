---
title: "Create an application with the installer"
description: "How the Yii installer, the starter, its layer packages, the scaffold plugin and the Docker images create and run a Yii 22.0 application."
---

The installer creates a Yii 22.0 application with one command: it installs the starter, asks which layers to add,
applies the database migrations and starts the application. The files it writes are yours; the installer is not a
dependency of the project.

## Begin

Install the binary for Linux x86-64, which contains PHP and Composer:

```bash
curl -fsSL https://raw.githubusercontent.com/yii2-framework/installer/main/install.sh | sh
```

On another system, download `yii-installer.phar` from the
[latest release](https://github.com/yii2-framework/installer/releases/latest) and run it with PHP 8.3 or higher. The
[installation guide](development-tools/installer/installation.md) covers both.

Create an application:

```bash
yii-installer new my-app
```

The installer asks for the directory and the package name, then one question per group of layers: the frontend, the
runtime, the PHP extensions, debugging of every request, the IDE and the agent skills. The recommended layers are
already chosen. The [usage guide](development-tools/installer/usage.md) lists the options that answer these questions on
the command line.

## How the pieces fit together

In the order a new project meets them:

| Package                                                         | What it does                                                                                                                                                                                  |
| --------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [Installer](development-tools/installer/index.md)               | The `yii-installer` command. It runs Composer and `vendor/bin/scaffold` for you and leaves nothing of its own in the project.                                                                 |
| [Starter](development-tools/starter/index.md)                   | `yii2-framework/starter`, the base application: web actions, user authentication, RBAC, migrations, mail templates, views and console commands.                                               |
| [Scaffold](extensions/scaffold/index.md)                        | `php-forge/scaffold`, the Composer plugin that copies the files of the starter and of each layer into the project and tracks them. `vendor/bin/scaffold` adds a layer later or ejects a file. |
| [Starter Frontend](development-tools/starter-frontend/index.md) | `yii2-framework/starter-frontend`, the frontend layers: Bootstrap 6 views, or Inertia pages in React or Vue. They need npm.                                                                   |
| [Starter Runtime](development-tools/starter-runtime/index.md)   | `yii2-framework/starter-runtime`, the runtime layers: Apache, nginx, FrankenPHP or RoadRunner, run with Docker Compose, plus PHP extensions, Xdebug, IDE settings and agent skills.           |
| [Docker](development-tools/docker/index.md)                     | The images of `yii2-extensions/docker-images` that the runtime layers build on.                                                                                                               |

Without a runtime layer the installer starts the application with `php yii serve`, which needs PHP on the machine. With
a runtime layer it starts the containers with Docker Compose and the application answers at `http://127.0.0.1:8080`.
[Change an application with scaffold](change-application.md) replaces or adds a layer in an existing project.

## Database

The application runs on SQLite out of the box: `config/db.php` points to `runtime/db.sqlite`, and the installer applies
the migrations, which create the tables and the default administrator. No database server is needed. To use another
database, pass `--no-migrate` to `yii-installer new`, change the `dsn` and the credentials in `config/db.php`, and run
`php yii migrate`. The [configuration reference](development-tools/starter/configuration.md#database-configuration)
describes the file.

## Without the installer

The [starter installation guide](development-tools/starter/installation.md) creates an application from the starter with
Composer commands. [Installing Yii](guide/start-installation.md) installs the basic application template instead.
