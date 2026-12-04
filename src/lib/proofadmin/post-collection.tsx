'use client';

import { useEffect, useRef, useState } from 'react';
import type { PostElementOptions, PublicPost } from './post-elements';
import './post-collection.css';

const date = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' });
type Page = { posts: PublicPost[]; next: { before: string; beforeId: string } | null };

function Card({ post }: { post: PublicPost }) {
  return <article className="proof-post-card">
    <header className="proof-post-header">
      <span aria-hidden="true" className="proof-post-avatar">{Array.from(post.author)[0]?.toUpperCase()}</span>
      <div><strong>{post.author}</strong><time dateTime={post.postedAt}>{date.format(new Date(post.postedAt))}</time></div>
    </header>
    <p>{post.body}</p>
    {post.photo && <img className="proof-post-photo" src={post.photo.src} alt={post.photo.alt} loading="lazy" decoding="async" />}
    {post.tags.length > 0 && <ul className="proof-post-tags" aria-label="Tags">
      {post.tags.map(tag => <li key={tag}>{tag}</li>)}
    </ul>}
  </article>;
}

export function PostCollection({ element, site, api }: { element: PostElementOptions; site: string; api?: string }) {
  const { author, tag } = element;
  const teamId = element.type === 'all_posts' ? element.teamId : undefined;
  const count = element.type === 'recent_posts' ? element.count ?? 3 : undefined;
  const horizontal = element.type === 'recent_posts' && element.display === 'scroll';
  const auto = horizontal && element.autoScroll === true;
  const endpoint = api ?? `https://login.proofcreatives.com/api/public/posts/${encodeURIComponent(site)}`;
  const [entries, setEntries] = useState<{ key: string; posts: PublicPost[]; loading: boolean; error: boolean } | null>(null);
  const [paused, setPaused] = useState(false);
  const [reduced, setReduced] = useState(true);
  const row = useRef<HTMLDivElement>(null);
  const firstRepeat = useRef<HTMLDivElement>(null);
  const key = JSON.stringify([endpoint, author, tag, count, teamId]);
  const result = entries?.key === key ? entries : null;
  const posts = result?.posts ?? [];
  const loop = auto && !reduced && posts.length > 1;

  useEffect(() => {
    const controller = new AbortController();
    const url = new URL(endpoint, window.location.origin);
    if (author) url.searchParams.set('author', author);
    if (tag) url.searchParams.set('tag', tag);
    if (teamId) url.searchParams.set('team', teamId);
    if (count) url.searchParams.set('count', String(count));
    async function load() {
      const list = new Map<string, PublicPost>();
      try {
        let next: Page['next'];
        do {
          const response = await fetch(url, { credentials: 'omit', signal: controller.signal });
          if (!response.ok) throw new Error('Posts unavailable');
          const page: Page = await response.json();
          for (const post of page.posts) list.set(post.id, post);
          next = page.next;
          if (next) {
            url.searchParams.set('before', next.before);
            url.searchParams.set('beforeId', next.beforeId);
          }
          setEntries({ key, posts: Array.from(list.values()), loading: Boolean(next), error: false });
        } while (next && !controller.signal.aborted);
      } catch {
        if (!controller.signal.aborted) setEntries({ key, posts: [...list.values()], loading: false, error: true });
      }
    }
    void load();
    return () => controller.abort();
  }, [endpoint, author, tag, count, key, teamId]);

  useEffect(() => {
    if (!auto) return;
    const rule = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReduced(rule.matches);
    update();
    rule.addEventListener('change', update);
    return () => rule.removeEventListener('change', update);
  }, [auto]);

  useEffect(() => {
    const strip = row.current, repeat = firstRepeat.current;
    if (!loop || paused || !strip || !repeat) return;
    let frame = 0, last = 0, remainder = 0;
    function scroll(now: number) {
      if (!strip || !repeat) return;
      if (last && repeat.offsetLeft > 0 && !strip.matches(':hover, :focus-within') && !document.hidden) {
        remainder += Math.min(now - last, 50) * .032;
        const increment = Math.floor(remainder);
        if (increment > 0) {
          remainder -= increment;
          strip.scrollLeft = (strip.scrollLeft + increment) % repeat.offsetLeft;
        }
      }
      last = now;
      frame = requestAnimationFrame(scroll);
    }
    frame = requestAnimationFrame(scroll);
    return () => cancelAnimationFrame(frame);
  }, [loop, paused, key, posts.length]);

  if (!result || result.loading && !posts.length) return <p className="proof-post-status" role="status">Loading posts…</p>;
  if (!posts.length) return <p className="proof-post-status">{result.error ? 'Posts are temporarily unavailable.' : 'No posts yet.'}</p>;

  return <div className="proof-post-feed">
    <div ref={row} className={horizontal ? 'proof-post-strip' : 'proof-post-grid'} data-loop={loop || undefined}
      tabIndex={horizontal ? 0 : undefined} role={horizontal ? 'region' : undefined} aria-label={horizontal ? 'Scrollable posts' : undefined}>
      {posts.map(post => <div className="proof-post-cell" key={post.id}><Card post={post} /></div>)}
      {loop && [1, 2].flatMap(copy => posts.map((post, index) =>
        <div className="proof-post-cell" aria-hidden="true" key={copy + ':' + post.id} ref={copy === 1 && index === 0 ? firstRepeat : undefined}>
          <Card post={post} />
        </div>))}
    </div>
    {horizontal && posts.length > 1 && <div className="proof-post-controls">
      <button type="button" aria-label="Scroll posts left" onClick={() => row.current?.scrollBy({ left: -(row.current.clientWidth * .7) })}>←</button>
      <button type="button" aria-label="Scroll posts right" onClick={() => row.current?.scrollBy({ left: row.current.clientWidth * .7 })}>→</button>
      {loop && <button type="button" onClick={() => setPaused(value => !value)}>{paused ? 'Resume scrolling' : 'Pause scrolling'}</button>}
    </div>}
    {result.loading && <p className="proof-post-status" role="status">Loading more posts…</p>}
    {result.error && <p className="proof-post-status" role="status">Some posts could not be loaded.</p>}
  </div>;
}
