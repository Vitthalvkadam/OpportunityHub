import { useEffect, useState } from 'react';
import { api } from './api';
import Card from './Card';
import Auth from './Auth';

const CATEGORIES = [['all', 'All', '✨'], ['job', 'Jobs', '💼'], ['internship', 'Internships', '🎓'],
  ['scholarship', 'Scholarships', '🏅'], ['course', 'Courses', '📚'], ['competition', 'Competitions', '🏆']];
const COMPANIES = ['Amazon', 'Google', 'Microsoft', 'Apple', 'Meta', 'NVIDIA', 'Adobe', 'Netflix', 'Salesforce', 'Uber'];
const STATUSES = ['Saved', 'Applied', 'Interview', 'Accepted', 'Rejected'];
const EMPTY = { q: '', location: '', qualification: '', skills: '', deadline: '', company: '' };

function dateValue(value) {
  if (!value) return null;
  const time = Date.parse(value);
  return Number.isNaN(time) ? null : time;
}

function sortResults(results, sort) {
  const sorted = [...results];
  if (sort === 'recommended') return sorted;

  return sorted.sort((first, second) => {
    const firstDate = dateValue(sort === 'deadline' ? first.deadline : first.postedAt);
    const secondDate = dateValue(sort === 'deadline' ? second.deadline : second.postedAt);
    if (firstDate === null) return secondDate === null ? 0 : 1;
    if (secondDate === null) return -1;
    return sort === 'deadline' ? firstDate - secondDate : secondDate - firstDate;
  });
}

function loadUser() {
  try { return JSON.parse(localStorage.getItem('user')); } catch { return null; }
}

export default function App() {
  const [page, setPage] = useState('search');
  const [user, setUser] = useState(loadUser);
  const [form, setForm] = useState(EMPTY);
  const [query, setQuery] = useState({ ...EMPTY, category: 'all' });
  const [data, setData] = useState({ results: [], warnings: [] });
  const [saved, setSaved] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchError, setSearchError] = useState('');
  const [retryCount, setRetryCount] = useState(0);
  const [sort, setSort] = useState('recommended');
  const [tab, setTab] = useState('All');

  function login(u) { localStorage.setItem('user', JSON.stringify(u)); setUser(u); setPage('search'); setError(''); }
  function logout() { localStorage.removeItem('user'); setUser(null); setSaved([]); setPage('search'); }
  function handle(err) {
    if (err.status === 401) { logout(); setPage('login'); }
    setError(err.message);
  }

  useEffect(() => {
    let stale = false; // ignore replies from older searches
    setLoading(true); setSearchError('');
    api(`/opportunities?${new URLSearchParams(query)}`)
      .then(d => !stale && setData(d))
      .catch(e => !stale && (setData({ results: [], warnings: [] }), setSearchError(e.message)))
      .finally(() => !stale && setLoading(false));
    return () => { stale = true; };
  }, [query, retryCount]);

  useEffect(() => {
    if (user) api('/saved', { token: user.token }).then(setSaved).catch(handle);
  }, [user]);

  async function toggleSave(item) {
    if (!user) return setPage('login');
    const found = saved.find(s => s.externalId === item.externalId);
    try {
      if (found) await remove(found._id);
      else {
        const doc = await api('/saved', { method: 'POST', body: item, token: user.token });
        setSaved(list => [doc, ...list]);
      }
    } catch (e) { handle(e); }
  }
  async function remove(id) {
    try {
      await api(`/saved/${id}`, { method: 'DELETE', token: user.token });
      setSaved(list => list.filter(s => s._id !== id));
    } catch (e) { handle(e); }
  }
  async function setStatus(id, status) {
    try {
      const doc = await api(`/saved/${id}`, { method: 'PATCH', body: { status }, token: user.token });
      setSaved(list => list.map(s => (s._id === id ? doc : s)));
    } catch (e) { handle(e); }
  }

  const submit = e => { e.preventDefault(); setPage('search'); setQuery({ ...form, category: query.category }); };
  const input = (key, placeholder, type = 'text') => (
    <input type={type} aria-label={placeholder} placeholder={placeholder} value={form[key]}
      onChange={e => setForm({ ...form, [key]: e.target.value })} />
  );
  const nav = (id, label) => (
    <button onClick={() => { setPage(id); setError(''); }}
      className={`nav-button ${page === id ? 'selected' : ''}`}>
      {label}
    </button>
  );
  const grid = 'result-grid';
  const shown = saved.filter(s => tab === 'All' || s.status === tab);
  const results = sortResults(data.results, sort);

  return (
    <div className="app-shell">
      <header className="site-header">
        <div className="brand">
          <span className="brand-name">OpportunityHub</span>
          <span className="brand-caption">Find your next step</span>
        </div>
        <nav className="site-nav">
          {nav('search', 'Discover')}
          {nav('dashboard', `My dashboard (${saved.length})`)}
          {user
            ? <button onClick={logout} className="nav-button">Log out ({user.name})</button>
            : nav('login', 'Log in / Register')}
        </nav>
      </header>

      <main className="main-content">
        {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}

        {page === 'login' && <Auth onLogin={login} />}

        {page === 'search' && <>
          <section className="hero">
            <p className="eyebrow">OPPORTUNITIES, ALL IN ONE PLACE</p>
            <h1>Find a path that feels right for you.</h1>
            <p>Explore jobs, internships, scholarships, courses and competitions.</p>
            <div className="hero-route" aria-hidden="true">
              <span className="route-start"></span>
              <span className="route-line"></span>
              <span className="route-end">✦</span>
            </div>
          </section>

          <form onSubmit={submit} className="search-form">
            <div className="search-row">
              {input('q', 'Search by title or keyword')}
              <button className="btn">Search</button>
            </div>
            <div className="card filter-panel">
              <h2 className="filter-title">Refine your search</h2>
              <div className="filter-grid">
                {input('location', 'Location, e.g. Pune')}
                {input('qualification', 'Qualification, e.g. B.Tech')}
                {input('skills', 'Skills, e.g. react, sql')}
                <label className="filter-field">Company
                  <select value={form.company} onChange={e => setForm({ ...form, company: e.target.value })}>
                    <option value="">Any company</option>
                    {COMPANIES.map(company => <option key={company}>{company}</option>)}
                  </select>
                </label>
                <label className="deadline-field">Deadline on or before {input('deadline', 'Deadline', 'date')}</label>
              </div>
              <div className="filter-actions">
                <button className="btn">Apply filters</button>
                <button type="button" className="btn-light"
                  onClick={() => { setForm(EMPTY); setQuery({ ...EMPTY, category: 'all' }); }}>Clear filters</button>
              </div>
            </div>
          </form>

          <div className="category-list">
            {CATEGORIES.map(([id, label, icon]) => (
              <button key={id} onClick={() => setQuery({ ...form, category: id })}
                className={`category-button ${query.category === id ? 'selected' : ''}`}>
                <span className="category-icon">{icon}</span>
                <span>{label}</span>
              </button>
            ))}
          </div>

          <section className="results-section">
            <div className="results-heading">
              <h2 className="section-title">Explore opportunities</h2>
              <label className="sort-control">Sort by
                <select value={sort} onChange={e => setSort(e.target.value)}>
                  <option value="recommended">Recommended</option>
                  <option value="newest">Newest first</option>
                  <option value="deadline">Deadline soonest</option>
                </select>
              </label>
            </div>
            {query.deadline && <p className="text-sm text-slate-500">Only listings that publish a deadline are shown.</p>}
            {data.warnings.map(w => <p key={w} className="text-sm text-amber-700">{w}</p>)}
            {loading ? <p role="status">Loading opportunities…</p>
              : searchError ? <div className="search-error" role="alert">
                  <p>{searchError}</p>
                  <button className="btn-light" onClick={() => setRetryCount(retryCount + 1)}>Try again</button>
                </div>
              : results.length === 0 ? <p>No matches. Try clearing a filter or using a broader keyword.</p>
              : <div className={grid}>
                  {results.map(item => (
                    <Card key={`${item.category}-${item.externalId}`} item={item}>
                      <button className="btn-light" onClick={() => toggleSave(item)}>
                        {saved.some(s => s.externalId === item.externalId) ? '★ Saved' : '☆ Save'}
                      </button>
                    </Card>
                  ))}
                </div>}
          </section>
        </>}

        {page === 'dashboard' && (!user
          ? <div className="card">Log in to see your saved opportunities.
              <button className="btn ml-3" onClick={() => setPage('login')}>Log in</button></div>
          : <>
              <h2 className="section-title">My dashboard</h2>
              <div className="flex flex-wrap gap-2">
                {['All', ...STATUSES].map(s => (
                  <button key={s} onClick={() => setTab(s)} className={tab === s ? 'btn' : 'btn-light'}>
                    {s} ({s === 'All' ? saved.length : saved.filter(x => x.status === s).length})
                  </button>
                ))}
              </div>
              {shown.length === 0 && <p>Nothing here yet. Save opportunities from Discover.</p>}
              <div className={grid}>
                {shown.map(item => (
                  <Card key={item._id} item={item}>
                    <select className="!w-auto" aria-label="Application status" value={item.status}
                      onChange={e => setStatus(item._id, e.target.value)}>
                      {STATUSES.map(s => <option key={s}>{s}</option>)}
                    </select>
                    <button className="btn-light" onClick={() => remove(item._id)}>Remove</button>
                  </Card>
                ))}
              </div>
            </>)}
      </main>
    </div>
  );
}
