// Announcement payload for an unannounced credit. It only exists in builds made on or after the
// credit's reveal date, so before then nothing about the project is in the deployed site. The home
// page's countdown fetches this when it reaches zero and keeps retrying until a rebuild publishes
// it (.github/workflows/deploy-pages.yml schedules one).
import type { APIRoute } from 'astro';
import { credited, isAnnounced } from '../../data/site';
import { privateCredits } from '../../data/private';

export async function getStaticPaths() {
  const announced = credited.filter((c) => c.reveal && isAnnounced(c)).map((c) => c.reveal!.id);
  return (await privateCredits()).filter((c) => announced.includes(c.id)).map(({ id, ...c }) => ({ params: { id }, props: { c } }));
}

export const GET: APIRoute = ({ props }) => new Response(JSON.stringify(props.c), { headers: { 'content-type': 'application/json' } });
