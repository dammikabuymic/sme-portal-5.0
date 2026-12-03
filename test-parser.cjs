const fs = require('fs');
const content = fs.readFileSync('src/components/AdminPortal.tsx', 'utf8');

// Simple regex or tokenizer to track tags between return ( and the end of render
const lines = content.split('\n');
let openTags = [];

for (let i = 0; i < lines.length; i++) {
  const line = lines[i];
  const lineNum = i + 1;
  
  // We only care about line 2500 to 13100
  if (lineNum < 2500 || lineNum > 13100) continue;

  // Simple scanner for tags on this line
  // Matches tags like <div>, <main>, </div>, </main>
  // Ignoring self-closing tags like <img />, <input />, <circle />
  const tagRegex = /<\/?([a-zA-Z0-9]+)(?:\s+[^>]*?)?(\/?)>/g;
  let match;
  while ((match = tagRegex.exec(line)) !== null) {
    const fullTag = match[0];
    const tagName = match[1];
    const isSelfClosing = match[2] === '/' || fullTag.endsWith('/>');
    const isClosing = fullTag.startsWith('</');

    if (['div', 'main', 'header', 'button', 'section', 'table', 'tbody', 'tr', 'td', 'th', 'thead'].includes(tagName)) {
      if (isSelfClosing) {
        continue;
      }
      if (isClosing) {
        if (openTags.length === 0) {
          console.log(`[Line ${lineNum}] Error: Closed tag </${tagName}> but no tags were open.`);
        } else {
          const lastTagObj = openTags.pop();
          if (lastTagObj.name !== tagName) {
            console.log(`[Line ${lineNum}] Mismatch: Closed </${tagName}>, but expected </${lastTagObj.name}> (opened on line ${lastTagObj.lineNum})`);
            // Put it back to try to recover
            openTags.push(lastTagObj);
          }
        }
      } else {
        openTags.push({ name: tagName, lineNum });
      }
    }
  }
}

console.log('Unclosed tags at end:');
openTags.forEach(t => console.log(`- <${t.name}> opened on line ${t.lineNum}`));
