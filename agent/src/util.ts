import * as fs from "fs";
import * as path from "path";

export function loadPrompt(promptName: "ecommerce"): string {
  const promptPath = path.join(
    __dirname,
    "/prompts",
    `${promptName}.prompt.md`,
  );
  return fs.readFileSync(promptPath, "utf-8");
}
