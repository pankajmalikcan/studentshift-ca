export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    // 1. Handle /api/jobs requests using JSearch
    if (url.pathname === '/api/jobs') {
      const what = url.searchParams.get('what') || 'warehouse part time student';
      const where = url.searchParams.get('where') || 'Toronto, ON';
      const query = `${what} in ${where}, Canada`;

      const apiUrl = new URL('https://jsearch.p.rapidapi.com/search');
      apiUrl.searchParams.set('query', query);
      apiUrl.searchParams.set('page', '1');
      apiUrl.searchParams.set('num_pages', '1');
      apiUrl.searchParams.set('country', 'ca');
      apiUrl.searchParams.set('date_posted', 'week');

      try {
        const response = await fetch(apiUrl.toString(), {
          headers: {
            'X-RapidAPI-Key': env.RAPIDAPI_KEY,
            'X-RapidAPI-Host': 'jsearch.p.rapidapi.com',
          },
        });

        if (!response.ok) {
          const details = await response.text();
          return new Response(
            JSON.stringify({ error: `JSearch error (${response.status})`, details }),
            { status: response.status, headers: { 'Content-Type': 'application/json' } }
          );
        }

        const data = await response.json();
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
          headers: {
            'Content-Type': 'application/json',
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

    // 2. Serve your static website (public/index.html) for all other URLs
    return env.ASSETS.fetch(request);
  },
};
