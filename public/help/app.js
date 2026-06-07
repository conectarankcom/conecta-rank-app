(function () {
  'use strict';

  // FAQ accordion (works on every page)
  document.querySelectorAll('.faq-question').forEach(function (q) {
    q.addEventListener('click', function () {
      q.parentElement.classList.toggle('open');
    });
  });

  // Search + category filter (only on index page)
  var searchInput = document.getElementById('search-input');
  if (!searchInput) return;

  var cards = Array.prototype.slice.call(document.querySelectorAll('.article-card'));
  var noResults = document.getElementById('no-results');
  var pills = Array.prototype.slice.call(document.querySelectorAll('.category-pill'));
  var activeCategory = 'all';

  function filter() {
    var q = searchInput.value.toLowerCase().trim();
    var count = 0;
    cards.forEach(function (card) {
      var text = card.textContent.toLowerCase();
      var category = card.dataset.category || '';
      var matchSearch = !q || text.indexOf(q) !== -1;
      var matchCategory = activeCategory === 'all' || category === activeCategory;
      var show = matchSearch && matchCategory;
      card.style.display = show ? 'flex' : 'none';
      if (show) count++;
    });
    if (noResults) noResults.style.display = count === 0 ? 'block' : 'none';
  }

  searchInput.addEventListener('input', filter);

  pills.forEach(function (pill) {
    pill.addEventListener('click', function () {
      pills.forEach(function (p) { p.classList.remove('active'); });
      pill.classList.add('active');
      activeCategory = pill.dataset.category || 'all';
      filter();
    });
  });

  // Keyboard shortcut: "/" focuses the search box
  document.addEventListener('keydown', function (e) {
    if (e.key === '/' && document.activeElement !== searchInput && !e.metaKey && !e.ctrlKey) {
      e.preventDefault();
      searchInput.focus();
    }
  });
})();
