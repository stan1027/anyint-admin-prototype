import type { Model } from '$lib/types/index.js';

export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

export function modelToJson(model: Model): string {
  return JSON.stringify(model, null, 2);
}

export function generateCurlExample(model: Model): string {
  return `curl https://api.anyint.com/v1/chat/completions \\
  -H "Content-Type: application/json" \\
  -H "Authorization: Bearer YOUR_API_KEY" \\
  -d '{
    "model": "${model.modelName}",
    "messages": [
      {"role": "user", "content": "Hello!"}
    ],
    "max_tokens": 1024
  }'`;
}

export function generatePythonExample(model: Model): string {
  return `from openai import OpenAI

client = OpenAI(
    api_key="YOUR_API_KEY",
    base_url="https://api.anyint.com/v1"
)

response = client.chat.completions.create(
    model="${model.modelName}",
    messages=[
        {"role": "user", "content": "Hello!"}
    ],
    max_tokens=1024
)

print(response.choices[0].message.content)`;
}

export function generateNodeExample(model: Model): string {
  return `import OpenAI from 'openai';

const client = new OpenAI({
  apiKey: 'YOUR_API_KEY',
  baseURL: 'https://api.anyint.com/v1'
});

const response = await client.chat.completions.create({
  model: '${model.modelName}',
  messages: [
    { role: 'user', content: 'Hello!' }
  ],
  max_tokens: 1024
});

console.log(response.choices[0].message.content);`;
}
