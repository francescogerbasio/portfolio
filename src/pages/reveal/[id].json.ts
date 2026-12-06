// Announcement payload for an unannounced credit. It and its cover (reveal/<id>.webp) only exist
// in builds made on or after the credit's reveal date, so before then nothing about the project is
// in the deployed site. The home page's countdown fetches this when it reaches zero and keeps
// retrying until a rebuild publishes it (.github/workflows/deploy-pages.yml schedules one).
import type { APIRoute } from 'astro';
import { credited, isAnnounced, href, type Credit } from '../../data/site';

export function getStaticPaths() {
  return credited.filter((c) => c.reveal && isAnnounced(c)).map((c) => ({ params: { id: c.reveal!.id }, props: { c } }));
}

export const GET: APIRoute = ({ props }) => {
  const c = props.c as Credit;
  const image = c.cover ? href(`reveal/${c.reveal!.id}.webp`) : undefined;
  return new Response(JSON.stringify({ title: c.title, studio: c.studio, href: c.href, image }), { headers: { 'content-type': 'application/json' } });
};
