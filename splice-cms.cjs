const fs = require('fs');

const content = fs.readFileSync('src/components/AdminPortal.tsx', 'utf8');
const lines = content.split('\n');

const startLineNum = 9014;
const endLineNum = 9858;

// Verify lines first to ensure we are splicing the correct content
console.log('Verifying start line:');
console.log(`${startLineNum}: ${lines[startLineNum - 1]}`);

console.log('Verifying end line:');
console.log(`${endLineNum}: ${lines[endLineNum - 1]}`);

if (
  lines[startLineNum - 1].includes("false && activeTab === 'cms'") &&
  lines[endLineNum - 1].trim() === ")}"
) {
  const deleted = lines.splice(startLineNum - 1, endLineNum - startLineNum + 1);
  fs.writeFileSync('src/components/AdminPortal.tsx', lines.join('\n'), 'utf8');
  console.log(`Successfully spliced out ${deleted.length} lines!`);
} else {
  console.error('Line verification failed! Splicing aborted.');
}
