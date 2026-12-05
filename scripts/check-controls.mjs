import ts from "typescript";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const errors = [];
function visit(directory) {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) visit(path);
    else if (path.endsWith(".tsx")) {
      const source = ts.createSourceFile(
        path,
        readFileSync(path, "utf8"),
        ts.ScriptTarget.Latest,
        true,
        ts.ScriptKind.TSX,
      );
      function check(node) {
        if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
          const tag = node.tagName.getText(source);
          const attributes = node.attributes.properties.filter(
            ts.isJsxAttribute,
          );
          const type = attributes.find(
            (attribute) => attribute.name.getText(source) === "type",
          )?.initializer;
          const nativeType = type && ts.isStringLiteral(type) ? type.text : "";
          const forbidden =
            ["select", "datalist"].includes(tag) ||
            (tag === "input" &&
              [
                "date",
                "datetime-local",
                "month",
                "week",
                "time",
                "color",
                "range",
              ].includes(nativeType));
          if (forbidden)
            errors.push(
              `${path}: use a shared custom control for ${tag} ${nativeType}`,
            );
          if (
            tag === "input" &&
            nativeType === "file" &&
            path !== "src/components/controls/file.tsx"
          )
            errors.push(`${path}: use FileField for uploads`);
          if (
            tag === "form" &&
            !attributes.some(
              (attribute) => attribute.name.getText(source) === "noValidate",
            )
          )
            errors.push(
              `${path}: use FormSurface instead of native validation UI`,
            );
        }
        ts.forEachChild(node, check);
      }
      check(source);
    }
  }
}
visit("src");
if (errors.length) {
  console.error(errors.join("\n"));
  process.exit(1);
}
console.log("PASS: custom controls and validation surfaces");
