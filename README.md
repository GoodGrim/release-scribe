# Release Scribe

Turn a list of Conventional Commit titles into grouped Markdown release notes. The page reads pasted text locally. It never connects to a repository.

## Try it

Open `release-scribe.html` in a modern browser. The example contains one unrecognized title. Change it to `fix(board): improve labels on empty boards` and choose **Apply fix**, or select **Exclude**. Check **Markdown**, set the release number and download the file.

For your own draft, replace the example with one title per line. A Git command such as `git log -20 --format=%s` prints the last 20 subjects. Review the range and remove any private details before sharing the result.

## Rules and limits

- Use lowercase types, an optional scope and a space after the colon. For example, `feat(api)!: require a workspace ID` appears once under Breaking changes.
- Only a title's exclamation mark signals a breaking change. The parser does not read commit bodies, footers, hashes or merge history.
- The preview omits unresolved titles. Export becomes available when every line is valid and the release number looks like `1.8.0` or `v1.8.0`. Prerelease labels are unsupported.
- Each draft accepts up to 100 nonblank titles of up to 240 characters each. Order within sections is preserved, including duplicates.
- The preview uses plain text and neutralizes common Markdown syntax in the export. Check the file in your target renderer before publishing.
- Refreshing restores the example. There is no autosave.

## Development

Edit the source files and open `index.html`. Use Node.js 20 or newer to run tests and rebuild the standalone page. No packages are required.

```sh
node --test core.test.js
node build.mjs
```

This portfolio demo was developed with AI assistance, including its tests and documentation.
