function getDeadlineInfo(value) {
  if (!value) return { text: 'Deadline: check original page', urgent: false, passed: false };

  const deadline = new Date(value);
  if (Number.isNaN(deadline.getTime()))
    return { text: `Deadline: ${value}`, urgent: false, passed: false };

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  deadline.setHours(0, 0, 0, 0);
  const daysLeft = Math.ceil((deadline.getTime() - today.getTime()) / (24 * 60 * 60 * 1000));
  const date = deadline.toLocaleDateString();

  if (daysLeft < 0) return { text: `Deadline passed: ${date}`, urgent: false, passed: true };
  if (daysLeft === 0) return { text: 'Deadline today', urgent: true, passed: false };
  if (daysLeft === 1) return { text: 'Deadline tomorrow', urgent: true, passed: false };
  if (daysLeft <= 7) return { text: `Deadline in ${daysLeft} days`, urgent: true, passed: false };
  return { text: `Deadline: ${date}`, urgent: false, passed: false };
}

export default function Card({ item, children }) {
  const deadline = getDeadlineInfo(item.deadline);

  return (
    <article className="card flex flex-col gap-2">
      <div className="flex justify-between text-xs">
        <span className="rounded-full bg-indigo-50 px-2 py-1 capitalize text-indigo-700">{item.category}</span>
        <span className="text-slate-500">Source: {item.source}</span>
      </div>
      <h3 className="font-semibold">{item.title}</h3>
      <p className="text-sm text-violet-700">{item.provider}</p>
      <p className="line-clamp-3 text-sm text-slate-600">{item.description}</p>
      <p className="text-xs text-slate-500">
        {item.location || 'Location not listed'}
      </p>
      <p className={`deadline-label ${deadline.urgent ? 'urgent' : ''} ${deadline.passed ? 'passed' : ''}`}>
        {deadline.text}
      </p>
      <div className="mt-auto flex flex-wrap gap-2 pt-2">
        <a className="btn" href={item.url} target="_blank" rel="noreferrer">
          {item.category === 'course' ? 'View course' : 'Apply on site'}
        </a>
        {children}
      </div>
    </article>
  );
}
