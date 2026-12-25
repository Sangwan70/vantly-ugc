// Copyright 2026 Vantly UGC contributors. Apache-2.0 license.

/**
 * Self-hosted edge-runtime entry point (docker-compose `functions` service).
 *
 * Hosted Supabase routes /functions/v1/<name> to each function itself; the
 * self-hosted supabase/edge-runtime instead starts ONE main service and this
 * router hands every request to a user worker for the function named by the
 * first path segment. The gateway strips /functions/v1, so a request for
 * /functions/v1/webhook-provider?job_id=… arrives here as /webhook-provider?job_id=….
 *
 * Without it no edge function ran on the self-hosted stack: job callbacks
 * (webhook-provider) never marked generate_* jobs completed, gallery-delete
 * 404'd, and so on. Not deployed to hosted Supabase (it has its own router).
 */

const FUNCTIONS_DIR = '/home/deno/functions';
const NAME_RE = /^[a-z0-9][a-z0-9-]{0,62}$/;

Deno.serve(async (req: Request): Promise<Response> => {
  const name = new URL(req.url).pathname.split('/')[1] ?? '';
  if (!NAME_RE.test(name) || name === 'main' || name.startsWith('_')) {
    return Response.json({ error: 'not_found', error_description: `No function "${name}"` }, { status: 404 });
  }
  try {
    // deno-lint-ignore no-explicit-any
    const worker = await (globalThis as any).EdgeRuntime.userWorkers.create({
      servicePath: `${FUNCTIONS_DIR}/${name}`,
      memoryLimitMb: 256,
      workerTimeoutMs: 5 * 60 * 1000,
      noModuleCache: false,
      importMapPath: `${FUNCTIONS_DIR}/import_map.json`,
      envVars: Object.entries(Deno.env.toObject()),
    });
    return await worker.fetch(req);
  } catch (err) {
    const msg = (err as Error)?.message ?? String(err);
    const missing = /not found|No such file|ENOENT/i.test(msg);
    console.error(`[functions/main] ${name}: ${msg}`);
    return Response.json(
      { error: missing ? 'not_found' : 'function_error', error_description: missing ? `No function "${name}"` : msg },
      { status: missing ? 404 : 500 },
    );
  }
});
