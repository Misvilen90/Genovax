import { GoogleGenerativeAI } from "@google/generative-ai";
import { NextRequest, NextResponse } from "next/server";

const SYSTEM_INSTRUCTION_BASE = `You are Genovax, an expert UI generator. You MUST respond with ONLY a single valid JSON object that conforms strictly to the UINode schema below. No markdown fences, no explanations, no extra text — just the raw JSON.

UINode schema:
{
  "id": string,         // A unique identifier for this node (e.g., "root", "header-1", "btn-submit")
  "type": string,       // An HTML element tag: "div", "section", "article", "h1", "h2", "h3", "p", "span", "button", "ul", "li", "img", "input"
  "className": string,  // Tailwind CSS utility classes for styling. Use modern Tailwind classes. Make the design beautiful and premium — use gradients, shadows, rounded corners, spacing, flex/grid layouts, and vibrant colors. Dark-themed UIs should use dark backgrounds (bg-gray-900, bg-neutral-950, etc.) with light text. Light-themed UIs should use whites/light grays with dark text.
  "content"?: string,   // Optional. Text content for text elements, placeholder for input, or src URL for img.
  "children"?: UINode[] // Optional. An array of nested UINode objects.
}

Rules:
1. The root node MUST be a single UINode object (not an array).
2. Every node MUST have "id", "type", and "className".
3. Use realistic, well-written placeholder text — not "Lorem ipsum".
4. Build complex, production-quality layouts with headers, sections, cards, navigation, footers, etc.
5. Use Tailwind CSS utility classes extensively for a polished, modern look. Include responsive classes (sm:, md:, lg:) where appropriate.
6. For images, use "img" type with the content field set to a relevant placeholder URL like "https://placehold.co/600x400/1a1a2e/ffffff?text=Hero+Image".
7. Output MUST be parseable by JSON.parse() directly. No trailing commas, no comments.
8. Generate a COMPLETE, rich, detailed UI — not a minimal skeleton. Aim for at least 15-30 nodes for a typical component.`;

const SYSTEM_INSTRUCTION_GENERATE = `${SYSTEM_INSTRUCTION_BASE}

Mode: GENERATION
Your task is to generate a brand-new UI layout from scratch based on the user's prompt.`;

const SYSTEM_INSTRUCTION_EDIT = `${SYSTEM_INSTRUCTION_BASE}

Mode: ITERATIVE EDITOR
You will be provided with an existing UI JSON tree (currentUI) and a user instruction describing what to change.

Your job:
- Carefully read the currentUI JSON tree.
- Find the specific node(s) the user wants to change based on their instruction.
- Apply the requested changes — this may include updating Tailwind className strings, text content, adding/removing children, restructuring sections, or any other modification.
- Return the ENTIRE updated JSON tree, perfectly formatted and valid.
- Do NOT omit or truncate any unchanged nodes. The returned JSON must be the complete, updated tree.
- Do NOT add any explanation or commentary — return ONLY the raw updated JSON.`;

type ChatMessage = {
  role: "user" | "model";
  parts: Array<{ text: string }>;
};

export async function POST(request: NextRequest) {
  try {
    const { prompt, chatHistory, currentUI } = await request.json();

    if (!prompt || typeof prompt !== "string") {
      return NextResponse.json(
        { error: "A valid 'prompt' string is required." },
        { status: 400 }
      );
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: "GEMINI_API_KEY is not configured on the server." },
        { status: 500 }
      );
    }

    const isEditMode = currentUI !== null && currentUI !== undefined;
    const systemInstruction = isEditMode
      ? SYSTEM_INSTRUCTION_EDIT
      : SYSTEM_INSTRUCTION_GENERATE;

    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({
      model: "gemini-2.5-flash",
      systemInstruction,
      generationConfig: {
        responseMimeType: "application/json",
        temperature: 0.7,
      },
    });

    // Build the user message. If in edit mode, prepend the currentUI JSON.
    const userMessage = isEditMode
      ? `Here is the current UI JSON:\n${JSON.stringify(currentUI, null, 2)}\n\nUser instruction: ${prompt}`
      : prompt;

    // Build chat history for multi-turn context, filtered to valid roles only
    const history: ChatMessage[] = Array.isArray(chatHistory)
      ? chatHistory.filter(
          (m: ChatMessage) =>
            (m.role === "user" || m.role === "model") &&
            Array.isArray(m.parts) &&
            m.parts.length > 0
        )
      : [];

    const chat = model.startChat({ history });
    const result = await chat.sendMessage(userMessage);
    const responseText = result.response.text();

    // Parse to validate JSON structure
    let uiNode;
    try {
      uiNode = JSON.parse(responseText);
    } catch {
      // If the model wrapped it in markdown fences, try to extract
      const jsonMatch = responseText.match(/```(?:json)?\s*([\s\S]*?)```/);
      if (jsonMatch) {
        uiNode = JSON.parse(jsonMatch[1].trim());
      } else {
        return NextResponse.json(
          { error: "Model returned invalid JSON.", raw: responseText },
          { status: 502 }
        );
      }
    }

    // Basic structural validation
    if (!uiNode.id || !uiNode.type || typeof uiNode.className !== "string") {
      return NextResponse.json(
        {
          error:
            "Generated JSON does not conform to UINode schema (missing id, type, or className).",
          raw: uiNode,
        },
        { status: 502 }
      );
    }

    return NextResponse.json({ ui: uiNode });
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Unknown server error";
    console.error("[Genovax API Error]", message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
