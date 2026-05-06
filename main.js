import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

// Load .env
const __dirname = path.dirname(fileURLToPath(import.meta.url));

function loadEnv(envPath = path.join(__dirname, ".env")) {
  if (!fs.existsSync(envPath)) return;
 
  const lines = fs.readFileSync(envPath, "utf8").split("\n");
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#") || !trimmed.includes("=")) continue;
 
    const [key, ...rest] = trimmed.split("=");
    const value = rest.join("=").trim().replace(/^["']|["']$/g, "");
 
    if (!(key.trim() in process.env)) {
      process.env[key.trim()] = value;
    }
  }
}
 
// Core function
async function generate(prompt) {
  const apiKey = process.env.OPENROUTER_API_KEY?.trim();
  const model = process.env.MODEL_NAME?.trim();
 
  if (!apiKey) {
    throw new Error(
      "OPENROUTER_API_KEY is not set. Add it to your .env file or export it in your shell."
    );
  }
  if (!model) {
    throw new Error(
      "MODEL_NAME is not set. Add it to your .env file or export it in your shell."
    );
  }
 
  const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      messages: [{ role: "user", content: prompt }],
    }),
  });
 
  if (!response.ok) {
    const errorBody = await response.text();
    throw new Error(`OpenRouter returned HTTP ${response.status}: ${errorBody}`);
  }
 
  const data = await response.json();
 
  const reply = data?.choices?.[0]?.message?.content;
  if (reply === undefined) {
    throw new Error(`Unexpected response shape from OpenRouter: ${JSON.stringify(data)}`);
  }
 
  return reply;
}
 
// CLI entry point
async function main() {
  loadEnv();
 
  const args = process.argv.slice(2);
 
  if (args.length === 0) {
    console.error('Usage: node main.js "<your prompt here>"');
    process.exit(1);
  }
 
  const prompt = args.join(" ");
 
  try {
    const response = await generate(prompt);
    console.log(response);
  } catch (err) {
    console.error(`Error: ${err.message}`);
    process.exit(1);
  }
}
 
main();