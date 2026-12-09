# Put Mizan on your phone: a picture guide for each browser (paused)

Planned, researched and started on 9 Dec 2026, then paused. None of it is on
master yet: the work in progress was not merged, so start again from master
with the notes below.

## The look

The owner's mock-ups set the style. Copy their layout, not their pixels:

- a big dark-green numbered circle above each phone, with the phones side by
  side (wrapping on narrow screens);
- a thick red ring around exactly the thing to tap;
- menus and share sheets drawn in full, with real text in all 8 languages;
- a bold green label with the browser's name.

Never show:

- "mizan.org": not our address. Use window.location.host, or no host.
- A leaf icon: Mizan's icon is src/app/icon.svg.
- A made-up page: use real screenshots of Mizan.
- Text baked into an image.
- Browser logos: they are the makers' trademarks.

The page picks the visitor's browser by itself and opens on its guide, with
a row of browser names to switch.

## Install steps for each browser (December 2026)

How checked: the wording comes from search results for the official help pages,
plus news sites, because the help pages themselves could not be opened. None of it
was tried on a real phone, so try each one on a phone before drawing it.

### Safari, iPhone and iPad
- iOS 26, compact layout (the default): tap ••• (Page Menu, bottom right) > Share >
  scroll down > Add to Home Screen > leave "Open as Web App" on > Add (top right).
  Apple's wording: "Tap the Page Menu button, then tap Share. If your Tabs layout is
  Bottom or Top, tap the Share button. Scroll down the list of options, then tap Add to
  Home Screen. If you don't see Add to Home Screen, you can add it: scroll to the bottom
  of the list, tap Edit Actions, then tap Add to Home Screen."
  - https://support.apple.com/guide/iphone/bookmark-a-website-iph42ab2f3a7/ios
  - https://support.apple.com/guide/iphone/change-the-layout-ipha9ffea1a3/ios
  - https://9to5mac.com/2025/09/15/iphone-ios-26-safari-new-compact-design/
  - https://www.macrumors.com/guide/ios-26-safari-features/
- iOS 27 (September 2026): news reports say ••• gives way to a Tabs button on the right,
  and a Page menu (≡) sits at the left end of the address bar, with Share near its top.
  After that the same: Share > Add to Home Screen > Add. NOT confirmed by Apple's guide.
  - https://www.cultofmac.com/news/safari-features-ios-27
  - https://tech.yahoo.com/ai/apple-intelligence/articles/8-features-safari-ios-27-130034206.html
- iOS 18 and earlier, or the Bottom/Top tab layout: the Share button is in the toolbar:
  Share > Add to Home Screen > Add.
- A "View More" button before Add to Home Screen in the iOS 26/27 share sheet is
  reported by third parties only.

### Chrome, iPhone
Share (right end of the address bar) > Add to Home Screen > Add.
- https://support.google.com/chrome/answer/15085120?hl=en&co=GENIE.Platform%3DiOS
- https://support.google.com/chrome/answer/9658361?hl=en&co=GENIE.Platform%3DiOS

### Chrome, Android
⋮ (More, top right) > "Install and create shortcut" > Install (web app) or Create
shortcut. The menu item was renamed in Chrome 150 (July 2026). Before that it was
"Add to home screen", and some installable sites showed "Install app". The rollout was
uneven, so people may still see either label. The user's picture shows the old label.
- https://support.google.com/chrome/answer/9658361?hl=en&co=GENIE.Platform%3DAndroid
- https://support.google.com/chrome/answer/15085120?hl=en&co=GENIE.Platform%3DAndroid
- https://support.google.com/chrome/thread/456348210/missing-add-to-home-screen-in-drop-down-menu?hl=en
- https://nokiapoweruser.com/chrome-150-android-menu-redesign-back-button-site-controls/
- https://www.squaredtech.co/chrome-150-for-android-gets-a-new-dedicated-back-button

### Samsung Internet
☰ (Menu, bottom right) > Add page to > Home screen > Add. Installable sites may also
show an install icon in the address bar. On newer Galaxy phones (One UI 8, 2026) the
app is called "Samsung Browser"; how widely the rename applies is not confirmed.
- https://www.samsung.com/us/support/answer/ANS10002367
- https://www.sammyfans.com/2026/03/06/samsung-simplifies-its-internet-browser-name-on-new-galaxy-phones/
- https://www.androidauthority.com/samsung-browser-name-change-3647138/

### Edge, Android
Menu (••• at the bottom; some versions show ≡) > Add to phone > Install (web app) or Add.
"Add to phone" replaced "Add to Home screen" around Edge 129. Not confirmed on
support.microsoft.com itself.
- https://learn.microsoft.com/en-us/answers/questions/2396070/edge-on-android-add-to-phone
- https://mspoweruser.com/edge-on-android-will-soon-let-you-install-a-pwa-or-create-shortcuts-for-supported-sites/
- https://browserhow.com/how-to-add-link-on-home-screen-with-edge-android/

### Firefox, Android
⋮ (top right with the default top toolbar; since Firefox 141 the menu opens as a bottom
sheet) > Add to Home screen (installable sites may say "Install") > Add (or "Add
automatically"). The exact label after the 141 menu redesign is not confirmed.
- https://support.mozilla.org/en-US/kb/add-web-page-shortcuts-your-home-screen
- https://support.mozilla.org/en-US/kb/use-web-apps-firefox-android
- https://support.mozilla.org/en-US/kb/explore-firefox-android-menu

### Computer (Chrome or Edge)
- Chrome: install icon at the right end of the address bar > Install. Or ⋮ > Cast, save,
  and share > Install page as app.
  https://support.google.com/chrome/answer/9658361 (Computer tab)
- Edge: "App available" icon in the address bar > Install. Or … > More tools > Apps >
  Install this site as an app.
  https://support.microsoft.com/en-us/edge/install-manage-or-uninstall-apps-in-microsoft-edge

### In-app browsers (WhatsApp, Instagram, Facebook)
Open the page in the phone's real browser first (⋮ or ••• > Open in browser / Open in
Safari / Open in Chrome), then follow that browser's steps.
- https://openpwa.net/reference/platforms/in-app-browsers/

### Translations of menu wording
Not checked against phones set to Arabic, Indonesian, Malay, Turkish or French. The
existing ur and bn text quotes the English button names. I planned to keep the menu
labels in the ur and bn pictures in English to match. Flag this choice if kept.

## What had been started

These were in progress and are not on master. Rebuild them:

- Browser detection in src/lib/device.ts: detectBrowser(nav) returns which guide
  (safari, ios-chrome, chrome, samsung, edge, firefox or computer), which device,
  whether this is an in-app browser, and which Safari menu this iOS has.
  - An inline script then marks <html> with data-phone-guide, so the right guide
    shows from the first paint.
  - Keep describeDevice and Platform, or update their users:
    src/components/CalendarButton.tsx uses them, and so do InstallHint and
    PhoneInstall.
- scripts/phone-screenshots.mjs: real Playwright screenshots of the home page in
  each language, at phone size (390x844 @2x) and wide (1280x800). It writes WebP
  files to public/phone/{home,wide}-{locale}.webp.

## What's left

1. PhonePictures.tsx: phone frame. Page area = <image href="/phone/home-{locale}.webp">
   (real screenshot). Draw the browser's bars, menus and sheets on top, with the red ring
   and a code comment saying the browser parts are drawn. Use the real Mizan icon in the
   Add to Home Screen and Add steps. The AppIcon copy is missing the brass circle
   (cx 256, cy 138, r 13). Keep the MizanIcon export (KitSlide.tsx uses it) and
   HomeScreenPicture. Mirror the browser layout for Arabic.
   Order of priority: Safari, Chrome iPhone, Chrome Android, Samsung Internet, Edge
   Android. Firefox and computer can be numbered text steps.
2. PhoneInstall.tsx: "Not your browser? Pick yours" row of browser-name buttons
   (aria-pressed). Number circles, green browser label, guides shown by
   html[data-phone-guide]. Keep the beforeinstallprompt button, in-app note, installed
   state, QR card for computers, "Helping someone else?", WhatsApp share and the track()
   calls.
3. PhoneView.tsx: <script dangerouslySetInnerHTML={{ __html: BROWSER_SCRIPT }} /> before
   the guides. Widen <main> for the side-by-side phones.
4. Message files, all 8, phone section only: drop whichPhone, iphone, android,
   stepLabel, iphoneSteps, iphoneNote, androidSteps and androidNote. Add the picker text,
   browser names, step text and menu labels.
5. e2e/phone.spec.ts rewrite. Its Arabic test checks svg.-scale-x-100, which will go.
   Cover: Android Chrome UA opens Chrome's guide, iPhone Safari UA opens Safari's,
   picking another browser works, a non-English page, in-app browser, computer QR, and
   the install button. e2e/a11y.spec.ts already covers /phone and /ar/phone.
6. README.md: the /phone description (around lines 123-128) and "### On your phone"
   (around lines 493-498).
7. Run tsc, eslint, vitest, a build and the Playwright suite, then take screenshots to check by eye.
