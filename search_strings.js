const fs = require('fs');
const path = require('path');

function searchInDir(dir, query) {
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const filePath = path.join(dir, file);
    const stat = fs.statSync(filePath);
    if (stat.isDirectory()) {
      if (file !== 'node_modules' && file !== '.git') {
        searchInDir(filePath, query);
      }
    } else if (stat.isFile() && (file.endsWith('.ts') || file.endsWith('.tsx') || file.endsWith('.html') || file.endsWith('.js'))) {
      const content = fs.readFileSync(filePath, 'utf8');
      if (content.includes(query)) {
        console.log(`Found "${query}" in: ${filePath}`);
      }
    }
  }
}

console.log("Searching for 'Rua 10'...");
searchInDir('C:\\Users\\claud\\.gemini\\antigravity\\scratch\\conecta-rank', 'Rua 10');
console.log("Searching for 'hifulisboa.com'...");
searchInDir('C:\\Users\\claud\\.gemini\\antigravity\\scratch\\conecta-rank', 'hifulisboa.com');
