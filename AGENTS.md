# KINBO TECHNOLOGIES - Agent Engineering Rules & Protocols

## Strict Operational Rules
- **Zero Secrets**: Never read, print, log, or commit secrets. Use `.env.example` only. Use Razorpay TEST mode and a development Supabase project.
- **Environment Isolation**: Never access production systems, live payment keys, or real customer data.
- **Branching Discipline**: Work on feature branches; make small, atomic commits; execute one phase per branch.
- **Verification Gates**: Do not claim a task is done until you have run and shown actual command outputs for:
  - TypeScript type-check (`npm run check` or `tsc --noEmit`)
  - Linting (`eslint` or equivalent)
  - Build (`npm run build`)
  - Unit tests (`vitest run`)
  - E2E tests (`playwright test`)
  Report actual terminal outputs. If something fails, fix it or report it; never conceal errors.
- **Gate Stops**: Stop at every GATE and wait for user approval before moving to the next phase.
- **Explicit Permission**: Ask before executing DB migrations, changing authentication architecture, modifying payment logic, or deleting files.
- **Boring Technology**: Prefer boring, proven, robust patterns. Never introduce a new dependency without explicit justification.
