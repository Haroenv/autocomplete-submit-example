# Autocomplete: Enter and clicks → search page

The smallest working setup where the header search box leaves the page: Enter
with the text as typed goes to the search page, and so does clicking or
selecting a suggestion from either of its two sources.

**Live demo:** <https://haroen.me/autocomplete-submit-example/>
(<https://haroenv.github.io/autocomplete-submit-example/> is the same Pages site
and redirects there)

Type `phone`. The panel fills with **Suggestions** (Query Suggestions — records
that are themselves queries) and **Products** (records that are things). Click a
row, or press Enter with the text as typed, and the page navigates to
`?page=search&query=phone` and renders the results.

## Run it locally

No install, no build step: the imports resolve through the
[import map](./index.html) to the published packages. You only need a static
server, because browsers load module scripts over HTTP and not from `file://`:

```bash
npx serve .            # or: npm start, or: python3 -m http.server 1234
```

Delete the `<script type="importmap">` block and the CDN `<link>` on your site,
where the packages come from `node_modules` instead.

If you do keep a CDN import map, keep the `?deps=preact@10` on both
`instantsearch.js` URLs. InstantSearch renders with preact, and builds the `html`
tagged template it hands your templates on preact's `h`. A CDN that resolves that
second copy on its own gives you two preacts, and then a template like

```js
html`<div>${item.name}</div>`; // vnode from a preact that is not mounting it
```

renders as nothing, with no error to point at it. Installed from npm you usually
never see it, because the package manager leaves one `node_modules/preact` —
`npm ls preact` is the check if you do.

## The two options that do the work

Both on the `autocomplete` widget, in [`main.js`](./main.js):

```js
autocomplete({
  submitTarget: 'page', // default: Enter submits the box instead of refining the panel
  getSearchPageURL,     // where to go, given the index UI state (with `query` filled in)
  showQuerySuggestions: { indexName, getURL }, // Suggestions: records that are queries
  indices: [{ indexName, getURL }],            // Products: records that are things
  // …
});
```

You need both of the first two. `submitTarget: 'page'` on its own does nothing:
without `getSearchPageURL` the widget has nowhere to go, so it refines the panel
and stays on the page.

## Two sources, one destination

`showQuerySuggestions` and `indices` are the two ways to fill the panel. Both run
their own search, both render a section with a header, and both hand their rows
to the same navigation: in `main.js` each source's `getURL` is the same
`searchPageURL` function used for `getSearchPageURL`, so a Query Suggestion like
"phone case" and a product named "Phone Case" both land on the search page,
`?page=search&query=…` filled in with that row's query. Point `getURL` at a
record page instead to send product rows somewhere else while the suggestions
keep going to the search page.

`showQuerySuggestions` reads a Query Suggestions index — the one you configure in
the dashboard. Here it uses Algolia's public `instant_search_demo_query_suggestions`.

## Clicking a row: your template calls `onSelect`

A row the mouse does nothing on, that still works with ArrowDown + Enter, is a
template bug rather than a widget bug. `templates.item` receives
`{ item, onSelect, onApply }` and the widget keeps only its own keyboard
handling, so a template that renders `${item.name}` and stops there is
keyboard-only. Both templates in `main.js` pass `onClick=${onSelect}` to the
markup they render, which is what the built-in templates and every flavour do:

```js
item: ({ item, onSelect }, { html }) => html`
  <div class="ais-AutocompleteItemWrapper" onClick=${onSelect}>
    ${item.query}
  </div>
`;
```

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
- **You are selecting a suggestion** — clicking it, or arrowing to it and
  pressing Enter. A selected item goes to its own source's `getURL` / `onSelect`
  when it has one; that is not a fallback to `getSearchPageURL`, by design. Here
  both options are the same function, so either branch lands in the same place.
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
