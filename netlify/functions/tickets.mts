/**
 * Tickets uit de Sanity Studio → Notion, en status en reacties terug. Zie TICKETS.md.
 *
 * Uit All-This/standards: snippets/tickets/tickets.mts. Niet in het project aanpassen:
 * `scripts/add-tickets.sh function` overschrijft dit bestand. Tests: tickets.test.mts, daar.
 *
 *   POST /api/tickets/<site>         Sanity-webhook, ondertekend met het geheim van die site
 *   POST /api/tickets/<site>/status  de Studio vraagt status en reacties op, met de sleutel van het ticket
 *
 * Environment variables (Netlify, scope Functions):
 *   NOTION_TICKETS_TOKEN    geheim: token van de Notion-connection
 *   TICKETS_SECRET_<SITE>   geheim, per site: hetzelfde als bij de webhook in Sanity (my-site → MY_SITE)
 *   TICKETS_CONFIG          niet geheim, op één regel:
 *     {"database":"<data source-ID>","toegewezen":"<user-ID>","sites":{"<site>":{"project":"<pagina-ID>","repo":"<pagina-ID>"}}}
 *
 * Er wordt niets gelogd: tickets bevatten persoonsgegevens (AVG). Wat er misging staat in het antwoord,
 * en dat zie je in Sanity bij de webhook (Attempts).
 */
import { createHash, createHmac, timingSafeEqual } from "node:crypto";

const NOTION = "https://api.notion.com/v1";
// Vanaf 2026-12-01 geeft een query alleen nog de titel terug, tenzij je filter_properties meestuurt
const NOTION_VERSION = "2026-03-11";
const MAX_BODY = 100_000;
const MAX_TICKETS = 50;
// Ruim, want te laat afgeleverd is beter dan kwijt. Een herhaling maakt geen tweede ticket (Sanity-ID).
const MAX_LEEFTIJD = 60 * 60 * 1000;
const MAX_SCREENSHOT = 5 * 1024 * 1024; // grens van Notion Free
const BEELDTYPES = /^image\/(png|jpeg|gif|webp|avif|heic)$/;
const SOORTEN = ["Bug", "Nieuwe feature", "Vraag"];
const TICKET_ID = /^ticket\.[A-Za-z0-9-]{8,64}$/;
const SLEUTEL = /^[a-f0-9]{64}$/;
const EMAIL = /^[^\s@<>,;"]+@[^\s@<>,;"]+\.[^\s@<>,;"]+$/;
/** Alleen comments die hiermee beginnen gaan naar de klant. */
const VOOR_KLANT = /^\s*klant\s*:\s*/i;

type Json = Record<string, any>;
type Site = { project?: string; repo?: string };
type Config = {
    database: string;
    toegewezen?: string;
    sites: Record<string, Site>;
};
type Env = Record<string, string | undefined>;

class NotionFout extends Error {
    status: number;
    code: string;
    uitleg: string;
    constructor(status: number, code: string, uitleg = "") {
        super(`Notion ${status} ${code}`);
        this.status = status;
        this.code = code;
        this.uitleg = uitleg;
    }
}

// De Studio staat op een ander domein. "*" kan: er gaan geen cookies mee, de sleutel geeft toegang.
const CORS = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Max-Age": "86400",
};

function antwoord(body: Json, status = 200): Response {
    return new Response(JSON.stringify(body), {
        status,
        headers: {
            "Content-Type": "application/json",
            "Cache-Control": "no-store",
            ...CORS,
        },
    });
}

function tekst(waarde: unknown, max: number): string {
    return (typeof waarde === "string" ? waarde : "")
        .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
        .trim()
        .slice(0, max);
}

const regel = (waarde: unknown, max: number) =>
    tekst(waarde, max).replace(/\s+/g, " ");
const hash = (waarde: string) =>
    createHash("sha256").update(waarde).digest("hex");

function gelijk(a: string, b: string): boolean {
    const x = Buffer.from(a);
    const y = Buffer.from(b);
    return x.length === y.length && timingSafeEqual(x, y);
}

/** Handtekening van Sanity: `t=<ms>,v1=<base64url>` over `<t>.<body>`, met de body precies zoals ontvangen. */
export function geldigeHandtekening(
    header: string | null,
    body: string,
    geheim: string,
    nu = Date.now()
) {
    const match = /^t=(\d{13}),\s*v1=([A-Za-z0-9_-]+)$/.exec(header ?? "");
    if (!match) return false;
    const [, tijd, handtekening] = match;
    if (Math.abs(nu - Number(tijd)) > MAX_LEEFTIJD) return false;
    return gelijk(
        handtekening,
        createHmac("sha256", geheim)
            .update(`${tijd}.${body}`)
            .digest("base64url")
    );
}

function leesConfig(env: Env): Config | null {
    try {
        const config = JSON.parse(env.TICKETS_CONFIG ?? "");
        return config?.database && config?.sites ? config : null;
    } catch {
        return null;
    }
}

function notion(token: string, haal: typeof fetch) {
    return async (
        methode: string,
        pad: string,
        body?: Json | FormData
    ): Promise<Json> => {
        const formulier = body instanceof FormData;
        const res = await haal(`${NOTION}${pad}`, {
            method: methode,
            headers: {
                Authorization: `Bearer ${token}`,
                "Notion-Version": NOTION_VERSION,
                ...(body && !formulier
                    ? { "Content-Type": "application/json" }
                    : {}),
            },
            body: formulier ? body : body && JSON.stringify(body),
            signal: AbortSignal.timeout(8000),
        });
        const data = (await res.json().catch(() => ({}))) as Json;
        if (!res.ok) {
            throw new NotionFout(
                res.status,
                String(data.code ?? ""),
                String(data.message ?? "").slice(0, 300)
            );
        }
        return data;
    };
}

type Notion = ReturnType<typeof notion>;

// Notion: maximaal 2000 tekens per stuk tekst. Een emoji telt als twee en mag niet doormidden.
function stukken(waarde: string, max = 1900): string[] {
    const uit: string[] = [];
    let rest = waarde;
    while (rest.length > max) {
        const code = rest.charCodeAt(max - 1);
        const eind = code >= 0xd800 && code <= 0xdbff ? max - 1 : max;
        uit.push(rest.slice(0, eind));
        rest = rest.slice(eind);
    }
    return rest ? [...uit, rest] : uit;
}

const rijk = (waarde: string) =>
    stukken(waarde).map((content) => ({ type: "text", text: { content } }));
const alinea = (waarde: string) => ({
    object: "block",
    type: "paragraph",
    paragraph: { rich_text: rijk(waarde) },
});
const kop = (waarde: string) => ({
    object: "block",
    type: "heading_3",
    heading_3: { rich_text: rijk(waarde) },
});

const waarschuwing = (waarde: string) => ({
    object: "block",
    type: "callout",
    callout: {
        rich_text: rijk(waarde),
        icon: { type: "emoji", emoji: "⚠️" },
        color: "yellow_background",
    },
});

// Hoogstens 60 alinea's (Notion: 100 blokken per keer); wat daarna komt, staat samen in de laatste
function alineas(waarde: string) {
    const delen = waarde.split(/\n{2,}/).filter(Boolean);
    return [...delen.slice(0, 59), delen.slice(59).join("\n\n")]
        .filter(Boolean)
        .map(alinea);
}

const screenshotUrl = (doc: Json): string =>
    typeof doc.screenshotUrl === "string" &&
    doc.screenshotUrl.startsWith("https://cdn.sanity.io/images/")
        ? doc.screenshotUrl.slice(0, 1000)
        : "";

async function zoek(
    api: Notion,
    config: Config,
    ids: string[]
): Promise<Json[]> {
    const { results } = await api(
        "POST",
        `/data_sources/${config.database}/query`,
        {
            filter: {
                or: ids.map((id) => ({
                    property: "Sanity-ID",
                    rich_text: { equals: id },
                })),
            },
            page_size: 100,
        }
    );
    return results ?? [];
}

/**
 * Maakt de pagina. Weigert Notion een veld (hernoemd, of geen toegang tot Projects of de Repo-inventaris),
 * dan opnieuw met minder velden: een ticket zonder koppeling is beter dan geen ticket.
 */
async function maakPagina(
    api: Notion,
    config: Config,
    site: string,
    id: string,
    doc: Json
) {
    const omschrijving = tekst(doc.omschrijving, 20_000);
    const verwacht = tekst(doc.verwacht, 5000);
    const pagina = regel(doc.pagina, 1000);
    const url = /^https?:\/\/\S+$/i.test(pagina) ? pagina : "";
    const soort = SOORTEN.includes(doc.soort) ? doc.soort : "Vraag";
    const naam = regel(doc.afzender?.naam, 200);
    const email = regel(doc.afzender?.email, 254);
    const omgeving = regel(doc.omgeving, 500);
    const { project, repo } = config.sites[site];

    const basis: Json = {
        Titel: { title: rijk(regel(doc.titel, 200) || "Zonder titel") },
        "Sanity-ID": { rich_text: rijk(id) },
        Sleutel: { rich_text: rijk(hash(doc.sleutel)) },
    };
    const velden: Json = {
        ...basis,
        Status: { status: { name: "Nieuw" } },
        Soort: { select: { name: soort } },
        Bron: { select: { name: "Studio" } },
        Afzender: { rich_text: rijk(naam) },
        Omgeving: { rich_text: rijk(omgeving) },
        ...(EMAIL.test(email) ? { "E-mail": { email } } : {}),
        ...(url ? { Pagina: { url } } : {}),
    };
    const koppelingen: Json = {
        ...(project ? { Project: { relation: [{ id: project }] } } : {}),
        ...(repo ? { Repo: { relation: [{ id: repo }] } } : {}),
    };
    const persoon: Json = config.toegewezen
        ? {
              Toegewezen: {
                  people: [{ object: "user", id: config.toegewezen }],
              },
          }
        : {};
    const beeld = screenshotUrl(doc);
    const inhoud = [
        ...alineas(omschrijving),
        ...(verwacht ? [kop("Verwacht"), alinea(verwacht)] : []),
        ...(pagina && !url ? [kop("Pagina"), alinea(pagina)] : []),
        // De link staat er meteen in: valt de function daarna uit, dan is de screenshot niet kwijt
        ...(beeld ? [alinea(`Screenshot: ${beeld}`)] : []),
    ];
    const gegevens = `${soort} · ${naam} ${email} · ${pagina} · ${omgeving}`;
    const pogingen: [Json, Json[]][] = [
        [{ ...velden, ...koppelingen, ...persoon }, inhoud],
        [
            { ...velden, ...koppelingen },
            [waarschuwing("Niet toegewezen."), ...inhoud],
        ],
        [
            velden,
            [
                waarschuwing(
                    `Niet gekoppeld aan project en repo. Site: ${site}`
                ),
                ...inhoud,
            ],
        ],
        [
            basis,
            [
                waarschuwing(
                    `Velden niet ingevuld. Site: ${site} · ${gegevens}`
                ),
                ...inhoud,
            ],
        ],
    ];

    const geweigerd: string[] = [];
    for (const [i, [properties, children]] of pogingen.entries()) {
        try {
            const nieuw = await api("POST", "/pages", {
                parent: {
                    type: "data_source_id",
                    data_source_id: config.database,
                },
                properties,
                children,
            });
            return { pagina: nieuw, geweigerd };
        } catch (fout) {
            const veldfout =
                fout instanceof NotionFout &&
                [400, 403, 404].includes(fout.status);
            if (!veldfout || i === pogingen.length - 1) throw fout;
            geweigerd.push(`${fout.status} ${fout.code} ${fout.uitleg}`.trim());
        }
    }
    throw new Error("onbereikbaar");
}

/** Kopieert de screenshot naar Notion. Lukt dat niet, dan staat de link al in het ticket. */
async function voegScreenshotToe(
    api: Notion,
    haal: typeof fetch,
    paginaId: string,
    bron: string
) {
    if (!bron) return;
    try {
        const res = await haal(bron, {
            signal: AbortSignal.timeout(5000),
            redirect: "error",
        });
        const type = (res.headers.get("content-type") ?? "").split(";")[0];
        if (
            !res.ok ||
            !BEELDTYPES.test(type) ||
            Number(res.headers.get("content-length") ?? 0) > MAX_SCREENSHOT
        )
            return;
        const bytes = await res.arrayBuffer();
        if (bytes.byteLength > MAX_SCREENSHOT) return;
        const formulier = new FormData();
        const naam = `screenshot.${type.slice(6)}`;
        formulier.set("file", new Blob([bytes], { type }), naam);
        const upload = await api("POST", "/file_uploads", {
            filename: naam,
            content_type: type,
        });
        await api("POST", `/file_uploads/${upload.id}/send`, formulier);
        const image = { type: "file_upload", file_upload: { id: upload.id } };
        await api("PATCH", `/blocks/${paginaId}/children`, {
            children: [{ object: "block", type: "image", image }],
        });
    } catch {
        // Bewust stil: het ticket staat er, met de link
    }
}

async function ontvang(
    req: Request,
    site: string,
    config: Config,
    env: Env,
    haal: typeof fetch
) {
    const geheim =
        env[`TICKETS_SECRET_${site.toUpperCase().replaceAll("-", "_")}`];
    if (!geheim)
        return antwoord({ fout: "geheim van deze site ontbreekt" }, 503);
    const ruw = await req.text();
    if (ruw.length > MAX_BODY) return antwoord({ fout: "te groot" }, 413);
    if (
        !geldigeHandtekening(
            req.headers.get("sanity-webhook-signature"),
            ruw,
            geheim
        )
    ) {
        return antwoord({ fout: "ongeldige handtekening" }, 401);
    }
    let doc: Json;
    try {
        doc = JSON.parse(ruw);
    } catch {
        return antwoord({ fout: "geen JSON" }, 400);
    }
    if (doc?._type !== "ticket") return antwoord({ overgeslagen: true });
    if (!TICKET_ID.test(doc._id) || !SLEUTEL.test(doc.sleutel))
        return antwoord({ fout: "onvolledig ticket" }, 400);

    const api = notion(env.NOTION_TICKETS_TOKEN!, haal);
    const id = `${site}:${doc._id}`;
    // Sanity levert minstens één keer af: bestaat het ticket al, dan klaar
    if ((await zoek(api, config, [id])).length)
        return antwoord({ ok: true, bestond: true });
    const { pagina, geweigerd } = await maakPagina(api, config, site, id, doc);
    await voegScreenshotToe(api, haal, pagina.id, screenshotUrl(doc));
    return antwoord({
        ok: true,
        volledig: !geweigerd.length,
        ...(geweigerd.length ? { geweigerd } : {}),
    });
}

const platteTekst = (delen: Json[] | undefined) =>
    (delen ?? []).map((deel) => deel.plain_text ?? "").join("");

/** Reacties voor de klant. Al het andere is intern en gaat nooit mee. */
async function reacties(api: Notion, paginaId: string) {
    const uit: { tekst: string; datum: string }[] = [];
    let cursor = "";
    for (let i = 0; i < 5; i++) {
        const vanaf = cursor
            ? `&start_cursor=${encodeURIComponent(cursor)}`
            : "";
        const lijst = await api(
            "GET",
            `/comments?block_id=${paginaId}&page_size=100${vanaf}`
        );
        for (const comment of lijst.results ?? []) {
            const volledig = platteTekst(comment.rich_text);
            const zichtbaar = volledig.replace(VOOR_KLANT, "").trim();
            if (VOOR_KLANT.test(volledig) && zichtbaar)
                uit.push({ tekst: zichtbaar, datum: comment.created_time });
        }
        if (!lijst.has_more || !lijst.next_cursor) break;
        cursor = lijst.next_cursor;
    }
    return uit.sort((a, b) => a.datum.localeCompare(b.datum));
}

/**
 * Body: { tickets: [{ id, sleutel }], reacties?: true }. Reacties alleen bij één ticket tegelijk.
 * Een onbekend ticket en een verkeerde sleutel geven hetzelfde: het ticket ontbreekt in het antwoord.
 */
async function status(
    req: Request,
    site: string,
    config: Config,
    env: Env,
    haal: typeof fetch
) {
    let vraag: Json;
    try {
        const ruw = await req.text();
        if (ruw.length > MAX_BODY) return antwoord({ fout: "te groot" }, 413);
        vraag = JSON.parse(ruw);
    } catch {
        return antwoord({ fout: "geen JSON" }, 400);
    }
    const gevraagd = new Map<string, Json>();
    for (const ticket of Array.isArray(vraag?.tickets)
        ? vraag.tickets.slice(0, MAX_TICKETS)
        : []) {
        if (TICKET_ID.test(ticket?.id) && SLEUTEL.test(ticket?.sleutel))
            gevraagd.set(`${site}:${ticket.id}`, ticket);
    }
    if (!gevraagd.size) return antwoord({ tickets: {} });

    const api = notion(env.NOTION_TICKETS_TOKEN!, haal);
    const tickets: Json = {};
    for (const pagina of await zoek(api, config, [...gevraagd.keys()])) {
        const velden = pagina.properties ?? {};
        const ticket = gevraagd.get(
            platteTekst(velden["Sanity-ID"]?.rich_text)
        );
        if (
            !ticket ||
            !gelijk(
                platteTekst(velden.Sleutel?.rich_text),
                hash(ticket.sleutel)
            )
        )
            continue;
        const { prefix, number } = velden.Nummer?.unique_id ?? {};
        // Alleen deze velden: de pagina bevat ook SLA, prioriteit en interne notities
        tickets[ticket.id] = {
            nummer: number ? [prefix, number].filter(Boolean).join("-") : "",
            status: velden.Status?.status?.name ?? "",
            ...(vraag.reacties === true && gevraagd.size === 1
                ? { reacties: await reacties(api, pagina.id) }
                : {}),
        };
    }
    return antwoord({ tickets });
}

export async function verwerk(
    req: Request,
    env: Env = process.env,
    haal: typeof fetch = fetch
): Promise<Response> {
    const match = /^\/api\/tickets\/([a-z0-9-]{1,40})(\/status)?\/?$/.exec(
        new URL(req.url).pathname
    );
    if (!match) return antwoord({ fout: "niet gevonden" }, 404);
    if (req.method === "OPTIONS")
        return new Response(null, { status: 204, headers: CORS });
    if (req.method !== "POST") return antwoord({ fout: "alleen POST" }, 405);

    const config = leesConfig(env);
    if (!config || !env.NOTION_TICKETS_TOKEN)
        return antwoord({ fout: "niet ingesteld" }, 503);
    const [, site, opvragen] = match;
    if (!Object.hasOwn(config.sites, site))
        return antwoord({ fout: "onbekende site" }, 404);

    try {
        return await (opvragen ? status : ontvang)(
            req,
            site,
            config,
            env,
            haal
        );
    } catch (fout) {
        // 503: Sanity probeert het opnieuw
        const uitleg =
            fout instanceof NotionFout
                ? `${fout.status} ${fout.code} ${fout.uitleg}`.trim()
                : "geen antwoord";
        return antwoord({ fout: "Notion", uitleg }, 503);
    }
}

export default (req: Request) => verwerk(req);

export const config = {
    path: ["/api/tickets/:site", "/api/tickets/:site/status"],
    rateLimit: {
        windowSize: 60,
        windowLimit: 60,
        aggregateBy: ["ip", "domain"],
    },
};
