exports.handler = async (event) => {
  const reply = (statusCode, data) => ({
    statusCode,
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "no-store"
    },
    body: JSON.stringify(data)
  });

  if (event.httpMethod !== "POST") {
    return reply(405, {
      error: "Method not allowed"
    });
  }

  const apiKey = process.env.OPENAI_API_KEY;

  if (!apiKey) {
    return reply(503, {
      error: "API key is missing"
    });
  }

  if (!event.clientContext?.user) {
    return reply(401, {
      error: "Login required"
    });
  }

  try {
    const body = JSON.parse(event.body || "{}");

    const scene = String(
      body.prompt || body.scene || ""
    ).trim().slice(0, 1500);

    if (!scene) {
      return reply(400, {
        error: "Scene is empty"
      });
    }

    const prompt = `
Create a realistic cinematic illustration
for a fictional interactive story.

Story scene: ${scene}

Use realistic lighting, expressive faces,
natural poses, detailed backgrounds,
and beautiful cinematic composition.

All characters must be appropriately
clothed. No nudity or explicit content.
No text or watermark.
`;

    const response = await fetch(
      "https://api.openai.com/v1/images/generations",
      {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${apiKey}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          model: process.env.OPENAI_IMAGE_MODEL || "gpt-image-1",
          prompt: prompt,
          size: "1024x1024",
          quality: "low",
          n: 1
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      return reply(502, {
        error: "Image generation failed"
      });
    }

    const image = data.data?.[0]?.b64_json;

    if (!image) {
      return reply(502, {
        error: "Image not received"
      });
    }

    const url = "data:image/png;base64," + image;

    return reply(200, {
      image: url,
      url: url
    });

  } catch (error) {
    return reply(500, {
      error: "Image server error"
    });
  }
};
