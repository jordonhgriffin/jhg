// POST /api/contact — receives the Connect form and hands it to the
// jhg-contact Worker (Pages Functions can't use the send_email binding).
const json = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });

export async function onRequestPost({ request, env }) {
  let form;
  try {
    form = await request.formData();
  } catch {
    return json({ error: "Invalid request" }, 400);
  }

  // Bot traps: a hidden field humans never fill, and a minimum time on page.
  if (form.get("website")) return json({ ok: true });
  const started = Number(form.get("t") || 0);
  if (!started || Date.now() - started < 3000) return json({ ok: true });

  const res = await env.CONTACT.fetch("https://jhg-contact/send", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-visitor-ip": request.headers.get("cf-connecting-ip") || "",
    },
    body: JSON.stringify({
      name: form.get("name"),
      email: form.get("email"),
      message: form.get("message"),
    }),
  });
  return new Response(res.body, { status: res.status, headers: { "content-type": "application/json" } });
}
