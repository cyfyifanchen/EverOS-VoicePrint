# Contributing to EverOS Voiceprint

Start a branch from the latest `main`. Keep each change focused and include a regression test when fixing a bug. The [test guide](docs/guide.md#tests) covers Windows, macOS and Linux. You can run the offline suite without a microphone, model downloads or an EverOS key.

## Commits and pull requests

Use [Conventional Commits 1.0.0](https://www.conventionalcommits.org/en/v1.0.0/) for each commit and the pull request title. Write a short English description of what changes. A scope is optional.

```text
feat(handoff): export speaker notes to Markdown
fix(room): wait for the last recording before extraction
perf(room): stop preview uploads after a confident match
docs: explain how to run the Mandarin demo
```

This project accepts `feat`, `fix`, `perf`, `refactor`, `docs`, `test`, `ci`, `build`, `chore`, `style` and `revert`. Use lowercase scope names such as `room` or `everos`. Leave a blank line before a body or footer. For a breaking change, add `!` before the colon or use a `BREAKING CHANGE:` footer explaining how to migrate.

Run `python scripts/check_commits.py` after committing. CI checks the available history on Linux and skips merge commits. When reverting a change, edit Git’s generated subject to use `revert: ...`. When squashing, keep the approved PR title.

## Before opening a pull request

- Explain what changed, how to reproduce it and which platforms you tested.
- Use synthetic examples. Keep credentials, voiceprints, personal recordings and transcripts private.
- Run `python scripts/check_tree.py` after staging. Attach review media to the issue or PR. Follow the [media guide](docs/guide.md#documentation-media) for published demos.
- Update [English](README.md) and [Simplified Chinese](README.zh-CN.md) instructions together when the user experience changes.
