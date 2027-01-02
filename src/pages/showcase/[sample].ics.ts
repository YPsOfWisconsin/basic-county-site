import type { APIRoute } from 'astro';
import { deployPreview } from '../../config/preview';
import { multi } from '../../config/routes';
import { showcase } from '../../state-events/showcase.mjs';
import { calendarAttachment } from '../../utils/calendarExport.mjs';

export function getStaticPaths() {
  if (!multi || !deployPreview) return [];
  return showcase().rows.map(({ key, ics }) => ({ params: { sample: key }, props: { ics } }));
}

export const GET: APIRoute = ({ props }) => calendarAttachment(props.ics);
