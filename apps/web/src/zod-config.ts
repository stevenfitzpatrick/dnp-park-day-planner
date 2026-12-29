import { z } from "zod";

// Zod's fast path builds functions from strings, which our content security policy forbids.
z.config({ jitless: true });
