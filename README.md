# Autocomplete: free-text Enter → search page

The smallest working setup where typing in the search box and pressing Enter
goes to the search page, while a highlighted suggestion still goes to its own
URL.

**Live demo:** <https://haroen.me/autocomplete-submit-example/>
(mirrored on <https://haroenv.github.io/autocomplete-submit-example/>)

Type `phone`, press Enter (no arrow keys — this is about free text), and the
page navigates to `?page=search&query=phone` and renders the results.

## Run it locally

No install, no build step: the imports resolve through the
[import map](./index.html) to the published packages. You only need a static
server, because browsers load module scripts over HTTP and not from `file://`:

```bash
npx serve .            # or: npm start, or: python3 -m http.server 1234
```

Delete the `<script type="importmap">` block and the CDN `<link>` on your site,
where the packages come from `node_modules` instead.

## The two options that do the work

Both on the `autocomplete` widget, in [`main.js`](./main.js):

```js
autocomplete({
  submitTarget: 'page', // default: Enter submits the box instead of refining the panel
  getSearchPageURL,     // where to go, given the index UI state (with `query` filled in)
  indices: [{ getURL }], // where a *selected suggestion* goes
  // …
});
```

You need both of the first two. `submitTarget: 'page'` on its own does nothing:
without `getSearchPageURL` the widget has nowhere to go, so it refines the panel
and stays on the page.

## `submitTarget`: pick one, it is not both

| Value | Enter does | Use it when |
| --- | --- | --- |
| `'page'` (default) | navigates to `getSearchPageURL` | you have a separate search page |
| `'panel'` | keeps refining, results show in the dropdown, the panel stays open | a header box that shows results without leaving the page |

These are the two halves of one option, and one widget instance gets one value.
With `'panel'`, Enter can never navigate — the widget skips the navigation branch
entirely and never writes the query to the parent index. So if you set `'panel'`
while chasing a "Enter does not go to the search page" problem, that is the
problem: set it back to `'page'` (or leave it out).

## Version

**`instantsearch.js@4.124.0`.** Up to and including 4.123.1, `getSearchPageURL`
was only consulted for a selected suggestion, so Enter with typed text refined
the panel and stayed on the page — a library bug, fixed in
[#7473](https://github.com/algolia/instantsearch/pull/7473) and released in
4.124.0 (2026-12-08). Check the version you actually ship, not the one in your
`package.json`: `npm ls instantsearch.js`.

## If it still doesn't navigate

- **`submitTarget` is `'panel'`.** The most common cause, since `'panel'` is the
  answer to a different question. `'page'` (or nothing) is what navigates.
- **The search box's index also renders results.** The autocomplete checks whether
  its own index has a `hits` or `infiniteHits` widget; if it does, it concludes it
  is *on* the search page and refines in place instead of navigating. A global
  search box therefore needs its own InstantSearch instance, as in `main.js`.
- **`getSearchPageURL` is not defined.** Without it there is nowhere to go,
  whatever `submitTarget` says.
- **You are arrowing to a suggestion.** A highlighted item goes to its own
  source's `getURL` / `onSelect` when it has one — that is not a fallback to
  `getSearchPageURL`, by design. Here both options are the same function, so
  either branch lands in the same place.
- **The URL you build is not the one your page reads.** InstantSearch's `routing`
  namespaces the query by index name — `MyIndex[query]=alaska`, encoded as
  `?MyIndex%5Bquery%5D=alaska`. If your page reads that, set the same key in
  `getSearchPageURL`; `main.js` shows where.

## What is here

- [`index.html`](./index.html) — a header search box, and a results section that
  only renders when the URL says `?page=search`. Also holds the import map.
- [`main.js`](./main.js) — the header search box (its own InstantSearch instance,
  like a global search box on a real site) and the results page that reads its
  query from the URL.

The demo data is Algolia's public `latency` / `instant_search` index, so it runs
as-is. Swap `APP_ID`, `API_KEY` and `INDEX_NAME` at the top of `main.js` for your
own, and change `searchPageURL` to return your real search page path — in a CMS
that is usually the same resource with a query parameter.

## License

MIT. Demo code, no support implied.

_— drafted with [Claude Code](https://claude.com/claude-code)_
