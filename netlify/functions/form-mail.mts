/**
 * Formulier → mail, via Mailgun. Zie FORMS.md.
 *
 * Uit All-This/standards: snippets/form-mail.mts (FORMS.md).
 * Netlify roept `formSubmitted` aan bij elke goedgekeurde inzending van
 * Netlify Forms (spam die Akismet tegenhoudt komt hier niet). Het event is
 * door Netlify ondertekend: van buitenaf is deze function niet aan te roepen.
 *
 * Environment variables (Netlify → Project configuration → Environment
 * variables, scope Functions):
 *   MAILGUN_API_KEY  geheim: sending key van het Mailgun-domein
 *   MAILGUN_DOMAIN   bv. mg.mieras.xyz
 *   MAILGUN_REGION   eu (standaard) of us
 *   FORM_FROM        bv. Website Bakkerij Jansen <forms@mg.mieras.xyz>
 *   FORM_NOTIFY_TO   bv. info@bakkerijjansen.nl (meerdere: komma ertussen)
 */

// Eigen typen, zodat de snippet geen extra dependency nodig heeft
type FormSubmittedEvent = { data: Record<string, unknown> };
declare const Netlify: { env: { get(key: string): string | undefined } };

// Velden die niet in de mail horen
const SKIP = new Set(["form-name", "bot-field", "subject", "g-recaptcha-response"]);
const MAX_FIELD = 5000;
const EMAIL = /^[^\s@<>,;"]+@[^\s@<>,;"]+\.[^\s@<>,;"]+$/;

// Platte tekst, zonder stuurtekens (behalve regeleinden en tabs), met een maximale lengte
function clean(value: unknown, max = MAX_FIELD): string {
    const text = Array.isArray(value) ? value.join(", ") : String(value ?? "");
    return text
        .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
        .trim()
        .slice(0, max);
}

// Onderwerp: één regel, uit het verborgen veld `subject` als dat er is
function subjectFrom(data: Record<string, unknown>): string {
    const subject = clean(data.subject, 150).replace(/\s+/g, " ");
    return subject || "Nieuw bericht via het formulier op de website";
}

function body(data: Record<string, unknown>): string {
    return Object.entries(data)
        .filter(([key]) => !SKIP.has(key) && !key.startsWith("g-recaptcha"))
        .map(([key, value]) => `${key}:\n${clean(value) || "–"}`)
        .join("\n\n");
}

async function send(data: Record<string, unknown>) {
    const apiKey = Netlify.env.get("MAILGUN_API_KEY");
    const domain = Netlify.env.get("MAILGUN_DOMAIN");
    const from = Netlify.env.get("FORM_FROM");
    const to = Netlify.env.get("FORM_NOTIFY_TO");
    if (!apiKey || !domain || !from || !to) {
        throw new Error("form-mail: MAILGUN_API_KEY, MAILGUN_DOMAIN, FORM_FROM of FORM_NOTIFY_TO ontbreekt");
    }
    const host =
        Netlify.env.get("MAILGUN_REGION") === "us" ? "api.mailgun.net" : "api.eu.mailgun.net";

    const message = new URLSearchParams({
        from,
        to, // altijd uit de env, nooit uit het formulier
        subject: subjectFrom(data),
        text: body(data),
        "o:tracking": "no", // geen open- of kliktracking
    });
    // Beantwoorden gaat naar de invuller, als die een geldig adres opgaf
    const replyTo = clean(data.email, 254);
    if (EMAIL.test(replyTo)) message.set("h:Reply-To", replyTo);

    const res = await fetch(`https://${host}/v3/${domain}/messages`, {
        method: "POST",
        headers: { Authorization: `Basic ${btoa(`api:${apiKey}`)}` },
        body: message,
    });
    // Alleen de status loggen: geen inhoud of adressen (AVG)
    if (!res.ok) throw new Error(`form-mail: Mailgun antwoordde ${res.status}`);
}

export default {
    async formSubmitted(event: FormSubmittedEvent) {
        await send(event.data ?? {});
    },
};
