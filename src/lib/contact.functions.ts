import { createServerFn } from "@tanstack/react-start";
import { notifyOwner } from "@lovable.dev/email-js";

import { contactSchema } from "./contact";

export const submitContact = createServerFn({ method: "POST" })
  .inputValidator((d) => contactSchema.parse(d))
  .handler(async ({ data }) => {
    const { name, email, program, message, trap } = data;
    const id = crypto.randomUUID();
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("contact_submissions").insert({
      id,
      name,
      email,
      program: program || null,
      message: message || null,
    });
    if (error) {
      console.error("contact submission failed", error.message);
      return { ok: false as const };
    }
    if (trap) return { ok: true as const }; // a bot or a check: stored, not emailed

    // Emails the project's owner on every run, in the preview too.
    const result = await notifyOwner(
      {
        subject: "New enquiry from the FORGE FITNESS site",
        text: `Name: ${name}\nEmail: ${email}\nInterested in: ${program || "Not selected"}\n\n${message || "(no message)"}`,
        replyTo: email,
      },
      { apiKey: process.env["LOVABLE_API_KEY"], idempotencyKey: `contact-${id}` },
    );
    console.log("owner notification", JSON.stringify(result));
    return { ok: true as const };
  });
