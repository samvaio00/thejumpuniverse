import {accountApi,expireAccounts} from "../account/service";
import { report } from "../content/report";
import { recordReading } from "../content/count";
import { createNewsletter, type NewsletterEnv } from './service';

interface Env extends NewsletterEnv { ASSETS: { fetch(request: Request): Promise<Response> } }
export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    if (new URL(request.url).pathname.startsWith("/api/passport/")) return accountApi(request,env).catch(()=>Response.json({},{status:503,headers:{"Cache-Control":"no-store"}}));
    if (new URL(request.url).pathname === "/api/reading/report") return report(request,env.NEWSLETTER_DB).catch(()=>new Response(null,{status:503}));
    if(new URL(request.url).pathname.startsWith("/api/reading/"))return recordReading(request,env.NEWSLETTER_DB).catch(()=>new Response(null,{status:503}));
    if (new URL(request.url).pathname.startsWith('/api/newsletter/')) {
      try { return await createNewsletter(env).api(request); }
      catch {
        // Never log addresses, request bodies, tokens or provider responses.
        return Response.json({ error: 'Email updates are temporarily unavailable. Please try again later.' }, { status: 503, headers: { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' } });
      }
    }
    return env.ASSETS.fetch(request);
  },
  async scheduled(_event: unknown, env: Env) {
    await createNewsletter(env).scheduled();
    if(env.NEWSLETTER_DB) await expireAccounts(env.NEWSLETTER_DB);
  },
};
