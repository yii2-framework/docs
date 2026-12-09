---
# Imported by scripts/import-package-guide.mjs from https://github.com/yiisoft/bootstrap5/blob/46d48f44b35e2c938b78733a7f479f2b48041c6c/CHANGELOG.md; edit the package repository instead.
title: "Changelog"
description: "Changelog of the Bootstrap 5 for Yii3 extension."
editUrl: false
sidebar:
  order: 19
---

## 1.2.0 June 30, 2026

- New #305: Add `tabIndex()` method to `Button` widget (@Mister-42)
- Enh #306: Raise `yiisoft/html` version to `^3.13 || ^4.0` (@vjik)
- Bug #309: Fix `Collapse` re-encoding content already managed by `Toggler` (@vjik)

## 1.1.0 March 06, 2026

- Enh #286: Add `Nav::activateParents()` that makes parent dropdown active when one of its child items is active (@samdark)
- Enh #287: Allow `Dropdown::togglerVariant()` to be `null`, avoiding it setting a variant class (@Mister-42)
- Enh #290: Add `visible` to `Dropdown` and `DropdownItem` (@samdark)
- Enh #291: Add `navId()` method to `NavBar` widget (@terabytesoftw)
- Enh #294: Explicitly import classes and functions in "use" section (@mspirkov)
- Enh #296: Add PHP 8.5 support (@terabytesoftw)
- Enh #297: Remove unnecessary files from Composer package (@mspirkov)
- Enh #298: Update Bootstrap from 5.0.0-beta to 5.3.8 (@rossaddison)
- Bug #288: Add support for custom togglerClasses in `Dropdown` widget, and `addDropdownClass()` method (@terabytesoftw)
- Bug #299: Link buttons get `btn-secondary` class instead of `btn-link` class (@jdanhutch)

## 1.0.0 April 13, 2025

- Initial release
