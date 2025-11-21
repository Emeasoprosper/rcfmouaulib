const fs = require('fs');
const path = require('path');

// Root directory (this script lives in project root)
const ROOT = path.resolve(__dirname);

// file extensions to scan
const EXTENSIONS = ['.html', '.htm', '.js'];

// collect all filenames in repo root with case-sensitive names
function getAllFiles(dir, files = []) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      // skip node_modules and .git
      if (entry.name === 'node_modules' || entry.name === '.git') continue;
      getAllFiles(full, files);
    } else {
      // skip this script file itself to avoid matching comments inside it
      if (entry.name === path.basename(__filename)) continue;
      files.push(full);
    }
  }
  return files;
}

function relativePath(p) {
  return path.relative(ROOT, p).replace(/\\/g, '/');
}

function readFileSafe(p) {
  try {
    return fs.readFileSync(p, 'utf8');
  } catch (e) {
    return '';
  }
}

function main() {
  const files = getAllFiles(ROOT);
  const htmlFiles = files.filter(f => ['.html', '.htm'].includes(path.extname(f).toLowerCase()));

  // Build a set of repository paths (case-sensitive) relative to root
  const repoSet = new Set(files.map(f => relativePath(f)));

  // Regex to find href="something.html" and window.location.href = 'something.html'
  const hrefRegex = /href\s*=\s*"([^"#?]+\.(?:html|htm))"/gi;
  const hrefRegexSingle = /href\s*=\s*'([^'#?]+\.(?:html|htm))'/gi;
  const locRegex = /window\.location(?:\.href)?\s*=\s*['"]([^'"#?]+\.(?:html|htm))['"]/gi;
  const jsHrefRegex = /location\.href\s*=\s*['"]([^'"#?]+\.(?:html|htm))['"]/gi;

  const problems = [];

  const scanFiles = files.filter(f => EXTENSIONS.includes(path.extname(f).toLowerCase()));

  for (const f of scanFiles) {
    const content = readFileSafe(f);
    const rel = relativePath(f);

    let m;
    const checkMatch = (matchPath, rawMatch) => {
      // ignore absolute URLs and anchors
      if (/^https?:\/\//i.test(matchPath) || matchPath.startsWith('#')) return;
      // normalize: remove leading ./ or /
      let candidate = matchPath.replace(/^\.\//, '').replace(/^\//, '');
      // if query string present, strip
      candidate = candidate.split('?')[0].split('#')[0];
      // If it's a directory index (ends with /), look for index.html
      if (candidate.endsWith('/')) candidate = candidate + 'index.html';
      const existsExact = repoSet.has(candidate);
      if (!existsExact) {
        // try case-insensitive match to suggest a fix
        const lower = candidate.toLowerCase();
        const suggestion = Array.from(repoSet).find(r => r.toLowerCase() === lower);
        problems.push({ file: rel, target: matchPath, suggestion });
      }
    };

    while ((m = hrefRegex.exec(content)) !== null) checkMatch(m[1], m[0]);
    while ((m = hrefRegexSingle.exec(content)) !== null) checkMatch(m[1], m[0]);
    while ((m = locRegex.exec(content)) !== null) checkMatch(m[1], m[0]);
    while ((m = jsHrefRegex.exec(content)) !== null) checkMatch(m[1], m[0]);
  }

  if (problems.length === 0) {
    console.log('✅ All HTML href targets exist and match repository filenames (case-sensitive).');
    process.exit(0);
  }

  console.log('⚠️ Found href targets that do not match repository filenames (case-sensitive):');
  for (const p of problems) {
    console.log(`- In ${p.file}: references '${p.target}'`);
    if (p.suggestion) console.log(`  → Suggestion: use '${p.suggestion}'`);
  }
  process.exit(2);
}

main();
