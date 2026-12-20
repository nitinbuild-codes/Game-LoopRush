# CrazyGames submission checklist

## Local checks

- [x] Basic Launch folder contains an `index.html` at its root.
- [x] The game has English instructions, a clear goal and responsive menus.
- [x] Mouse, keyboard and touch input are supported.
- [x] Ads are disabled in the Basic Launch build, and gameplay continues normally.
- [x] Original landscape, portrait and square cover artwork has been generated at required sizes.
- [ ] Record 15–20 second gameplay preview videos in landscape and portrait. Start each with the matching cover.
- [ ] Manually play on a physical phone and tablet and test performance, touch input, screen rotation and small text.
- [ ] Check the final submission in the CrazyGames Developer Portal preview.

## Submission build

1. Run `npm test`.
2. Run `node tools/build.mjs`.
3. Upload the files inside `dist/basic` directly; keep `index.html` at the upload root. The portal does not accept ZIP archives.
4. Upload the matching cover files from `assets/covers`.
5. Upload landscape and portrait gameplay preview videos.
6. Complete the portal metadata and submit for Basic Launch review.

## Full Launch preparation

- [ ] Read the latest CrazyGames technical, gameplay, advertisement, and SDK requirements.
- [ ] Build and check `dist/full` in CrazyGames preview mode.
- [ ] Confirm gameplay start/stop, platform mute behavior, ad playback muting, pause behavior and ad-error recovery.
- [ ] Submit the Full Launch update after invitation and a successful QA review.

The Basic Launch build intentionally contains no rewarded-ad offers. Future rewarded coin or mystery-box features require their own design and implementation.
