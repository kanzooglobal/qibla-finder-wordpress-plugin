=== Live Qibla Finder ===
Contributors: kanzooglobal
Tags: qibla, compass, kaaba, block, islamic
Requires at least: 6.0
Tested up to: 7.1
Requires PHP: 8.0
Stable tag: 1.3.0
License: GPLv2 or later
License URI: https://www.gnu.org/licenses/gpl-2.0.html

Live Qibla compass by Kanzoo Global. Finds the direction of the Kaaba from the visitor's location using GPS and the phone's compass.

== Description ==

Live Qibla Finder does one thing: it shows visitors the direction of the Kaaba.

1. The visitor taps **Find My Qibla**.
2. The browser asks for location permission (GPS).
3. The Qibla direction is calculated in the visitor's browser (great-circle bearing to the Kaaba, 21.4225 N, 39.8262 E).
4. On phones with a compass, a live compass starts. The visitor holds the phone flat and follows the guidance ("Turn 12° right") until **You are facing Qibla** appears.
5. If GPS fails, the visitor can type a city. If there is no live compass, the Qibla bearing is shown with instructions for using the phone's own compass app.

Features:

* GPS first, with a built-in list of 322 cities (mostly US and Canada, plus major world cities) as a manual fallback. It understands common names and abbreviations ("NYC", "LA", "Mecca", "Portland, Oregon", "London, England"). Visitors can also type coordinates such as `40.71, -74.01` or `40.71N 74.01W`.
* If GPS is slow, an "Enter a city instead" button appears after 5 seconds.
* Optional OpenStreetMap Nominatim lookup for places not in the list. Disabled by default.
* Live compass on iPhone (Safari, Chrome) and Android (Chrome, Samsung Internet, Firefox).
* Magnetic declination correction using the World Magnetic Model 2025, calculated in the browser. Phone compasses point to magnetic north; the Qibla bearing is measured from true north. In parts of the US the difference is more than 15°.
* Clear aligned state, calibration guidance, and a fallback when no compass is available.
* Anonymous aggregate statistics for administrators.
* Accessible: keyboard operable, screen-reader announcements, visible focus, reduced-motion support, and status is never shown by colour alone.
* **Qibla Finder block** for the block editor (search "qibla" in the inserter), with a live preview and options for the title. The `[qibla_finder]` shortcode works everywhere else (Classic Editor, Elementor, widgets, theme templates).
* Translated into Arabic, Bengali, French, Indonesian, Malay, Turkish and Urdu, including the block editor. Arabic and Urdu sites display right to left.
* Warm, neutral design that fits most themes. Every colour is a CSS custom property (`--kzqf-*`) you can override from your theme.

Not included: prayer times, Hijri calendar, Quran, duas, maps, mosque finder or user accounts.

== Installation ==

1. Back up the site.
2. In WordPress go to **Plugins › Add New › Upload Plugin**, choose the plugin zip (`kanzoo-live-qibla-finder-1.3.0.zip`), then click **Install Now** and **Activate**.
3. Create a page (for example "Qibla Finder") and add the finder:

   * Block editor: add the **Qibla Finder** block (type "qibla" in the block inserter).
   * Anywhere else, use the shortcode:

    [qibla_finder]

   * Classic Editor: paste the shortcode into the content.
   * Elementor: drag the **Shortcode** widget onto the page and paste the shortcode.
   * Theme template files: `<?php echo do_shortcode( '[qibla_finder]' ); ?>`
4. Optional: review **Settings › Qibla Finder**.
5. Publish, then test on a real phone. The site must use **HTTPS**: browsers only allow location and compass access on secure pages.

CSS and JavaScript load only on pages that display the finder. A page can show more than one finder.

= Block and shortcode options =

* **Title**: replaces the default "Qibla Finder" heading. Block: *Heading › Title*. Shortcode: `[qibla_finder title="Find the Qibla"]`.
* **Show title and introduction**: turn off when the page already has its own heading. Block: *Heading › Show title and introduction*. Shortcode: `[qibla_finder header="no"]`.

Pasting a `[qibla_finder]` shortcode into the block editor creates the block automatically, and an existing Shortcode block containing it can be converted with *Transform to › Qibla Finder*.

= Upgrading from 1.0.x =

Versions 1.0.0–1.0.2 were installed in the folder `shariah-live-qibla-finder`. Version 1.1.0 is installed as a separate plugin (`kanzoo-live-qibla-finder`); on first run it copies the old settings and statistics. Install and activate 1.1.0, then deactivate and delete the old copy (a notice reminds you while both are active). The `[qibla_finder]` shortcode is unchanged, so pages need no edits. If you used the `slqf_heading_reference` filter, rename it to `kzqf_heading_reference`.

== Configuration ==

**Settings › Qibla Finder**

* **Kaaba latitude / longitude**: default 21.4225, 39.8262. Do not change unless you have a reason to.
* **Alignment tolerance**: default 5°. "You are facing Qibla" shows within ± this value and stays until the phone is 2° further away, so the message doesn't flicker.
* **Show current heading / Show Qibla bearing / Show calibration guidance**: display options.
* **OpenStreetMap place search**: off by default (see Privacy).
* **Anonymous analytics**: on by default.
* **Analytics retention (days)**: default 90. Older daily counts are deleted automatically once a day.

The same page shows the statistics cards (last 30 days, last 7 days, all retained data), device and browser breakdowns, and a **Reset statistics** button.

Developer filter: `kzqf_heading_reference` sets whether each browser heading source reports magnetic or true north. The default is `array( 'ios' => 'magnetic', 'absolute' => 'magnetic' )`. Change it only if physical-device testing shows a platform already reports true north. Declination is added only to sources marked `magnetic`, so it is never applied twice.

= Languages =

The plugin includes translations for Arabic (`ar`), Bengali (`bn_BD`), French (`fr_FR`), Indonesian (`id_ID`), Malay (`ms_MY`), Turkish (`tr_TR`) and Urdu (`ur`). The finder uses the site language (**Settings › General › Site Language**), or the user's own language in the admin and block editor. Right-to-left layout for Arabic and Urdu comes from WordPress, which installs its own language pack when you choose the site language.

To change a translation, edit `languages/kanzoo-live-qibla-finder-{locale}.po` (for example with Poedit or Loco Translate), then compile it as described in the repository README. Translations in `wp-content/languages/plugins/` take priority over the bundled ones.

== Privacy ==

Suggested privacy-policy text: "Our Qibla Finder uses your location only to calculate the Qibla direction in your browser. It does not require an account and does not store your precise location."

* Location and compass readings are used only in the visitor's browser. They are never sent to this website and never stored.
* No cookies, accounts, fingerprinting or visitor profiles.
* Analytics: the browser sends only an event name (for example `tool_start`), at most once per event per page view. The server adds 1 to a daily counter. Stored columns: date, metric name and count. No IP address, user ID, user-agent string, coordinates or headings are stored. For "tool start" the server derives a coarse device type (mobile, tablet or desktop) and browser family from the request, counts those too, then discards the user agent.
* The analytics endpoint (`POST /wp-json/kzqf/v1/event`) is public by design. It accepts only a fixed list of six event names, rejects requests sent from other websites' pages, and caps each counter per day to limit abuse. It sets no cookies and needs no nonce, so it keeps working with page caching.
* OpenStreetMap Nominatim (only if enabled): when a visitor types a place that is not in the built-in list and submits it, the visitor's browser sends the typed text to `nominatim.openstreetmap.org` (operated by the OpenStreetMap Foundation; see https://osmfoundation.org/wiki/Privacy_Policy). Requests are made only on submit (never while typing), at most one per 1.1 seconds, without cookies. Results are not cached or stored. Attribution "© OpenStreetMap contributors" is shown under the form. For high-traffic sites, review the Nominatim usage policy: https://operations.osmfoundation.org/policies/nominatim/
* Uninstalling the plugin deletes its settings and statistics.

== Browser support ==

* iPhone, Safari and Chrome (iOS 13+): live compass via `webkitCompassHeading`. iOS asks for "Motion & Orientation Access" when the visitor taps Find My Qibla. If iOS rejects that first request, an **Enable live compass** button appears for a second tap.
* Android, Chrome, Samsung Internet and Edge: live compass via `deviceorientationabsolute`.
* Android, Firefox: live compass via absolute `deviceorientation` where the device provides it.
* Desktop and laptop browsers: an "Open on your mobile phone" message is shown, with a **Calculate the direction for a city instead** button that gives the Qibla bearing and compass instructions. No location or sensor permission is ever requested on desktop. Phones and tablets (including iPads and Android "Desktop site" mode) get the normal finder.
* Phones or tablets without a working compass: the Qibla bearing is shown with instructions (fallback). After 3 seconds without compass readings the finder tells the visitor what to try; after 10 seconds it shows the fallback but keeps listening, and switches to the live compass if readings arrive later.
* Apps' built-in browsers (Facebook, Instagram, TikTok and others) often block the compass. The fallback then suggests opening the page in Safari or Chrome.
* Location and compass need HTTPS (or `localhost`).

== Accuracy and known limitations ==

* Phone compasses are approximate and are affected by metal, magnets, cases and electronics. The plugin shows calibration guidance when readings are unstable, but it cannot calibrate the sensor and does not claim 100% accuracy.
* The live compass assumes the phone is held flat. A hint appears when it is tilted more than 45°. Portrait use is recommended; screen rotation is compensated, but landscape behaviour should be confirmed on physical devices.
* Heading conventions were implemented from browser documentation and verified in simulated tests only. They **must** be confirmed on physical iPhone and Android devices (see the checklist below). If a platform turns out to report true north, use the `kzqf_heading_reference` filter rather than editing code.
* The World Magnetic Model 2025 is valid from 2025.0 to 2030.0. Accuracy degrades slowly after 2030; update the coefficients in `assets/js/compass.js` when NOAA publishes WMM2030. From 2030 the plugin shows an admin notice as a reminder.
* Very close to the Kaaba (under 1 km) a compass direction is not meaningful. The finder shows a note.
* The built-in city list covers major cities. Smaller places need GPS, typed coordinates, or the optional Nominatim search.
* Statistics are counts per page view, not unique people.

== Real-device testing checklist ==

Test on an HTTPS staging site. Use a location whose true Qibla you know (for example from a local mosque) and a second compass for comparison.

Devices: iPhone Safari · iPhone Chrome · Android Chrome (Google Pixel) · Samsung Galaxy, Samsung Internet and Chrome · another Android device · desktop Chrome, Edge and Firefox.

Location
[ ] Tap Find My Qibla → location prompt appears (never on page load).
[ ] Allow → correct Qibla bearing (US: roughly 20–60°; New York ≈ 58°, Chicago ≈ 49°, Los Angeles ≈ 24°).
[ ] Deny → manual city form with an explanation; "Try GPS again" works after re-enabling location in browser settings.
[ ] Location services off / airplane mode → timeout or unavailable message → manual form.
[ ] Slow GPS (indoors): "Enter a city instead" appears after about 5 seconds and opens the manual form.
[ ] Manual: "Chicago", "chicago, il", "London, ON", "NYC", "Portland, Oregon", "40.71, -74.01" give results; an unknown place shows an error.
[ ] Nominatim enabled: unknown place resolves; attribution visible; fast repeated submits don't send more than 1 request per second (browser dev tools › Network).

Compass
[ ] iPhone: Motion & Orientation prompt appears; Allow → live compass. Deny → fallback with true and magnetic bearings.
[ ] Android: live compass starts without a prompt.
[ ] **Direction check:** turn until "You are facing Qibla". The top of the phone must point to the known Qibla direction, and agree within a few degrees with the phone's compass app set to True North at the shown Qibla value.
[ ] **Declination check (important):** in a high-declination area (for example the US West Coast or the Northeast), "facing Qibla" must agree with a true-north compass, not differ by about 10–15°. If it differs by the declination amount, report which platform; the fix is the `kzqf_heading_reference` filter.
[ ] Turn guidance: "Turn X° right" when the Qibla is clockwise, "Turn X° left" when counter-clockwise.
[ ] Slow and fast rotation: dial moves smoothly; crossing north (359° → 0°) never spins the long way round.
[ ] Alignment achieved and lost: message, green ring and (Android) short vibration; no flicker at the edge.
[ ] Tilt the phone upright → "Hold your phone flat" hint.
[ ] Landscape: rotate the phone → heading still correct, or the portrait hint shows. Record the result per device.
[ ] Near a laptop or magnet → "readings look unstable" hint and calibration tips open.
[ ] Switch tabs or lock the screen, then return → compass resumes; no duplicated listeners (heading isn't jittery).
[ ] First visit on iPhone (clear Safari website data first): the motion prompt appears first, then the location prompt, never both at once.
[ ] Open the page from a Facebook or Instagram post: either the compass works, or the fallback suggests Safari or Chrome.
[ ] Tap a link away from the live compass, then press Back → compass resumes (not frozen).
[ ] Refresh the page → returns to the start screen; no prompts until tap.
[ ] Desktop/laptop (Chrome, Edge, Safari, Firefox): the "Open on your mobile phone" message shows; no location prompt. "Calculate the direction for a city instead" gives the bearing for a typed city. A phone in browser responsive/device mode shows the normal finder.

General
[ ] Page looks native to the site (fonts, colours, buttons); no theme CSS conflicts.
[ ] Keyboard only: all buttons and the form reachable, visible focus.
[ ] Screen reader (VoiceOver or TalkBack): status changes are announced.
[ ] OS "Reduce motion" on: no spinner animation; compass still updates.
[ ] Elementor: works in a Shortcode widget, in the editor preview and on the live page.
[ ] Block editor: the Qibla Finder block appears when searching "qibla", shows a preview, and the title options apply on the live page. Pasting `[qibla_finder]` creates the block.
[ ] Languages: with the site language set to Arabic and to another included language, the finder, settings page and block show translated text; Arabic reads right to left.
[ ] Only pages with the shortcode load `qibla-finder.css` / `qibla-finder.js` (check page source).
[ ] Settings › Qibla Finder: counters increase after a test run; Reset statistics works; settings save and validate.
[ ] No location data appears anywhere in WordPress admin or the database (`wp_kzqf_stats` only has date, metric and count).

== Frequently Asked Questions ==

= Why does my computer ask me to open the page on a phone? =
Computers have no compass sensor, so the live compass only works on phones and tablets. On a computer, use **Calculate the direction for a city instead** to get the Qibla bearing for use with a compass.

= Can I put the finder on more than one page, or twice on one page? =
Yes. Each `[qibla_finder]` shortcode renders its own independent finder.

= The compass sometimes does not start. What can I check? =
* The page must open with `https://`. Browsers send no compass readings to `http://` pages; the finder says so when this happens.
* Pages opened inside Facebook, Instagram, TikTok and similar apps often cannot use the compass. Open the page in Safari or Chrome.
* iPhone: tap **Allow** when asked for "Motion & Orientation Access". If it was denied, close Safari completely and open the page again.
* Android Chrome: **Settings › Site settings › Motion sensors** must be allowed for the site.
* A compass that needs calibrating can take a few seconds to report a direction. The finder keeps waiting and asks the visitor to move the phone in a figure-8 motion.
* Performance plugins that delay JavaScript until the first tap can make the first tap do nothing. The finder excludes its scripts from WP Rocket, LiteSpeed Cache and Perfmatters automatically; for other plugins, exclude `kanzoo-live-qibla-finder/assets/js/` from delayed JavaScript.

= How do I see what the compass is doing on a particular phone? =
Add `?kzqf-debug=1` to the page address (or `&kzqf-debug=1` if it already has a `?`) and open it on that phone. A diagnostics box appears under the finder with the browser, permissions, the sensor events received and the last raw values. Take a screenshot of it when reporting a problem. It shows no location coordinates.

= The compass seems wrong. =
Move away from metal and electronics, remove magnetic cases, hold the phone flat and move it in a figure-8 a few times. Confirm with a second compass or a known Qibla direction.

= Why is the "magnetic" number different from the Qibla bearing? =
Magnetic north and true north differ by the local magnetic declination. Use the magnetic number with a magnetic compass, or set your compass app to True North and use the Qibla bearing.

== Changelog ==

= 1.3.0 =
* Fix: a compass that was slow to send its first reading (a cold sensor, or an iPhone compass that needed calibrating) was given up on after 3 seconds and never recovered. The finder now explains what to do while waiting, shows the fallback only after 10 seconds, and still switches to the live compass if readings arrive later.
* Fix: the live compass reconnects to the sensor if readings stop while it is running.
* Fix: listens to both kinds of orientation events, so browsers that send compass headings on the other event type also work.
* Fix: on a first visit, iPhone no longer shows the motion and location prompts at the same time: motion access is asked first.
* Fix: a motion permission request that never answers (seen in some in-app browsers) no longer leaves the spinner up; the "Enable live compass" button appears.
* New: clear messages when the page is not on HTTPS and when it is open inside another app's browser.
* New: diagnostics with `?kzqf-debug=1` for troubleshooting on a specific phone.
* New: the finder's scripts are excluded from "delay JavaScript" in WP Rocket, LiteSpeed Cache and Perfmatters, so the first tap always works.

= 1.2.1 =
* The Plugins screen no longer links the author name or shows a "Visit plugin site" link.

= 1.2.0 =
* New: **Qibla Finder block** for the block editor, with a live preview, title options and automatic conversion of pasted or existing `[qibla_finder]` shortcodes.
* New: shortcode options `title="..."` and `header="no"`.
* New: translations for Arabic, Bengali, French, Indonesian, Malay, Turkish and Urdu (front end, settings page and block editor).
* The finder is now a labelled page region for screen readers, also when its heading is hidden.

= 1.1.0 =
* Rebranded as a Kanzoo Global product. New plugin folder and text domain `kanzoo-live-qibla-finder`; settings and statistics from 1.0.x are copied automatically. See "Upgrading from 1.0.x".
* Fix: after leaving the page and pressing Back, the live compass resumed instead of staying frozen on the old heading.
* Fix: the finder no longer stops working if a server or optimization plugin serves its JavaScript with a non-UTF-8 character set.
* Fix: the finder is no longer replaced by an HTML comment when another plugin or the theme renders the page content earlier in the same request. Multiple finders per page are now allowed.
* New: desktop visitors can calculate the Qibla direction for a city.
* New: "Enter a city instead" while GPS is slow; GPS now gives up after 20 seconds instead of 35.
* Improved city search: common names and abbreviations (NYC, LA, Mecca, Medina, Bombay…), full state and country names ("Portland, Oregon", "London, England"), whole-word matching (so "Windsor, CA" no longer finds Windsor, Ontario), and larger cities first for ambiguous names.
* Improved coordinate input: N/S/E/W letters and decimal commas ("40,71 -74,01"). A lone "40,71" is no longer read as 40°, 71°.
* Clearer message when motion access is denied on iPhone.
* One less database query per page load.

= 1.0.2 =
* New: on desktop and laptop computers the finder shows an "Open on your mobile phone" message instead of the compass, and never requests location or sensor permissions. Detection runs in the browser (safe with page caching); phones and tablets, including iPads and Android "Desktop site" mode, keep the normal Qibla Finder.

= 1.0.1 =
* Fix: the compass no longer moves up or down while rotating. The "You are facing Qibla" badge now keeps its space, and the dial rotates strictly around its centre even if the theme sets CSS transform-origin, transform-box or transitions on SVG elements.

= 1.0.0 =
* Initial release: GPS and manual location, local Qibla calculation, live compass for iOS and Android, WMM2025 declination correction, fallback and calibration guidance, admin settings, anonymous aggregate analytics, shortcode with Elementor support.

== Upgrade Notice ==

= 1.3.0 =
Makes the live compass start reliably on phones whose compass is slow to report, and adds troubleshooting help.

= 1.2.1 =
Removes the external links from the plugin's entry on the Plugins screen.

= 1.2.0 =
Adds the Qibla Finder block and seven translations. Existing shortcodes keep working.

= 1.1.0 =
Installs as a new plugin folder (kanzoo-live-qibla-finder) and copies your settings and statistics. Delete the old 1.0.x copy afterwards.

= 1.0.2 =
Desktop and laptop visitors now see an "Open on your mobile phone" message.

= 1.0.1 =
Fixes compass movement while rotating.

= 1.0.0 =
Initial release.
