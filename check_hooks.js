const fs = require('fs');
const path = require('path');
const ts = require('typescript');

function findTsxFiles(dir) {
  let results = [];
  const list = fs.readdirSync(dir);
  list.forEach(file => {
    const fullPath = path.join(dir, file);
    const stat = fs.statSync(fullPath);
    if (stat && stat.isDirectory()) {
      if (file !== 'node_modules' && file !== '.git') {
        results = results.concat(findTsxFiles(fullPath));
      }
    } else if (file.endsWith('.tsx') || file.endsWith('.ts')) {
      results.push(fullPath);
    }
  });
  return results;
}

const files = findTsxFiles('./src');

files.forEach(file => {
  const code = fs.readFileSync(file, 'utf8');
  const sourceFile = ts.createSourceFile(file, code, ts.ScriptTarget.Latest, true);

  function checkFunction(node) {
    let hasReturn = false;
    let returnNode = null;
    const violations = [];

    function visit(child) {
      // Don't recurse into nested functions/callbacks for return tracking
      if (child !== node && (
        ts.isFunctionDeclaration(child) ||
        ts.isFunctionExpression(child) ||
        ts.isArrowFunction(child)
      )) {
        return;
      }

      if (ts.isReturnStatement(child)) {
        hasReturn = true;
        if (!returnNode) returnNode = child;
      }

      if (hasReturn && ts.isCallExpression(child)) {
        const text = child.expression.getText(sourceFile);
        if (text.startsWith('use') || text.startsWith('React.use')) {
          const { line, character } = sourceFile.getLineAndCharacterOfPosition(child.getStart());
          const returnPos = sourceFile.getLineAndCharacterOfPosition(returnNode.getStart());
          violations.push({
            hook: text,
            hookLine: line + 1,
            returnLine: returnPos.line + 1
          });
        }
      }

      ts.forEachChild(child, visit);
    }

    if (node.body && ts.isBlock(node.body)) {
      ts.forEachChild(node.body, visit);
    }

    if (violations.length > 0) {
      console.log(`\nFound potential hook violation in ${file}:`);
      violations.forEach(v => {
        console.log(`  Hook '${v.hook}' at line ${v.hookLine} called after return at line ${v.returnLine}`);
      });
    }
  }

  function walk(node) {
    if (
      ts.isFunctionDeclaration(node) ||
      ts.isFunctionExpression(node) ||
      ts.isArrowFunction(node)
    ) {
      checkFunction(node);
    }
    ts.forEachChild(node, walk);
  }

  walk(sourceFile);
});
