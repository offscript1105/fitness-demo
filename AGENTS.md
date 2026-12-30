<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules

- The site is one page at `/`; its sections live in `src/components/site/` and are composed in `src/routes/index.tsx`. Why: carried over from the original Next.js project's layout.
- Site styles are plain CSS in `src/forge.css` (imported by `src/styles.css`), using `--forge-accent` and `--forge-muted`, not the shadcn `--accent`/`--muted` tokens. Why: the original variable names collide with the shadcn tokens.
- Images are Lovable CDN asset pointers in `src/assets/`, read through `src/components/site/images.ts`. Why: keeps binaries out of the repository.
- Animations use GSAP inside `useEffect`, gated on `prefers-reduced-motion: no-preference`. Why: the page is server-rendered and must stay readable without motion.
- The enquiry form saves through `submitContact` in `src/lib/contact.functions.ts` into `contact_submissions`, then notifies the project owner; validation is shared from `src/lib/contact.ts`. Why: enquiries must never depend on the visitor's email app.
- The 3D dumbbell is one fixed React Three Fiber canvas mounted in `src/routes/__root.tsx` (`src/components/site/dumbbell/`), lazy-loaded behind `<ClientOnly>`; its per-section poses live in `journey.ts` and are driven by a single scrubbed GSAP timeline. Why: it must persist across page changes and never run during server rendering.
- Text containers sit above the canvas (`z-index: 901`), cards and section backgrounds below it; never give a section its own stacking context. Why: keeps text readable while the dumbbell stays visible over cards.
- Page-wide motion (Lenis, heading reveals, card tilt, magnetic buttons) lives in `src/components/site/motion/`; section components keep only their own reveals. Why: avoids two tweens fighting over one element.
