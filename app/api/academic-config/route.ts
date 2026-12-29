import {env} from 'cloudflare:workers';
import {groupsFromRows} from '../../../lib/academic-config.mjs';

export const dynamic = 'force-dynamic';
const json = (body:unknown,status=200) => Response.json(body,{status,headers:{'Cache-Control':'no-store'}});
type AcademicRow = {class_code:string; group_code:string; configuration:string};

export async function GET(request:Request) {
 if (!request.headers.get('oai-authenticated-user-id')) return json({error:'Sign in to view academic groups.'},401);
 if (!env.DB) return json({error:'Academic configuration is unavailable.'},503);
 try {
  const rows = await env.DB.prepare('SELECT class_code, group_code, configuration FROM review_academic_groups ORDER BY class_code, group_code').all<AcademicRow>();
  return json({groups:groupsFromRows(rows.results)});
 } catch { return json({error:'Academic configuration is unavailable.'},503); }
}
