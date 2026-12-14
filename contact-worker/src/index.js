const TO = "jordon@wonderland-digital.com";
const FROM = { email: "contact@jordonhgriffin.com", name: "jordonhgriffin.com" };

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });

const escapeHtml = (s) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

const EMAIL_RE = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/;

export default {
  async fetch(request, env) {
    if (request.method !== "POST") return json({ error: "Method not allowed" }, 405);

    const ip = request.headers.get("x-visitor-ip") || "unknown";
    const { success } = await env.LIMITER.limit({ key: ip });
    if (!success) return json({ error: "Too many messages. Try again in a minute." }, 429);

    let data;
    try {
      data = await request.json();
    } catch {
      return json({ error: "Invalid request" }, 400);
    }

    const name = String(data.name || "").trim().slice(0, 100);
    const email = String(data.email || "").trim().slice(0, 200);
    const message = String(data.message || "").trim().slice(0, 5000);

    if (!name || !email || !message) return json({ error: "Please fill in every field." }, 400);
    if (!EMAIL_RE.test(email)) return json({ error: "That email address doesn't look right." }, 400);

    const subject = `Website message from ${name.replace(/[\r\n]+/g, " ")}`;
    const text = `From: ${name} <${email}>\n\n${message}\n\n— Sent from the contact form on jordonhgriffin.com`;
    const html =
      `<p><strong>From:</strong> ${escapeHtml(name)} &lt;${escapeHtml(email)}&gt;</p>` +
      `<p style="white-space:pre-wrap">${escapeHtml(message)}</p>` +
      `<p style="color:#888;font-size:12px">Sent from the contact form on jordonhgriffin.com</p>`;

    try {
      await env.EMAIL.send({ to: TO, from: FROM, replyTo: email, subject, text, html });
    } catch (err) {
      console.error("send failed", err.code, err.message);
      return json({ error: "Couldn't send right now. Please try again later." }, 502);
    }
    return json({ ok: true });
  },
};
