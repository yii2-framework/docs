---
title: "Documentation"
description: "Build a Yii application, look up a framework class, or find the guide for a package or tool."
---

## Yii 22.0 framework

- [Install Yii 22.0](guide/start-installation.md)
- [Run the app](guide/start-workflow.md)
- [Framework guide](guide/index.md)
- [API reference](api/index.md)

These resources cover the Yii 22.0 development line. Choose a guide translation with the language selector or read
[what's new in Yii 22.0](guide/intro-whats-new.md). For Yii3, see the [Yii3 resources](ecosystems/yii3.md).

## Start with your task

| Task                                          | Start here                                                                                                  |
| --------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| Create a new application                      | [Create an application with the installer](create-application.md)                                           |
| Change the layers of an existing application  | [Change an application with scaffold](change-application.md)                                                |
| Understand how a Yii application is organized | [Application structure](guide/structure-overview.md)                                                        |
| Upgrade an existing application               | [Upgrading from Yii 2.0](guide/intro-upgrade-from-v2.md)                                                    |
| Look up a class, method or property           | [API reference](api/index.md)                                                                               |
| Try a widget before choosing it               | [Live examples](/docs/examples/)                                                                            |
| Add a widget, integration or tool             | [Extension guides](#extension-guides) below, or compare options in the [package directory](/docs/packages/) |
| Deploy and operate an application             | [Cookbook](cookbook/index.md)                                                                               |
| Develop in containers                         | [Docker environments](development-tools/docker/index.md)                                                    |
| Compare PHP frameworks and HTTP runtimes      | [Run an authenticated benchmark](benchmark.md)                                                              |
| Use a coding agent                            | [Build Yii applications with AI agents](project/ai-agents.md)                                               |

## Extension guides

Each extension below has installation steps, configuration, examples, API reference and, where available, an agent
skill, all on this site. Versions and requirements are recorded in the matching [package entry](/docs/packages/).

<!-- hub:extensions -->

## Development tools

Tools that create an application or set up its environment. They have guides and, for some, skills, but no PHP API
reference. [Create an application with the installer](create-application.md) explains how the installer, the starters
and the Docker images fit together.

<!-- hub:tools -->

## Cookbook

Practical recipes for deploying and operating Yii applications:

- [Harden a PHP VPS with Tailscale and Cloudflare](cookbook/hardening-vps.md)
- [Configure PHP for production](cookbook/php-production.md)

## Read with a coding agent

Install the skill for your framework or package, then give the agent the Markdown version of the page it needs (append
`index.md` to any page URL). The [AI guide](project/ai-agents.md) explains skill selection and checking.
[`llms.txt`](/docs/llms.txt) lists every English page; the [skill index](/docs/skills/index.json) records provenance and
hashes.

## Improve the documentation

The [site maintenance guide](project/index.md) identifies the sources of guides, API references, and generated assets.
To propose a package listing, follow the separate [catalog contribution workflow](contribute.md).
