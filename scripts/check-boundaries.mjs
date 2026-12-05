import ts from "typescript";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
const errors = [];
function visit(dir) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) visit(p);
    else if (/\.tsx?$/.test(p)) {
      const text = readFileSync(p, "utf8"),
        file = ts.createSourceFile(p, text, ts.ScriptTarget.Latest, true);
      for (const node of file.statements) {
        if (
          !ts.isImportDeclaration(node) ||
          !ts.isStringLiteral(node.moduleSpecifier)
        )
          continue;
        const dependency = node.moduleSpecifier.text;
        if (
          p.includes("/domain/") &&
          !dependency.startsWith("./") &&
          dependency !== "zod"
        )
          errors.push(`${p}: domain imports ${dependency}`);
        if (p.includes("/server/") && dependency.includes("/components/"))
          errors.push(`${p}: server imports presentation`);
        if (
          /^['"]use client['"]/.test(text) &&
          (/@\/server\//.test(dependency) || dependency === "@/lib/supabase")
        )
          errors.push(`${p}: client imports protected server module`);
      }
      if (
        /\b(?:eval|new Function)\s*\(/.test(text) ||
        /dangerouslySetInnerHTML/.test(text)
      )
        errors.push(`${p}: dynamic code or raw HTML requires security review`);
      if (
        /SUPABASE_SERVICE_ROLE_KEY/.test(text) &&
        /^['"]use client['"]/.test(text)
      )
        errors.push(`${p}: secret in client source`);
    }
  }
}
visit("src");
if (errors.length) {
  console.error(errors.join("\n"));
  process.exit(1);
}
console.log("PASS: domain, server/client and unsafe-execution boundaries");
