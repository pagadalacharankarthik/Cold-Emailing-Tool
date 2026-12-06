"use client";

interface TransformersModule {
  pipeline: (
    task: string,
    model: string
  ) => Promise<
    (
      input: string,
      options?: Record<string, unknown>
    ) => Promise<Array<{ generated_text?: string }> | { generated_text?: string }>
  >;
}

/**
 * Strictly optional, browser-only local AI polish using Transformers.js.
 * Loaded dynamically from jsDelivr CDN only when the user explicitly clicks
 * "Polish with local AI", keeping the repo and Next.js build free of large
 * vendored ONNX/WASM bundles.
 */
export async function polishEmailWithBrowserAI(
  subject: string,
  body: string
): Promise<{ subject: string; body: string }> {
  if (typeof window === "undefined") {
    throw new Error("Local AI polish runs only in the browser.");
  }

  const dynamicImport = new Function(
    "moduleUrl",
    "return import(moduleUrl)"
  ) as (moduleUrl: string) => Promise<TransformersModule>;

  const { pipeline } = await dynamicImport(
    "https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.5.1/dist/transformers.web.min.mjs"
  );

  const generator = await pipeline(
    "text2text-generation",
    "Xenova/flan-t5-small"
  );

  const prompt = `Improve clarity and flow of this short cold email while keeping EVERY fact, name, company, and college unchanged and staying under 115 words:\n\n${body}`;

  const output = await generator(prompt, {
    max_new_tokens: 180,
    do_sample: false,
  });

  const first = Array.isArray(output) ? output[0] : output;
  const generatedText =
    typeof first?.generated_text === "string"
      ? first.generated_text.trim()
      : "";

  if (!generatedText || generatedText.length < 25) {
    throw new Error(
      "Local browser model returned an incomplete rewrite. Keeping your deterministic draft."
    );
  }

  return {
    subject,
    body: generatedText,
  };
}
