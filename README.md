# สื่อสารด้วยกัน · Communicate Together

A React Native + Expo app for Thai picture-based communication, based on the article supplied by the user: [Develop application for autistic students](https://medium.com/@palmmanee28/develop-application-for-autistic-students-a53414c58bf1).

## Try the demo

**[Open the free web demo](https://vachnet.github.io/autistic-communication-app/)** in any modern browser. Nothing to install and no account. Built-in words are spoken by a bundled AI voice, so no Thai voice is needed on your device. The same page has a [short video guide for parents](https://vachnet.github.io/autistic-communication-app/guide.mp4) (Thai, AI voice).

| Build a sentence | Choose a word | Hear it |
| --- | --- | --- |
| ![Home screen with Thai picture cards](docs/images/subject.png) | ![Sentence in progress with a finish button](docs/images/modifier.png) | ![Finished sentence with a speak-again button](docs/images/summary.png) |

## Source behavior

1. Choose a subject, verb, object, and modifier in sequence.
2. Tap a card to hear it. Tap the same card again to confirm; there is no fast double-tap deadline.
3. Advance automatically. Tap a selected card at the top to remove it and dependent words.
4. Filter built-in choices by semantic tags: a building cannot eat; eating offers food objects.
5. Finish after subject + verb using the finish button, or continue to object and modifier.
6. Play the completed sentence once. Replay it or start a new sentence.
7. Keep cards in a fixed position. Sorting by local confirmation counts is an optional setting.
8. In adult mode, add a card with a camera/library image followed by recorded audio. No typing is required.
9. Keep personal media, usage, and preferences on the device across restarts.
10. Settings, grouped like a phone's: six colour themes (one high contrast), three text sizes, card shape, soft fading, card size, cards per page, words under pictures on or off, sorting, volume, speech speed, automatic speech, which tabs the child sees, and a reset that keeps cards, plans and stars.
11. Say a feeling (happy, sad, scared, angry, tired, dislikes loud noise) as a complete two-word sentence.
12. **Child and adult mode:** one switch in settings changes every tab. The child's side is for using the app; the adult's side is for setting it up (cards, day plan, practice, activities, rest). Settings open with a hold, and the app always starts in child mode. This is a gentle barrier, not a password.
13. Back up family cards to one file in a folder you choose, and restore them on another phone. Restoring never replaces existing cards.
14. Read a short parent guide in the settings screen.
15. Fill four fixed places as the sentence grows, so the cards below never move. The finished sentence shows large cards and marks each word while it is spoken.
16. New pictures fade in softly in the sentence screens. This is the only motion; it follows the device's reduced-motion setting and can be turned off in settings.
17. Say like, dislike, don't want, and where it hurts (eight body parts).
18. Save a whole sentence and say it again with one tap.
19. **Today:** the child sees one large picture of what to do now, its details (a note, a timer, the steps or story that go with it), one button for done, and what comes next. In adult mode: choose and order activities, add a note and minutes, or start a new day. The timer is ten blocks that go out one by one.
20. **Activities:** name a feeling and ask for something that may help; a choice board that keeps the adult's two to four real options and says the choice as a sentence ("none" is always there); four step-by-step guides (washing hands, brushing teeth, toilet, dressing) that show how much is left; and four stories to read before something new (doctor, haircut, loud noise, a changed plan).
21. **Rest:** cards to ask for a break, quiet, space, a hug, headphones or water, and slow breathing with circles that fill and empty.
22. In adult mode: hide cards, guides and rest cards, delete family cards, and see which words are used. There are no scores or streaks. Stars and stickers exist only in Practice, and an adult can turn them off. The word list leaves the phone only if the adult shares it.
23. **Practice:** the child hears a sentence and puts its cards in order. Sentences come from an adult, from what the child has already said, or from four starters. Help fades over three levels: the next card is shown, then not, then extra cards are mixed in. A different card is named, never marked wrong. Each finished sentence gives a star, five stars give a sticker the child chooses, and an adult can link a full board to a real activity. Stars are never taken away, and there is no clock. "Listen and find the picture" is here too.

Why these: picture communication, visual supports (the day plan), task analysis (step guides) and social narratives (stories) are on the [list of 28 evidence-based practices for autistic children](https://autismpdc.fpg.unc.edu/ebps/). That evidence is about the practices, not about this app. No therapist has checked the Thai wording of the stories and guides yet.

The initial vocabulary contains 58 curated Thai entries, rather than a verified top-100 list. Bundled cards use Twemoji and Mulberry pictures and a bundled AI voice; the article's photo/audio assets were not supplied. Custom cards use actual photos and recordings. Custom entries without semantic metadata remain compatible with any preceding word. Built-in filters are simple editorial rules. Questions and negatives are outside the article's initial scope.

## Install an Android APK

After publishing and a successful build:

1. Open the repository's **Releases** page on your Android phone or tablet.
2. Download `communicate-together-android.apk` from the latest preview release.
3. Open it and allow your browser/file manager to install apps when prompted.
4. Install and open **สื่อสารด้วยกัน**. Standalone APKs run without a development server.
5. Built-in words and recorded custom words need no Thai voice on the phone. Verify airplane-mode playback on the target device.

## Development setup

- Node.js 22.13+ on the 22 LTS line; this project targets Expo SDK 58.
- VS Code or another editor.
- A physical device or emulator. Match Expo Go to SDK 58, or use a development build.
- Android Studio/current SDK and a current JDK for local Android builds; follow [Expo environment guidance](https://docs.expo.dev/get-started/set-up-your-environment/) for compatible versions.
- Full Xcode and a simulator runtime for local iOS builds.

```sh
npm install
npx expo install --check
npm run check
npm start
```

Dependencies were installed from the user’s Terminal, and `package-lock.json` is now available. Use `npm ci` for repeatable builds.

```sh
# Local native builds, after installing the Android/iOS toolchain:
npm run android
npm run ios
```

## Build a directly installable APK

### GitHub Actions

`.github/workflows/android-apk.yml` checks source, generates Android files, and builds a standalone release-mode APK. Expo's generated project signs this testing APK using the template debug key. For production, use your private signing key or EAS-managed credentials.

- Run **Actions → Android preview APK → Run workflow** to download a build artifact.
- Push a version tag to build and attach the APK to a public GitHub prerelease.
- The workflow also uploads its generated dependency lockfile; validate and commit it.

```sh
git tag v0.1.0
git push origin v0.1.0
```

### EAS managed signing

An Expo account and initialized EAS project are required. Follow the interactive prompts locally; keep credentials out of source files.

```sh
npx eas-cli@latest login
npx eas-cli@latest init
npm run build:apk
```

The `preview` profile requests an APK with internal distribution. EAS returns a build/install link. The production profile produces an AAB for Google Play. See [Expo APK documentation](https://docs.expo.dev/build-reference/apk/).

## iOS Simulator build

This build targets the simulator first, as requested, and does not require paid Apple Developer membership. It cannot be installed on a physical iPhone.

- Cloud: initialize an EAS project, then run `npm run build:ios:simulator`. An Expo account is required.
- Local: install full Xcode and CocoaPods, install project dependencies, then run `npm run build:ios:local`.
- GitHub: run the **iOS Simulator app** workflow. It uses a macOS runner and uploads `communicate-together-ios-simulator.tar.gz`.

For a successful local or downloaded simulator build, extract the archive and install the `.app` on a booted compatible simulator:

```sh
xcrun simctl install booted /path/to/Application.app
xcrun simctl launch booted com.communicatetogether.app
```

The app archive has not been produced in this session: Xcode is missing and dependency downloads are blocked. The prepared build script validates prerequisites and stops with the exact missing requirement rather than claiming success.

## iPhone App Store build (Expo cloud)

Macs that cannot run macOS 26 cannot install Xcode 27, which the App Store needs from April 2027. Expo builds the app on its own Macs instead. The free plan has 15 iPhone builds a month ([pricing](https://expo.dev/pricing), December 2026).

You need an Expo account (free) and an Apple Developer membership (paid, yearly). Both are yours to create and sign in to. Then, once:

```sh
npx eas-cli@latest login
npx eas-cli@latest init
```

Commit the project id that `init` adds to `app.json`. For each release:

```sh
npm run build:ios:store
npx eas-cli@latest submit --platform ios
```

Leave the build image unset in `eas.json`, so Expo picks the one that suits the SDK. This has been set up but never run, because no Expo account is connected.

## Publish to public GitHub

Supply the intended owner/repository and authenticate GitHub CLI. For a new repository, run from this directory:

```sh
gh auth login
git init -b main
git add .
git commit -m "Build Thai React Native communication app"
gh repo create OWNER/REPOSITORY --public --source=. --remote=origin --push
```

For an existing repository, inspect and integrate its history first. Do not force-push. Verify the remote commit and the resulting APK build independently.

## Verification

`npm run test:e2e` builds the web version and drives it in the installed Google Chrome with Playwright. It checks full sentences by mouse and by keyboard only, focus order, settings, fixed card positions, and every screen at 320, 390 and 1024 px (and every colour theme and look) against the axe WCAG 2.2 A/AA rules. The same tests run on GitHub for every pull request, and `main` is then published as the demo. Automated rules find only part of accessibility problems: screen-reader checks and trials with autistic users are still needed.

`npm test` runs 77 dependency-free tests for vocabulary, session behavior, activities, playback sequencing/cancellation, storage, card backup, responsive sizing, and palette contrast. `npm run test:components` runs 24 React Native component scenarios, including eight viewport configurations, after Jest dependencies are installed. `npm run check` requires full type checking and both test suites before native builds.

The latest source check (24 December 2026) passed type checking, 77 unit tests and 24 component scenarios. Read [UI verification scope](docs/UI_QA.md) and [verification record](docs/VERIFICATION.md).

Use the [family trial and phone checklist](docs/TRIAL_GUIDE.md) for trials and real devices. Device checks before everyday use:

- Preview and confirm with two separate taps; selecting a different card resets confirmation.
- Correct stage transitions and downstream clearing when a selected card is removed.
- Two-word completion; summary plays once and replay works.
- Rapid replay, navigation, camera launch, and backgrounding cancel audio without loops.
- Camera/microphone permission denial is recoverable; canceling creation saves no card.
- Photo and recording survive restart and play in the correct sentence order.
- Frequency sorting survives restart; storage errors are visible.
- Tablet rotation, large fonts, screen readers, and long labels remain usable.
- Thai TTS and recordings work in airplane mode on the actual target device.

Domain tests do not verify native audio, camera, or accessibility. See [implementation status](IMPLEMENTATION_PLAN.md) and [agent workflow](docs/AGENT_WORKFLOW.md).

## Data

No backend, account, analytics, or upload function. Camera/microphone permissions are requested when needed. Uninstalling deletes local data, so back up family cards first. A backup file is not encrypted and contains the photos and recordings: keep it private. Backup files hold family cards only, not the day plan, saved sentences or hidden cards. Caregiver-defined semantic relationships are future work.

## Credits

- Most card pictures are [Twemoji](https://github.com/jdecked/twemoji) graphics, CC-BY 4.0, in `assets/emoji/`.
- Pictures for pain and for some steps are [Mulberry Symbols](https://mulberrysymbols.org), CC BY-SA 4.0, converted from SVG to PNG, in `assets/mulberry/`.
- The icons in the bottom bar are [Material icons](https://github.com/google/material-design-icons), Apache-2.0, in `assets/icons/`.
- Built-in words are spoken by an AI voice made with [VoxCPM2](https://huggingface.co/openbmb/VoxCPM2), Apache-2.0, in `assets/voice/`. It is not a recording of a real person.

## License

Open source under the [MIT License](LICENSE). You may use, change and share this code, including commercially. Keep the copyright notice from `LICENSE`, which names this repository: https://github.com/vachnet/autistic-communication-app

The pictures are not covered by MIT. Twemoji keeps CC-BY 4.0, so credit it if you reuse it. Mulberry Symbols keep CC BY-SA 4.0, so credit them and share changed versions of those pictures under the same license.
