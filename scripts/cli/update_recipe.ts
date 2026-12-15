import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

export function getMajorMinor(versionStr: string): string | null {
  const parts = versionStr.split('.');
  if (parts.length >= 2) {
    return `${parts[0]}.${parts[1]}`;
  }
  return null;
}

export function findMatchingBrace(str: string, openBraceIdx: number): number {
  let count = 0;
  let inSingleQuote = false;
  let inDoubleQuote = false;
  let inTemplate = false;
  const templateBraceStack: number[] = [];
  let inLineComment = false;
  let inBlockComment = false;

  for (let i = openBraceIdx; i < str.length; i++) {
    const char = str[i];
    const prev = i > 0 ? str[i - 1] : '';

    if (inLineComment) {
      if (char === '\n') {
        inLineComment = false;
      }
      continue;
    }
    if (inBlockComment) {
      if (char === '/' && prev === '*') {
        inBlockComment = false;
      }
      continue;
    }
    if (inSingleQuote) {
      if (char === "'" && (prev !== '\\' || (i > 1 && str[i - 2] === '\\'))) {
        inSingleQuote = false;
      }
      continue;
    }
    if (inDoubleQuote) {
      if (char === '"' && (prev !== '\\' || (i > 1 && str[i - 2] === '\\'))) {
        inDoubleQuote = false;
      }
      continue;
    }
    if (inTemplate) {
      if (char === '`' && (prev !== '\\' || (i > 1 && str[i - 2] === '\\'))) {
        inTemplate = false;
        continue;
      }
      if (char === '$' && i + 1 < str.length && str[i + 1] === '{') {
        templateBraceStack.push(0);
        i++;
        continue;
      }
      if (templateBraceStack.length > 0) {
        if (char === '{') {
          templateBraceStack[templateBraceStack.length - 1]++;
        } else if (char === '}') {
          const top = templateBraceStack[templateBraceStack.length - 1];
          if (top === 0) {
            templateBraceStack.pop();
          } else {
            templateBraceStack[templateBraceStack.length - 1]--;
          }
        }
        continue;
      }
      continue;
    }

    if (char === '/' && i + 1 < str.length) {
      if (str[i + 1] === '/') {
        inLineComment = true;
        i++;
        continue;
      }
      if (str[i + 1] === '*') {
        inBlockComment = true;
        i++;
        continue;
      }
    }

    if (char === "'") {
      inSingleQuote = true;
      continue;
    }
    if (char === '"') {
      inDoubleQuote = true;
      continue;
    }
    if (char === '`') {
      inTemplate = true;
      continue;
    }

    if (char === '{') {
      count++;
    } else if (char === '}') {
      count--;
      if (count === 0) {
        return i;
      }
    }
  }
  return -1;
}

function findSyntaxMatch(content: string, pattern: RegExp): number {
  let inSingleQuote = false;
  let inDoubleQuote = false;
  let inTemplate = false;
  const templateBraceStack: number[] = [];
  let inLineComment = false;
  let inBlockComment = false;

  for (let i = 0; i < content.length; i++) {
    const char = content[i];
    const prev = i > 0 ? content[i - 1] : '';

    if (inLineComment) {
      if (char === '\n') {
        inLineComment = false;
      }
      continue;
    }
    if (inBlockComment) {
      if (char === '/' && prev === '*') {
        inBlockComment = false;
      }
      continue;
    }
    if (inSingleQuote) {
      if (char === "'" && (prev !== '\\' || (i > 1 && content[i - 2] === '\\'))) {
        inSingleQuote = false;
      }
      continue;
    }
    if (inDoubleQuote) {
      if (char === '"' && (prev !== '\\' || (i > 1 && content[i - 2] === '\\'))) {
        inDoubleQuote = false;
      }
      continue;
    }
    if (inTemplate) {
      if (char === '`' && (prev !== '\\' || (i > 1 && content[i - 2] === '\\'))) {
        inTemplate = false;
        continue;
      }
      if (char === '$' && i + 1 < content.length && content[i + 1] === '{') {
        templateBraceStack.push(0);
        i++;
        continue;
      }
      if (templateBraceStack.length > 0) {
        if (char === '{') {
          templateBraceStack[templateBraceStack.length - 1]++;
        } else if (char === '}') {
          const top = templateBraceStack[templateBraceStack.length - 1];
          if (top === 0) {
            templateBraceStack.pop();
          } else {
            templateBraceStack[templateBraceStack.length - 1]--;
          }
        }
      }
      continue;
    }

    if (char === '/' && i + 1 < content.length) {
      if (content[i + 1] === '/') {
        inLineComment = true;
        i++;
        continue;
      }
      if (content[i + 1] === '*') {
        inBlockComment = true;
        i++;
        continue;
      }
    }

    const sub = content.slice(i);
    const m = sub.match(pattern);
    if (m && m.index === 0) {
      return i;
    }

    if (char === "'") {
      inSingleQuote = true;
      continue;
    }
    if (char === '"') {
      inDoubleQuote = true;
      continue;
    }
    if (char === '`') {
      inTemplate = true;
      continue;
    }
  }
  return -1;
}

function skipWhitespaceAndComments(str: string, pos: number): number {
  let i = pos;
  while (i < str.length) {
    if (/\s/.test(str[i])) {
      i++;
    } else if (str[i] === '/' && i + 1 < str.length && str[i + 1] === '/') {
      i += 2;
      while (i < str.length && str[i] !== '\n') {
        i++;
      }
      if (i < str.length && str[i] === '\n') {
        i++;
      }
    } else if (str[i] === '/' && i + 1 < str.length && str[i + 1] === '*') {
      const end = str.indexOf('*/', i + 2);
      if (end === -1) {
        return str.length;
      }
      i = end + 2;
    } else {
      break;
    }
  }
  return i;
}

function matchPropertyKey(str: string, pos: number, key: string): number {
  if (str.startsWith(`"${key}"`, pos) || str.startsWith(`'${key}'`, pos)) {
    return pos + key.length + 2;
  }
  if (str.startsWith(key, pos)) {
    const nextChar = str[pos + key.length];
    if (!nextChar || !/[a-zA-Z0-9_$]/.test(nextChar)) {
      return pos + key.length;
    }
  }
  return -1;
}

export interface UpdateRecipeOptions {
  ref?: string;
  source?: string;
  sha256?: string;
}

function matchQuotedStringProperty(
  str: string,
  pos: number,
  key: string,
): { start: number; end: number; value: string } | null {
  const keyEnd = matchPropertyKey(str, pos, key);
  if (keyEnd === -1) {
    return null;
  }
  const colonPos = skipWhitespaceAndComments(str, keyEnd);
  if (colonPos >= str.length || str[colonPos] !== ':') {
    return null;
  }
  const valPos = skipWhitespaceAndComments(str, colonPos + 1);
  if (valPos >= str.length || (str[valPos] !== "'" && str[valPos] !== '"')) {
    return null;
  }
  const quote = str[valPos];
  let endVal = valPos + 1;
  while (endVal < str.length && str[endVal] !== quote) {
    if (str[endVal] === '\\') {
      endVal++;
    }
    endVal++;
  }
  if (endVal >= str.length || str[endVal] !== quote) {
    return null;
  }
  return { start: valPos + 1, end: endVal, value: str.slice(valPos + 1, endVal) };
}

function replaceSourceRef(sourceVal: string, ref: string): string {
  const hashIdx = sourceVal.indexOf('#');
  if (hashIdx !== -1) {
    return `${sourceVal.slice(0, hashIdx + 1)}${ref}`;
  }
  return `${sourceVal}#${ref}`;
}

export function updateDirectObjectProperties(
  str: string,
  openBraceIdx: number,
  newVersion: string,
  targetName: string,
  options: UpdateRecipeOptions = {},
): string {
  let count = 0;
  let inSingleQuote = false;
  let inDoubleQuote = false;
  let inTemplate = false;
  const templateBraceStack: number[] = [];
  let inLineComment = false;
  let inBlockComment = false;
  let lastSignificantToken = '{';

  interface EditRange {
    start: number;
    end: number;
    replacement: string;
  }

  let versionEdit: EditRange | null = null;
  let revisionEdit: EditRange | null = null;
  let sourceEdit: EditRange | null = null;
  let sha256Edit: EditRange | null = null;

  for (let i = openBraceIdx; i < str.length; i++) {
    const char = str[i];
    const prev = i > 0 ? str[i - 1] : '';

    if (inLineComment) {
      if (char === '\n') {
        inLineComment = false;
      }
      continue;
    }
    if (inBlockComment) {
      if (char === '/' && prev === '*') {
        inBlockComment = false;
      }
      continue;
    }
    if (inSingleQuote) {
      if (char === "'" && (prev !== '\\' || (i > 1 && str[i - 2] === '\\'))) {
        inSingleQuote = false;
      }
      continue;
    }
    if (inDoubleQuote) {
      if (char === '"' && (prev !== '\\' || (i > 1 && str[i - 2] === '\\'))) {
        inDoubleQuote = false;
      }
      continue;
    }
    if (inTemplate) {
      if (char === '`' && (prev !== '\\' || (i > 1 && str[i - 2] === '\\'))) {
        inTemplate = false;
        continue;
      }
      if (char === '$' && i + 1 < str.length && str[i + 1] === '{') {
        templateBraceStack.push(0);
        i++;
        continue;
      }
      if (templateBraceStack.length > 0) {
        if (char === '{') {
          templateBraceStack[templateBraceStack.length - 1]++;
        } else if (char === '}') {
          const top = templateBraceStack[templateBraceStack.length - 1];
          if (top === 0) {
            templateBraceStack.pop();
          } else {
            templateBraceStack[templateBraceStack.length - 1]--;
          }
        }
        continue;
      }
      continue;
    }

    if (char === '/' && i + 1 < str.length) {
      if (str[i + 1] === '/') {
        inLineComment = true;
        i++;
        continue;
      }
      if (str[i + 1] === '*') {
        inBlockComment = true;
        i++;
        continue;
      }
    }

    // Direct property matching when count === 1 and preceded by '{' or ','
    if (count === 1 && (lastSignificantToken === '{' || lastSignificantToken === ',')) {
      if (!versionEdit) {
        const verProp = matchQuotedStringProperty(str, i, 'version');
        if (verProp) {
          versionEdit = { start: verProp.start, end: verProp.end, replacement: newVersion };
          lastSignificantToken = ':';
          i = verProp.end;
          continue;
        }
      }

      if (!sourceEdit && (options.source || options.ref)) {
        const srcProp = matchQuotedStringProperty(str, i, 'source');
        if (srcProp) {
          const nextSource = options.source
            ? options.source
            : replaceSourceRef(srcProp.value, options.ref!);
          if (nextSource !== srcProp.value) {
            sourceEdit = { start: srcProp.start, end: srcProp.end, replacement: nextSource };
          }
          lastSignificantToken = ':';
          i = srcProp.end;
          continue;
        }
      }

      if (!sha256Edit && options.sha256) {
        const shaProp = matchQuotedStringProperty(str, i, 'sha256');
        if (shaProp) {
          sha256Edit = { start: shaProp.start, end: shaProp.end, replacement: options.sha256 };
          lastSignificantToken = ':';
          i = shaProp.end;
          continue;
        }
      }

      if (!revisionEdit) {
        const revKeyEnd = matchPropertyKey(str, i, 'revision');
        if (revKeyEnd !== -1) {
          const colonPos = skipWhitespaceAndComments(str, revKeyEnd);
          if (colonPos < str.length && str[colonPos] === ':') {
            const valPos = skipWhitespaceAndComments(str, colonPos + 1);
            const digitsMatch = str.slice(valPos).match(/^(\d+)/);
            if (digitsMatch) {
              const start = valPos;
              const end = valPos + digitsMatch[1].length;
              revisionEdit = { start, end, replacement: '0' };
              lastSignificantToken = ':';
              i = end - 1;
              continue;
            }
          }
        }
      }
    }

    if (char === "'") {
      inSingleQuote = true;
      if (count === 1) {
        lastSignificantToken = "'";
      }
      continue;
    }
    if (char === '"') {
      inDoubleQuote = true;
      if (count === 1) {
        lastSignificantToken = '"';
      }
      continue;
    }
    if (char === '`') {
      inTemplate = true;
      if (count === 1) {
        lastSignificantToken = '`';
      }
      continue;
    }

    if (char === '{') {
      count++;
      if (count === 1) {
        lastSignificantToken = '{';
      }
    } else if (char === '}') {
      count--;
      if (count === 0) {
        break;
      }
    } else if (count === 1) {
      if (char === ',') {
        lastSignificantToken = ',';
      } else if (!/\s/.test(char)) {
        lastSignificantToken = char;
      }
    }
  }

  if (!versionEdit) {
    throw new Error(
      `Failed to update version to ${newVersion} for ${targetName}: version property not found.`,
    );
  }

  const edits: EditRange[] = [versionEdit];
  if (revisionEdit) {
    edits.push(revisionEdit);
  }
  if (sourceEdit) {
    edits.push(sourceEdit);
  }
  if (sha256Edit) {
    edits.push(sha256Edit);
  }
  edits.sort((a: EditRange, b: EditRange): number => b.start - a.start);

  let res = str;
  for (const edit of edits) {
    res = res.slice(0, edit.start) + edit.replacement + res.slice(edit.end);
  }
  return res;
}

function findExportedRecipeRoot(content: string): number {
  const expDefaultIdx = findSyntaxMatch(content, /^export\s+default\b/);
  if (expDefaultIdx !== -1) {
    const afterExport = content.slice(expDefaultIdx);
    const openBrace = findSyntaxMatch(afterExport, /^\{/);
    if (openBrace !== -1) {
      return expDefaultIdx + openBrace;
    }
  }

  const defIdx = findSyntaxMatch(content, /^defineRecipe\s*\(\s*\{/);
  if (defIdx !== -1) {
    return content.indexOf('{', defIdx);
  }

  return findSyntaxMatch(content, /^\{/);
}

export function bumpDirectObjectRevision(
  str: string,
  openBraceIdx: number,
  targetName: string,
): { updated: string; oldRevision: number; newRevision: number } {
  let count = 0;
  let inSingleQuote = false;
  let inDoubleQuote = false;
  let inTemplate = false;
  const templateBraceStack: number[] = [];
  let inLineComment = false;
  let inBlockComment = false;
  let lastSignificantToken = '';

  let versionLineEnd = -1;
  let revisionStart = -1;
  let revisionEnd = -1;
  let oldRevision = 0;

  for (let i = openBraceIdx; i < str.length; i++) {
    const char = str[i];
    const prev = i > 0 ? str[i - 1] : '';

    if (inLineComment) {
      if (char === '\n') {
        inLineComment = false;
      }
      continue;
    }
    if (inBlockComment) {
      if (char === '/' && prev === '*') {
        inBlockComment = false;
      }
      continue;
    }
    if (inSingleQuote) {
      if (char === "'" && (prev !== '\\' || (i > 1 && str[i - 2] === '\\'))) {
        inSingleQuote = false;
      }
      continue;
    }
    if (inDoubleQuote) {
      if (char === '"' && (prev !== '\\' || (i > 1 && str[i - 2] === '\\'))) {
        inDoubleQuote = false;
      }
      continue;
    }
    if (inTemplate) {
      if (char === '`' && (prev !== '\\' || (i > 1 && str[i - 2] === '\\'))) {
        inTemplate = false;
        continue;
      }
      if (char === '$' && i + 1 < str.length && str[i + 1] === '{') {
        templateBraceStack.push(0);
        i++;
        continue;
      }
      if (templateBraceStack.length > 0) {
        if (char === '{') {
          templateBraceStack[templateBraceStack.length - 1]++;
        } else if (char === '}') {
          const top = templateBraceStack[templateBraceStack.length - 1];
          if (top === 0) {
            templateBraceStack.pop();
          } else {
            templateBraceStack[templateBraceStack.length - 1]--;
          }
        }
        continue;
      }
      continue;
    }

    if (char === '/' && i + 1 < str.length) {
      if (str[i + 1] === '/') {
        inLineComment = true;
        i++;
        continue;
      }
      if (str[i + 1] === '*') {
        inBlockComment = true;
        i++;
        continue;
      }
    }

    if (count === 1 && (lastSignificantToken === '{' || lastSignificantToken === ',')) {
      if (versionLineEnd === -1) {
        const verKeyEnd = matchPropertyKey(str, i, 'version');
        if (verKeyEnd !== -1) {
          const colonPos = skipWhitespaceAndComments(str, verKeyEnd);
          if (colonPos < str.length && str[colonPos] === ':') {
            const valPos = skipWhitespaceAndComments(str, colonPos + 1);
            if (valPos < str.length && (str[valPos] === "'" || str[valPos] === '"')) {
              const quote = str[valPos];
              let endVal = valPos + 1;
              while (endVal < str.length && str[endVal] !== quote) {
                if (str[endVal] === '\\') {
                  endVal++;
                }
                endVal++;
              }
              if (endVal < str.length && str[endVal] === quote) {
                const afterVal = skipWhitespaceAndComments(str, endVal + 1);
                versionLineEnd = str[afterVal] === ',' ? afterVal + 1 : endVal + 1;
              }
            }
          }
        }
      }

      if (revisionStart === -1) {
        const revKeyEnd = matchPropertyKey(str, i, 'revision');
        if (revKeyEnd !== -1) {
          const colonPos = skipWhitespaceAndComments(str, revKeyEnd);
          if (colonPos < str.length && str[colonPos] === ':') {
            const valPos = skipWhitespaceAndComments(str, colonPos + 1);
            const digitsMatch = str.slice(valPos).match(/^(\d+)/);
            if (digitsMatch) {
              revisionStart = valPos;
              revisionEnd = valPos + digitsMatch[1].length;
              oldRevision = parseInt(digitsMatch[1], 10);
              break;
            }
          }
        }
      }
    }

    if (char === "'") {
      inSingleQuote = true;
      if (count === 1) {
        lastSignificantToken = "'";
      }
      continue;
    }
    if (char === '"') {
      inDoubleQuote = true;
      if (count === 1) {
        lastSignificantToken = '"';
      }
      continue;
    }
    if (char === '`') {
      inTemplate = true;
      if (count === 1) {
        lastSignificantToken = '`';
      }
      continue;
    }

    if (char === '{') {
      count++;
      if (count === 1) {
        lastSignificantToken = '{';
      }
    } else if (char === '}') {
      count--;
      if (count === 0) {
        break;
      }
    } else if (count === 1) {
      if (char === ',') {
        lastSignificantToken = ',';
      } else if (!/\s/.test(char)) {
        lastSignificantToken = char;
      }
    }
  }

  if (revisionStart !== -1 && revisionEnd !== -1) {
    const newRevision = oldRevision + 1;
    const updated = str.slice(0, revisionStart) + String(newRevision) + str.slice(revisionEnd);
    return { updated, oldRevision, newRevision };
  }

  if (versionLineEnd === -1) {
    throw new Error(
      `Failed to bump revision for ${targetName}: neither revision nor version property found.`,
    );
  }

  const lineStart = str.lastIndexOf('\n', versionLineEnd - 1) + 1;
  const indentMatch = str.slice(lineStart, versionLineEnd).match(/^(\s*)/);
  const indent = indentMatch ? indentMatch[1] : '  ';
  const needsComma = str[versionLineEnd - 1] !== ',';
  const insertion = `${needsComma ? ',' : ''}\n${indent}revision: 1,`;
  const updated = str.slice(0, versionLineEnd) + insertion + str.slice(versionLineEnd);
  return { updated, oldRevision: 0, newRevision: 1 };
}

export function bumpRecipeRevisionContent(content: string): {
  updated: string;
  oldRevision: number;
  newRevision: number;
} {
  const recipeRootBraceIdx = findExportedRecipeRoot(content);
  if (recipeRootBraceIdx === -1) {
    throw new Error(`Failed to find recipe root object.`);
  }
  return bumpDirectObjectRevision(content, recipeRootBraceIdx, 'recipe');
}

export function bumpRecipeRevision(pkg: string): { oldRevision: number; newRevision: number } {
  const recipePath = resolve('pkg', pkg, 'recipe.ts');
  if (!existsSync(recipePath)) {
    console.error(`Error: Recipe at ${recipePath} does not exist.`);
    process.exit(1);
  }
  const raw = readFileSync(recipePath, 'utf-8');
  const { updated, oldRevision, newRevision } = bumpRecipeRevisionContent(raw);
  writeFileSync(recipePath, updated, 'utf-8');
  console.log(`✓ Bumped ${pkg} revision: ${oldRevision} -> ${newRevision}`);
  return { oldRevision, newRevision };
}

export function updateRecipeContent(
  content: string,
  newVersion: string,
  options: UpdateRecipeOptions = {},
): string {
  const recipeRootBraceIdx = findExportedRecipeRoot(content);
  if (recipeRootBraceIdx === -1) {
    throw new Error(`Failed to find recipe root object.`);
  }

  return updateDirectObjectProperties(content, recipeRootBraceIdx, newVersion, 'recipe', options);
}

export async function updateRecipe(
  pkg: string,
  newVersion: string,
  options: UpdateRecipeOptions = {},
): Promise<void> {
  const recipePath = resolve('pkg', pkg, 'recipe.ts');
  if (!existsSync(recipePath)) {
    console.error(`Error: Recipe at ${recipePath} does not exist.`);
    process.exit(1);
  }

  const raw = readFileSync(recipePath, 'utf-8');
  const updated = updateRecipeContent(raw, newVersion, options);
  writeFileSync(recipePath, updated, 'utf-8');

  console.log(`✓ Successfully updated ${pkg} to ${newVersion}`);
}

if (import.meta.main) {
  const args = process.argv.slice(2);
  if (args.length === 2 && args[0] === '--revbump') {
    bumpRecipeRevision(args[1]);
  } else if (args.length >= 2) {
    const positional: string[] = [];
    const options: UpdateRecipeOptions = {};
    for (let i = 0; i < args.length; i++) {
      const arg = args[i];
      if (arg === '--ref' && i + 1 < args.length) {
        options.ref = args[++i];
      } else if (arg === '--source' && i + 1 < args.length) {
        options.source = args[++i];
      } else if (arg === '--sha256' && i + 1 < args.length) {
        options.sha256 = args[++i];
      } else if (!arg.startsWith('--')) {
        positional.push(arg);
      }
    }
    if (positional.length !== 2) {
      console.error(
        'Usage: bun run scripts/cli/update_recipe.ts [--revbump] <pkg> [<new_version>] [--ref <ref>] [--source <url>] [--sha256 <hash>]',
      );
      process.exit(1);
    }
    await updateRecipe(positional[0], positional[1], options);
  } else {
    console.error(
      'Usage: bun run scripts/cli/update_recipe.ts [--revbump] <pkg> [<new_version>] [--ref <ref>] [--source <url>] [--sha256 <hash>]',
    );
    process.exit(1);
  }
}
