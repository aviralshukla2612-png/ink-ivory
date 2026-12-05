const fs = require('fs');

// 1. Update public/template-04.html
const pHtml = 'd:/ess card/public/template-04.html';
let html = fs.readFileSync(pHtml, 'utf8');
const patchCode = `
try {
  const urlP = new URLSearchParams(window.location.search);
  if (urlP.get('pure') === 'true' || urlP.get('gate') === 'open') {
    const g = document.getElementById('gate');
    if (g) g.remove();
    document.body.classList.remove('lock');
  }
} catch(e) {}
// Gate
`;
if (html.includes('// Gate') && !html.includes("urlP.get('pure')")) {
  html = html.replace('// Gate', patchCode);
  fs.writeFileSync(pHtml, html);
  console.log('Successfully patched public/template-04.html');
}

// 2. Update bundledTemplate04Html.js
const pBundled = 'd:/ess card/you-are-mine-mobile/components/templates/bundledTemplate04Html.js';
let bundled = fs.readFileSync(pBundled, 'utf8');
if (bundled.includes('\\n// Gate') && !bundled.includes("urlP.get('pure')")) {
  const bundledPatch = `\\ntry { const urlP = new URLSearchParams(window.location.search); if (urlP.get('pure') === 'true' || urlP.get('gate') === 'open') { const g = document.getElementById('gate'); if (g) g.remove(); document.body.classList.remove('lock'); } } catch(e) {}\\n// Gate`;
  bundled = bundled.replace('\\n// Gate', bundledPatch);
  fs.writeFileSync(pBundled, bundled);
  console.log('Successfully patched bundledTemplate04Html.js');
}
