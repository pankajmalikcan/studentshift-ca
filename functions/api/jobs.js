export async function onRequestGet(context) {
  const { request, env } = context;
  const url = new URL(request.url);

  const what = url.searchParams.get('what') || 'warehouse part time student';
  const where = url.searchParams.get('where') || 'Toronto, ON';

  // Combine keyword + location into JSearch's query string
  const query = `${what} in ${where}, Canada`;

  const apiUrl = new URL('https://jsearch.p.rapidapi.com/search');
  apiUrl.searchParams.set('query', query);
  apiUrl.searchParams.set('page', '1');
  apiUrl.searchParams.set('num_pages', '1'); // Keeps RapidAPI request usage to 1 call per search
  apiUrl.searchParams.set('country', 'ca');
  apiUrl.searchParams.set('date_posted', 'week'); // Only fresh jobs so links don't land on expired pages

  try {
    const response = await fetch(apiUrl.toString(), {
      method: 'GET',
      headers: {
        'X-RapidAPI-Key': env.RAPIDAPI_KEY,
        'X-RapidAPI-Host': 'jsearch.p.rapidapi.com',
      },
    });

    if (!response.ok) {
      const errorText = await response.text();
      return new Response(
        JSON.stringify({ error: `JSearch API error (${response.status})`, details: errorText }),
        { status: response.status, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const data = await response.json();

    // Map JSearch fields to the exact JSON format your frontend already expects
    const results = (data.data || []).map((job) => {
      const locationParts = [job.job_city, job.job_state].filter(Boolean);
      const salary =
        job.job_min_salary && job.job_max_salary
          ? `${job.job_salary_currency || 'CAD'} $${job.job_min_salary}–$${job.job_max_salary}${job.job_salary_period ? ` / ${job.job_salary_period}` : ''}`
          : '';

      return {
        title: job.job_title,
        company: job.employer_name || 'Hiring Employer',
        location: locationParts.join(', ') || where,
        salary,
        description: (job.job_description || '').slice(0, 280).trim() + '...',
        applyUrl: job.job_apply_link || job.job_google_link,
        source: job.job_publisher || 'Employer Site',
      };
    });

    return new Response(JSON.stringify({ results }), {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        // Cache at Cloudflare's edge for 1 hour to protect your 200/month free RapidAPI quota
        'Cache-Control': 'public, max-age=3600, s-maxage=3600',
      },
    });
  } catch (err) {
    return new Response(
      JSON.stringify({ error: 'Failed to fetch jobs from JSearch' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
}
