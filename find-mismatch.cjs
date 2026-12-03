const fs = require('fs');

const fileContent = fs.readFileSync('src/components/AdminPortal.tsx', 'utf8');
const lines = fileContent.split('\n');

const tabRegex = /activeTab\s*===\s*["']([^"']+)["']\s*&&\s*\(/;

for (let i = 0; i < lines.length; i++) {
  const line = lines[i];
  const lineNum = i + 1;
  const match = line.match(tabRegex);
  if (match) {
    const tabName = match[1];
    console.log(`Found tab: "${tabName}" opened on line ${lineNum}`);
    
    // Let's trace from here to find matching paren/brace
    let parenCount = 1;
    let braceCount = 0;
    let found = false;
    let details = '';
    
    // We start from the character after the matching '('
    const startCharIdx = line.indexOf('&&') + 4;
    let j = i;
    let currentLine = line.substring(startCharIdx);
    
    while (j < lines.length) {
      for (let k = 0; k < currentLine.length; k++) {
        const char = currentLine[k];
        if (char === '{') braceCount++;
        else if (char === '}') braceCount--;
        else if (char === '(') parenCount++;
        else if (char === ')') {
          parenCount--;
          if (parenCount === 0 && braceCount === 0) {
            console.log(`  -> CLOSED on line ${j + 1}`);
            found = true;
            break;
          }
        }
      }
      if (found) break;
      j++;
      if (j < lines.length) {
        currentLine = lines[j];
      }
    }
    if (!found) {
      console.log(`  -> ERROR: NEVER CLOSED! Ended at EOF with parenCount=${parenCount}, braceCount=${braceCount}`);
    }
  }
}
