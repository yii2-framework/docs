---
# Imported by scripts/import-package-guide.mjs from https://github.com/php-forge/vite/blob/adfda8b861bd77875e824809b78085a9c42c4156/docs/manifest.md; edit the package repository instead.
title: "Manifest resolution"
description: "Production mode consumes Vite's client build manifest documented by the backend integration guide."
editUrl: false
sidebar:
  order: 3
---

Production mode consumes Vite's client build manifest documented by the
[backend integration guide](https://vite.dev/guide/backend-integration.html). The manifest is a JSON object whose keys are
source entrypoints or generated chunk identifiers.

## Supported chunk fields

The loader recognizes the current Vite chunk fields:

| Field            | Type           | Required | Use                                               |
| ---------------- | -------------- | -------- | ------------------------------------------------- |
| `file`           | `string`       | yes      | Generated JavaScript, CSS, or other chunk path.   |
| `src`            | `string`       | no       | Original source path.                             |
| `css`            | `list<string>` | no       | CSS emitted for the chunk.                        |
| `assets`         | `list<string>` | no       | Other generated assets associated with the chunk. |
| `isEntry`        | `bool`         | no       | Marks a client entrypoint.                        |
| `name`           | `string`       | no       | Chunk name reported by Vite.                      |
| `isDynamicEntry` | `bool`         | no       | Marks a dynamic entrypoint.                       |
| `imports`        | `list<string>` | no       | Static manifest references.                       |
| `dynamicImports` | `list<string>` | no       | Lazy manifest references.                         |

Unknown chunk fields are accepted as forward-compatible input and ignored. Known fields must have the documented types.
Every `file`, `css`, and `assets` value must be a safe relative build path. Every static or dynamic reference must identify
another manifest entry.

To build chunks directly, start from `ManifestChunk::create($key, $file)` and set optional fields with the matching
`with*()` modifiers, each returning a new chunk.

## Initial-page resolution

For each requested entrypoint, the resolver:

1. requires a manifest entry marked with `isEntry: true`;
2. walks static `imports` recursively in dependency-first order;
3. collects entry and imported CSS in stable manifest order;
4. emits a module script for each non-CSS entrypoint;
5. optionally emits modulepreload assets for imported JavaScript chunks.

Assets are deduplicated without sorting, so the first discovered location fixes the output order, and circular import
graphs terminate. Entrypoint scripts are never also emitted as modulepreload assets.

`dynamicImports` are validated but left out of the initial page: the browser loads them when the dynamic import runs.
`assets` is readable through `ManifestChunk::assets()` but never emitted, since no safe HTML tag can be inferred from it.

## Failure behavior

The package throws explicit exceptions for:

- a non-absolute manifest path;
- a missing or unreadable manifest;
- malformed JSON or a non-object root;
- invalid known field types or output paths;
- references to missing chunks;
- a missing requested entrypoint;
- a requested manifest chunk that is not marked as an entrypoint.

There are no silent development fallbacks in production mode.

## Scope boundaries

This package consumes Vite's client build manifest only. It does not consume the SSR manifest, transform HTML, implement
experimental import maps, or decide how arbitrary copied assets should be presented.

---

[← Back to documentation](./index.md#documentation)
