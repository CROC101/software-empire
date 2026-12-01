import { z } from "zod";

// zod probes `new Function` when a schema is built; a CSP without 'unsafe-eval' (hub lib/csp.ts)
// blocks it and reports a violation. Modules here import z from this file so the switch is set
// before their schemas are built.
z.config({ jitless: true });

export { z };
