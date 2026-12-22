const cache = new Map();
const SIX_HOURS = 6 * 60 * 60 * 1000; // be polite to free APIs

async function getJSON(url) {
  const hit = cache.get(url);
  if (hit && Date.now() - hit.time < SIX_HOURS) return hit.data;
  const res = await fetch(url, { signal: AbortSignal.timeout(10000) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  if (cache.size > 200) cache.clear();
  cache.set(url, { time: Date.now(), data });
  return data;
}

const clean = (html = '') => html.replace(/&lt;/g, '<').replace(/&gt;/g, '>')
  .replace(/<[^>]*>/g, ' ').replace(/&#8217;/g, "'").replace(/&#8211;/g, '-')
  .replace(/&amp;/g, '&').replace(/&[#\w]+;/g, ' ').replace(/\s+/g, ' ').trim();

// Every source returns this same shape
const item = (category, source, id, title, provider, description, url, extra = {}) => ({
  externalId: `${source}-${id}`, category, source, url,
  title: clean(title), provider: clean(provider), description: clean(description),
  location: '', tags: [], deadline: null, postedAt: null, ...extra,
});

async function adzuna(category, q, location, company) {
  const { ADZUNA_APP_ID: id, ADZUNA_APP_KEY: key, ADZUNA_COUNTRY: country = 'in' } = process.env;
  if (!id || !key) return [];
  const keywords = [category === 'internship' ? 'internship' : '', q, company].filter(Boolean).join(' ');
  const params = new URLSearchParams({ app_id: id, app_key: key, results_per_page: 30,
    what: keywords, where: location });
  const data = await getJSON(`https://api.adzuna.com/v1/api/jobs/${country}/search/1?${params}`);
  return data.results.map(j => item(category, 'Adzuna', j.id, j.title, j.company?.display_name,
    j.description, j.redirect_url, { location: (j.location?.area || []).join(', '), postedAt: j.created || null }));
}

async function arbeitnow(category) {
  const data = await getJSON('https://www.arbeitnow.com/api/job-board-api');
  return data.data.map(j => item(category, 'Arbeitnow', j.slug, j.title, j.company_name,
    j.description, j.url, {
      location: j.location, tags: [...j.tags, ...j.job_types], postedAt: j.created_at || null,
    }));
}

async function remotive(category) {
  const data = await getJSON('https://remotive.com/api/remote-jobs');
  return data.jobs.map(j => item(category, 'Remotive', j.id, j.title, j.company_name,
    j.description, j.url, {
      location: `Remote, ${j.candidate_required_location}`, tags: j.tags, postedAt: j.publication_date || null,
    }));
}

async function coursera(q) {
  const params = new URLSearchParams({ fields: 'description,partnerIds', includes: 'partnerIds', limit: 40 });
  if (q) { params.set('q', 'search'); params.set('query', q); }
  const data = await getJSON(`https://api.coursera.org/api/courses.v1?${params}`);
  const partners = data.linked?.['partners.v1'] || [];
  return data.elements.map(c => item('course', 'Coursera', c.id, c.name,
    partners.find(p => p.id === c.partnerIds?.[0])?.name || 'Coursera', c.description,
    `https://www.coursera.org/learn/${c.slug}`, { location: 'Online' }));
}

async function codeforces() {
  const data = await getJSON('https://codeforces.com/api/contest.list');
  return data.result.filter(c => c.phase === 'BEFORE').map(c => {
    const start = new Date(c.startTimeSeconds * 1000);
    return item('competition', 'Codeforces', c.id, c.name, 'Codeforces',
      `Programming contest starting ${start.toUTCString()}.`,
      `https://codeforces.com/contests/${c.id}`,
      { location: 'Online', tags: ['programming'], deadline: start.toISOString() });
  });
}

async function scholarships(q) {
  const url = process.env.SCHOLARSHIP_API_URL || 'https://opportunitydesk.org/wp-json/wp/v2/posts';
  const params = new URLSearchParams({ search: `scholarship ${q}`.trim(), per_page: 30 });
  const data = await getJSON(`${url}?${params}`);
  return data.map(p => item('scholarship', new URL(url).hostname, p.id, p.title.rendered,
    new URL(url).hostname, p.excerpt.rendered, p.link));
}

const isIntern = o => /\bintern(ship)?\b/i.test(`${o.title} ${o.tags.join(' ')}`);
const has = (text, word) => text.toLowerCase().includes(word.toLowerCase().trim());

export async function search({
  category = 'all', q = '', location = '', qualification = '', skills = '', deadline = '', company = '',
}) {
  const wanted = c => category === 'all' || category === c;
  const tasks = []; // [name, promise, needsKeywordFilter]
  for (const c of ['job', 'internship']) {
    if (!wanted(c)) continue;
    const only = list => (c === 'internship' ? list.filter(isIntern) : list.filter(o => !isIntern(o)));
    tasks.push(['Adzuna', adzuna(c, q, location, company), false]);
    tasks.push(['Arbeitnow', arbeitnow(c).then(only), true]);
    tasks.push(['Remotive', remotive(c).then(only), true]);
  }
  if (wanted('course')) tasks.push(['Coursera', coursera(q), false]);
  if (wanted('competition')) tasks.push(['Codeforces', codeforces(), true]);
  if (wanted('scholarship')) tasks.push(['Scholarships', scholarships(q), false]);

  const settled = await Promise.allSettled(tasks.map(t => t[1]));
  const warnings = new Set();
  const groups = settled.map((r, i) => {
    const [name, , filterByQ] = tasks[i];
    if (r.status === 'rejected') { warnings.add(`${name} is unavailable right now.`); return []; }
    return r.value.filter(o => {
      const text = `${o.title} ${o.provider} ${o.description} ${o.tags.join(' ')}`;
      return (!filterByQ || !q || has(text, q))
        && (!location || has(o.location, location))
        && (!company || has(o.provider, company))
        && (!qualification || has(text, qualification))
        && skills.split(',').filter(s => s.trim()).every(s => has(text, s))
        && (!deadline || (o.deadline && o.deadline.slice(0, 10) <= deadline));
    }).slice(0, 20);
  });
  // Take turns between sources so one does not fill the whole page
  const results = [];
  for (let i = 0; i < 20; i++) for (const g of groups) if (g[i]) results.push(g[i]);
  return { results, warnings: [...warnings] };
}
