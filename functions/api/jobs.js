export async function onRequestGet(context) {
  const { request, env } = context;

  // 1. Verify the secret is properly bound in Cloudflare
  if (!env.RAPIDAPI_KEY) {
    return new Response(
      JSON.stringify({ error: "RAPIDAPI_KEY is missing from Cloudflare environment variables." }),
      {
        status: 500,
        headers: { "Content-Type": "application/json" },
      }
    );
  }

  // 2. Read optional query parameters from your frontend (e.g., /api/jobs?query=part+time&location=Canada)
  const url = new URL(request.url);
  const query = url.searchParams.get("query") || "student part time jobs in Canada";
  const page = url.searchParams.get("page") || "1";

  // 3. Configure your RapidAPI endpoint (defaulting to JSearch)
  const rapidApiHost = "jsearch.p.rapidapi.com";
  const apiUrl = `https://${rapidApiHost}/search?query=${encodeURIComponent(query)}&page=${encodeURIComponent(page)}&num_pages=1`;

  try {
    const response = await fetch(apiUrl, {
      method: "GET",
      headers: {
        "X-RapidAPI-Key": env.RAPIDAPI_KEY,
        "X-RapidAPI-Host": rapidApiHost,
      },
    });

    if (!response.ok) {
      const errorText = await response.text();
      return new Response(
        JSON.stringify({
          error: `RapidAPI request failed with status ${response.status}`,
          details: errorText,
        }),
        {
          status: response.status,
          headers: { "Content-Type": "application/json" },
        }
      );
    }

    const data = await response.json();

    return new Response(JSON.stringify(data), {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        // Cache results at the edge for 10 minutes to save RapidAPI quota
        "Cache-Control": "public, max-age=600",
      },
    });
  } catch (err) {
    return new Response(
      JSON.stringify({ error: "Internal server error fetching jobs", message: err.message }),
      {
        status: 500,
        headers: { "Content-Type": "application/json" },
      }
    );
  }
}
