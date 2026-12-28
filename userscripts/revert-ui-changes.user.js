// ==UserScript==
// @name           Revert the new ui changes
// @namespace      https://github.com/sapondanaisriwan/AdashimaaTube
// @match          https://www.youtube.com/*
// @grant          none
// @version        1.2.0
// @author         sapondanaisriwan
// @description    Revert the new ui changes.
// @license        MIT
// @icon           https://i.imgur.com/I9uDrsq.png
// @run-at         document-start
// @homepageURL    https://github.com/jaloji/FixYTube
// @downloadURL    https://github.com/jaloji/FixYTube/raw/master/userscripts/revert-ui-changes.user.js
// @updateURL      https://github.com/jaloji/FixYTube/raw/master/userscripts/revert-ui-changes.user.js
// @supportURL     https://github.com/jaloji/FixYTube/issues
// ==/UserScript==

/*
If you want to submit a bug or request a feature please report via github issue. Since I receive so many emails, I can't reply to them all.
Contact: sapondanaisriwan@gmail.com
Support me: https://ko-fi.com/sapondanaisriwan
Support me: https://ko-fi.com/sapondanaisriwan
Support me: https://ko-fi.com/sapondanaisriwan
Support me: https://ko-fi.com/sapondanaisriwan
Support me: https://ko-fi.com/sapondanaisriwan
*/

// Enable strict mode to catch common coding mistakes
"use strict";

// Flags to override in yt.config_.EXPERIMENT_FLAGS.
// Checked on 2026-12-28 with client 2.20261222.
const flagsToAssign = {
  // October 2026 watch page: comments and description in a right-hand panel,
  // icon rail on the far right, recommendations in a grid under the player.
  web_watch_fixed_default_panels: false,
  web_watch_split_scroll: false,
  web_side_rail_dismissible_panels: false,
  web_fixed_panel_watch_next_grid_swap: false,
  web_live_chat_panel_watch_next_grid_swap: false,
  enable_web_side_rail: false,
  web_side_rail_dismissible_watch_next: false,
  web_side_rail_with_border: false,
  web_side_rail_hide_below_player_description: false,
  web_side_rail_hide_youchat_action_button: false,
  web_hide_watch_next_chip_bar: false,
  web_enable_top_right_watch_metadata: false,
  web_enable_single_line_title_metadata: false,
  web_enable_sd_ep_open_on_title_click: false,

  // Older version of the same test (2024)
  kevlar_watch_grid: false,
  kevlar_watch_grid_hide_chips: false,
  kevlar_watch_comments_panel_button: false,

  // Large thumbnails in the sidebar
  web_watch_hero_list: false,
  web_watch_compact_thumbnail_width_string: "168px",

  // Threaded comments
  web_delhi_comment_threads: false,

  // fix the old description data is missing
  kevlar_watch_metadata_refresh_no_old_secondary_data: false,

  // Like / subscribe animations
  web_animated_actions: false,

  // fix the full screen icon overlapse: https://i.imgur.com/ZGZZVeW.png
  kevlar_set_internal_player_size: false,
};

// Flags of the player, which has its own list written as a query string:
// flat control bar instead of the floating pills of late 2025.
const playerFlagsToAssign = {
  delhi_modern_web_player: "false",
  delhi_modern_web_player_icons: "false",
  delhi_modern_web_player_horizontal_volume_controls: "false",
  delhi_modern_web_player_lhs_volume_controls: "false",
  delhi_fast_follow_autonav_toggle: "false",
};

const updatePlayerFlags = () => {
  const players = window.yt?.config_?.WEB_PLAYER_CONTEXT_CONFIGS;
  for (const player of Object.values(players || {})) {
    if (!player?.serializedExperimentFlags?.includes("delhi_modern_web_player=true")) continue;
    const flags = new URLSearchParams(player.serializedExperimentFlags);
    for (const [name, value] of Object.entries(playerFlagsToAssign)) flags.set(name, value);
    player.serializedExperimentFlags = flags.toString();
  }
};

// The flags must be set before YouTube's app starts, and YouTube may replace
// the whole EXPERIMENT_FLAGS object while the page loads.
const updateFlags = () => {
  const expFlags = window.yt?.config_?.EXPERIMENT_FLAGS;
  if (expFlags) Object.assign(expFlags, flagsToAssign);
};

// The icon rail does not depend on a flag: the server sends it with the video
// data, and YouTube hides the description below the player when it is there.
const removeSideRail = (response) => {
  const watchNext = response?.contents?.twoColumnWatchNextResults;
  if (watchNext?.fixedSideMenu) delete watchNext.fixedSideMenu;
};

// Same thing on a page that is already displayed, for when the userscript
// manager starts this script too late.
const restoreWatchPage = () => {
  const watchPage = document.querySelector("ytd-watch-flexy");
  if (!watchPage) return;
  if (watchPage.fixedSideMenu) watchPage.fixedSideMenu = undefined;
  if (watchPage.fixedDefaultPanels) watchPage.fixedDefaultPanels = false;
  if (watchPage.splitScroll) watchPage.splitScroll = false;
};

const updatePage = () => {
  updateFlags();
  updatePlayerFlags();
  removeSideRail(window.ytInitialData);
};

const mutationObserver = new MutationObserver(updatePage);
mutationObserver.observe(document, { subtree: true, childList: true });

// Nothing replaces the flags once the page is loaded: stop observing, so that
// scrolling and navigation cost nothing.
const onLoad = () => {
  updatePage();
  restoreWatchPage();
  mutationObserver.disconnect();
};
if (document.readyState === "complete") onLoad();
else window.addEventListener("load", onLoad);

document.addEventListener("yt-navigate-finish", restoreWatchPage);

// Next videos opened without reloading the page
window.addEventListener(
  "yt-page-data-fetched",
  (event) => removeSideRail(event.detail?.pageData?.response),
  true
);

// "3.3M views • 11 months ago" instead of "3.3M • 11mo ago" on video cards.
// YouTube keeps the long text for screen readers ("3.3 million views"): the
// style displays it, and this only shortens its number. English and French.
const shortNumbers = [
  [/\s*\bthousand\b/, "K"],
  [/\s*\bmillion\b(?= (?:views|subscribers|watching))/, "M"],
  [/\s*\bbillion\b(?= (?:views|subscribers|watching))/, "B"],
  [/\bmille\b/, "k"],
  [/\bmillions?\b(?= d)/, "M"],
  [/\bmilliards?\b(?= d)/, "Md"],
];

const shortenLabel = (label) =>
  shortNumbers.reduce((text, [word, letter]) => text.replace(word, letter), label);

const dateFormats = {
  fr: /^(.* )?il y a (\d+)\s*(a|m\.|sem\.|j|h|min|s)$/,
  en: /^(.* )?(\d+)\s*(y|mo|w|d|h|min|m|s) ago$/,
};

const dateUnits = {
  fr: { a: "year", "m.": "month", "sem.": "week", j: "day", h: "hour", min: "minute", s: "second" },
  en: { y: "year", mo: "month", w: "week", d: "day", h: "hour", min: "minute", m: "minute", s: "second" },
};

const expandDate = (text) => {
  const lang = document.documentElement.lang.slice(0, 2);
  const match = dateFormats[lang]?.exec(text.trim().replace(/\s+/g, " "));
  if (!match) return text;
  return (match[1] || "") + new Intl.RelativeTimeFormat(lang).format(-match[2], dateUnits[lang][match[3]]);
};

const cardLabels =
  ".ytContentMetadataViewModelMetadataText[aria-label]";
const oldCards =
  "ytd-video-renderer, ytd-rich-grid-media, ytd-grid-video-renderer, ytd-compact-video-renderer, ytd-playlist-video-renderer";

const restoreCardText = () => {
  for (const item of document.querySelectorAll(cardLabels)) {
    const label = item.getAttribute("aria-label");
    const text = shortenLabel(label);
    if (text !== label) item.setAttribute("aria-label", text);
  }

  // Search results still use the old cards, which have no such label
  for (const item of document.querySelectorAll("#metadata-line > .inline-metadata-item")) {
    const node = item.firstChild;
    if (!node || node.nodeType !== Node.TEXT_NODE) continue;
    const views = item.closest(oldCards)?.data?.shortViewCountText;
    const label = views?.accessibility?.accessibilityData?.label;
    const text =
      label && node.nodeValue === views.simpleText
        ? shortenLabel(label)
        : expandDate(node.nodeValue);
    if (text !== node.nodeValue) node.nodeValue = text;
  }
};

// At most one pass every 200 ms, and only when the page content changes
let cardTimer = 0;
const scheduleCardText = () => {
  if (cardTimer) return;
  cardTimer = setTimeout(() => {
    cardTimer = 0;
    restoreCardText();
  }, 200);
};

const observeCards = () => {
  const app = document.querySelector("ytd-app") || document.body;
  new MutationObserver(scheduleCardText).observe(app, {
    subtree: true,
    childList: true,
    characterData: true,
    attributes: true,
    attributeFilter: ["aria-label"],
  });
  scheduleCardText();
};
if (document.readyState === "complete") observeCards();
else window.addEventListener("load", observeCards);
