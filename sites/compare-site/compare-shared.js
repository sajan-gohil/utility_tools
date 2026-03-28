/* compare-site shared JS — table sorting + FAQ accordion */
(function () {
  'use strict';

  /* ─── Sortable Table ─── */
  document.querySelectorAll('.compare-product-table').forEach(table => {
    const headers = table.querySelectorAll('thead th[data-sort]');
    let currentSort = { col: null, dir: 'asc' };

    headers.forEach((th, idx) => {
      th.addEventListener('click', () => {
        const key = th.getAttribute('data-sort');
        const isNum = th.getAttribute('data-type') === 'number';
        const dir = (currentSort.col === key && currentSort.dir === 'asc') ? 'desc' : 'asc';
        currentSort = { col: key, dir };

        // Update header classes
        headers.forEach(h => h.classList.remove('sort-asc', 'sort-desc'));
        th.classList.add(dir === 'asc' ? 'sort-asc' : 'sort-desc');

        // Sort rows
        const tbody = table.querySelector('tbody');
        const rows = Array.from(tbody.querySelectorAll('tr'));

        rows.sort((a, b) => {
          let aVal, bVal;
          const aCell = a.children[idx];
          const bCell = b.children[idx];

          if (isNum) {
            aVal = parseFloat(aCell.getAttribute('data-value') || aCell.textContent.replace(/[^0-9.-]/g, '')) || 0;
            bVal = parseFloat(bCell.getAttribute('data-value') || bCell.textContent.replace(/[^0-9.-]/g, '')) || 0;
          } else {
            aVal = aCell.textContent.trim().toLowerCase();
            bVal = bCell.textContent.trim().toLowerCase();
          }

          if (aVal < bVal) return dir === 'asc' ? -1 : 1;
          if (aVal > bVal) return dir === 'asc' ? 1 : -1;
          return 0;
        });

        rows.forEach(r => tbody.appendChild(r));
      });
    });
  });

  /* ─── FAQ Accordion ─── */
  document.querySelectorAll('.faq-question').forEach(btn => {
    btn.addEventListener('click', () => {
      const expanded = btn.getAttribute('aria-expanded') === 'true';
      // Close all others
      document.querySelectorAll('.faq-question').forEach(b => {
        b.setAttribute('aria-expanded', 'false');
        b.nextElementSibling.style.maxHeight = null;
      });
      if (!expanded) {
        btn.setAttribute('aria-expanded', 'true');
        const answer = btn.nextElementSibling;
        answer.style.maxHeight = answer.scrollHeight + 'px';
      }
    });
  });
})();
