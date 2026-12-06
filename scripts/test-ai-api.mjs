const baseUrl = (process.env.MOMENTIQ_BASE_URL || "http://localhost:3000").replace(/\/$/, "");
const endpoint = `${baseUrl}/api/ai/generate`;

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

async function postJson(body) {
  return fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

try {
  console.log(`Checking Momentiq AI API at ${endpoint}`);

  const invalidResponse = await postJson({ type: "not-an-experience", details: {} });
  assert(invalidResponse.status === 400, `Expected invalid input to return 400; got ${invalidResponse.status}.`);
  console.log("PASS invalid input is rejected with HTTP 400");

  const generationResponse = await postJson({
    type: "year-wrapped",
    details: {
      recipientName: "Alex",
      year: "2026",
      moments: "Started a new course, visited Jaipur with my cousins, and finally learned to drive.",
      chaosMoment: "We took a wrong turn and found a tiny roadside café.",
      tone: "Funny and self-aware",
    },
  });

  const responseBody = await generationResponse.json().catch(() => ({}));
  if (!generationResponse.ok) {
    throw new Error(`AI generation failed with HTTP ${generationResponse.status}: ${responseBody.error || "No error details returned."}`);
  }

  const generated = responseBody?.experience;
  assert(generated?.type === "year-wrapped", "Response is missing the requested experience type.");
  assert(typeof generated?.content?.title === "string", "Response is missing the generated title.");
  assert(Array.isArray(generated?.content?.slides) && generated.content.slides.length >= 3, "Response must include at least three Wrapped slides.");
  console.log(`PASS generation returned ${generated.content.slides.length} validated slides: ${generated.content.title}`);
} catch (error) {
  console.error(`FAIL ${error instanceof Error ? error.message : "Unknown API test failure."}`);
  process.exitCode = 1;
}
