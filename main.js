import { algoliasearch } from 'algoliasearch';
import instantsearch from 'instantsearch.js';
import { autocomplete, hits, stats } from 'instantsearch.js/es/widgets';

// Public Algolia demo credentials (`latency` / `instant_search`), the ones the
// docs use. Swap in your own app id, search-only key and index name.
const APP_ID = 'latency';
const API_KEY = '6be0576ff61c053d5f9a3225e2a90f76';
const INDEX_NAME = 'instant_search';

const searchClient = algoliasearch(APP_ID, API_KEY);

// ── 1. Where Enter takes you ───────────────────────────────────────────────
// One destination, built by one function, for both things the autocomplete can
// submit: typed text, which arrives as the index UI state (`{ query, … }`), and
// a highlighted suggestion, which arrives as the item. So it serves both options
// below, whichever branch the submit takes.
//
// This demo is a single page, so it stays on the same document and flags the
// results page with `?page=search`. On your site return the real destination,
// e.g. `/search?${params}` — or, like AEM, the same resource with a parameter:
// `${window.location.pathname}?${params}`.
function searchPageURL(subject) {
  const query = subject.query ?? subject.name ?? '';

  // Start from the parameters already in the URL: a CMS page carries its own,
  // and dropping them here would lose them on the way to the search page.
  const params = new URLSearchParams(window.location.search);
  params.set('page', 'search');
  params.set('query', query);

  return `${window.location.pathname}?${params}`;
}

// This demo reads a plain `query` parameter. InstantSearch's own `routing` writes
// the query namespaced by index name instead — `MyIndex[query]=alaska`, encoded as
// `?MyIndex%5Bquery%5D=alaska` — so if your search page reads that, set the same
// key here: same position, different name.
//
//   params.set(`${INDEX_NAME}[query]`, query);

// ── 2. The search box in the site header ───────────────────────────────────
// Its own InstantSearch instance, like on a real site where the global search
// box is a widget shared by every page. It never renders results: it navigates.
const params = new URLSearchParams(window.location.search);
const isSearchPage = params.get('page') === 'search';
const initialQuery = params.get('query') || '';

const headerSearch = instantsearch({
  indexName: INDEX_NAME,
  searchClient,
  // Keep the box in sync with the page we are on.
  initialUiState: { [INDEX_NAME]: { query: initialQuery } },
});

headerSearch.addWidgets([
  autocomplete({
    container: '#autocomplete',
    placeholder: 'Search for products',
    // 'page' is the default: Enter submits the search box and goes to the search
    // page. The other value, 'panel', keeps the query in the panel and shows the
    // results in the dropdown — it is the opposite experience, and it can never
    // navigate, whatever `getSearchPageURL` returns. One value per widget.
    submitTarget: 'page',
    getSearchPageURL: searchPageURL,

    // Both item templates below pass `onClick=${onSelect}` to the markup they
    // render. That is on you as soon as you write your own `templates.item`: the
    // widget hands the row to the template and keeps only its own keyboard
    // handling, so a template that drops `onSelect` still works with ArrowDown +
    // Enter but goes quiet under the mouse. The built-in templates call it, and
    // the JS, React and Vue flavours all leave that to the template.
    //
    // Two sources, so the panel shows both kinds of record you can put in it:
    // suggestions (records that are themselves queries) and products (records
    // that are things). They behave the same way here on purpose — both go to
    // the search page — and the same way as each other on the keyboard.
    showQuerySuggestions: {
      // Algolia's demo Query Suggestions index for `instant_search`. On your
      // site this is the Query Suggestions index you configured in the dashboard.
      indexName: 'instant_search_demo_query_suggestions',
      searchParameters: { hitsPerPage: 4 },
      getURL: searchPageURL,
      templates: {
        header: (_, { html }) => html`
          <span class="ais-AutocompleteIndexHeaderTitle">Suggestions</span>
          <span class="ais-AutocompleteIndexHeaderLine" />
        `,
        item: ({ item, onSelect }, { html }) => html`
          <div class="ais-AutocompleteItemWrapper" onClick=${onSelect}>
            ${item.query}
          </div>
        `,
      },
    },
    indices: [
      {
        indexName: INDEX_NAME,
        searchParameters: { hitsPerPage: 4 },
        // Same function, handed the item instead of the UI state: selecting an
        // item navigates through this one rather than through getSearchPageURL.
        // Point it at a record page to send product rows somewhere else.
        getURL: searchPageURL,
        templates: {
          header: (_, { html }) => html`
            <span class="ais-AutocompleteIndexHeaderTitle">Products</span>
            <span class="ais-AutocompleteIndexHeaderLine" />
          `,
          item: ({ item, onSelect }, { html }) => html`
            <div class="ais-AutocompleteItemWrapper" onClick=${onSelect}>
              ${item.name}
            </div>
          `,
        },
      },
    ],
  }),
]);

headerSearch.start();

// ── 3. The search page, when we are on it ──────────────────────────────────
const status = document.querySelector('#status');

if (isSearchPage) {
  status.textContent = 'On the search page for ';

  const query = document.createElement('b');
  query.textContent = initialQuery || '(no query)';
  status.appendChild(query);

  document.querySelector('#search-page').hidden = false;

  const pageSearch = instantsearch({
    indexName: INDEX_NAME,
    searchClient,
    // The query the search box put in the URL is the query this page searches
    // for. On a real site this is where `routing` takes over.
    initialUiState: { [INDEX_NAME]: { query: initialQuery } },
  });

  pageSearch.addWidgets([
    stats({ container: '#stats' }),
    hits({
      container: '#hits',
      templates: {
        // The `hits` widget calls this with the hit itself, unlike the autocomplete
        // item template above, which gets `{ item, onSelect, onApply }`. Returning a
        // string is enough here because nothing in this row needs an event handler.
        // A returned string is inserted as HTML, so escape anything you do not
        // control — `{{name}}` (the default string-form templating) escapes for
        // you if you would rather not build markup by hand.
        item: (hit) => `
          <div>
            <h2 style="font-size:1rem;margin:0 0 4px">${hit.name}</h2>
            <p style="margin:0;opacity:.7">$${hit.price} — ${hit.brand || 'unbranded'}</p>
          </div>
        `,
      },
    }),
  ]);

  pageSearch.start();
} else {
  status.textContent = 'On the home page — the search box only navigates.';
}
