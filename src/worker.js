export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    // Handle /api/jobs
    if (url.pathname === "/api/jobs") {
      if (!env.RAPIDAPI_KEY) {
        return new Response(
          JSON.stringify({ error: "RAPIDAPI_KEY is missing from Worker secrets" }),
          { status: 500, headers: { "Content-Type": "application/json" } }
        );
      }

      const query = url.searchParams.get("query") || "student part time jobs in Canada";
      const page = url.searchParams.get("page") || "1";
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

        const rawText = await response.text();

        if (!response.ok) {
          return new Response(
            JSON.stringify({
              error: `JSearch returned HTTP ${response.status}`,
              details: rawText,
            }),
            { status: response.status, headers: { "Content-Type": "application/json" } }
          );
        }

        return new Response(rawText, {
          status: 200,
          headers: {
            "Content-Type": "application/json",
            "Cache-Control": "public, max-age=600",
          },
        });
      } catch (err) {
        return new Response(
          JSON.stringify({ error: "Worker fetch exception", message: err.message }),
          { status: 500, headers: { "Content-Type": "application/json" } }
        );
      }
    }

    // Serve static files from ./public
    return env.ASSETS.fetch(request);
  },
};
