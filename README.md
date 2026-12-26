# Review Assistant - multi-business Google Review QR pages

## Pages
| File | Kaam |
|---|---|
| `public/create.html` | Owner yahan business ka naam, Google review link, services, social links (Instagram, YouTube, WhatsApp, Website, Facebook), brand color daalta hai. Review page link, QR (PNG/JPG/SVG), PDF poster, WhatsApp share milta hai. Businesses is browser aur configured Google Sheet mein save hote hain. |
| `public/r.html` | QR se khulne wala single-screen customer page: business name, optional heading/instruction/logo, direct Google review button, social icons, and attribution. |
| `public/data/businesses.json` | (Optional) chhote links ke liye: `r.html?b=sharma-salon` |
| `api/suggest.js` | Free backend. Gemini key ho to AI, warna template. |
| `public/lib.js` | Validation (sirf allowed Google/social domains), encode/decode. |

## Naya business add karna (1 minute)
1. `create.html` kholein aur details bharein.
2. "Page Open" dabate hi business device aur Google Sheet mein save hota hai; success ya error status page par dikhega.
3. Link copy karein ya QR download/print karein. Config link ke andar hi hota hai.
4. Chhota QR chahiye ya customer page par uploaded logo dikhana ho to "chhota link naam" daalein, neeche ka Export `public/data/businesses.json` mein paste karke site par publish karein. Heading/instruction direct QR link mein bhi aate hain; logo image export JSON ke zariye doosre devices tak pahunchti hai.

## Google Sheets
Page aur QR banate hi browser-local save ke saath Apps Script web app ko JSON POST jaata hai. `google-apps-script/Code.gs` ko target Google Sheet ke **Extensions -> Apps Script** mein paste karein, script authorize karein, phir **Deploy -> Manage deployments -> Edit -> New version -> Deploy** karein. Code `Businesses` tab aur headings khud banata hai; agar standalone Apps Script use karte hain to Script Properties mein `SPREADSHEET_ID` set karein. Web app access ko **Anyone** set karna hoga kyunki builder direct POST karta hai; public endpoint par sensitive data na rakhein. Error/success status QR ke neeche aata hai. Business ID se repeated saves existing row update karte hain. Logo image (base64) aur local-only analytics Sheet ko nahi bheje jaate.

## Free deploy
GitHub repo -> vercel.com (free) se import -> Deploy.

Required environment variables:
- `OWNER_EMAIL`
- `CREATE_PASSWORD` or `OWNER_PASSWORD`
- `DASHBOARD_PASSWORD`
- `SESSION_SECRET` (random 32-byte or longer secret)
- `ADMIN_EMAIL` and `ADMIN_PASSWORD`
- `DASHBOARD_EMAIL` and `DASHBOARD_PASSWORD_VALUE`
- `SHEETS_WEB_APP_URL` (Google Apps Script deployment URL)
- `APP_ORIGIN` (exact production origin, for example `https://review.example.com`)

Optional:
- `GEMINI_API_KEY`, `GEMINI_MODEL`
- `GROQ_API_KEY`, `GROQ_MODEL`
- `QR_SHORT_LINK_HOSTS` (comma-separated authorized custom short-link domains)
- `QR_PROVIDER_API_KEY`, `QR_PROVIDER_ID` (reserved provider framework; provider-specific API adapter still required)

Never commit `.env` or real API keys.

Passwords should use an `scrypt$...` environment value. Plain text password variables remain backward-compatible only for local setup; production deployments must use a hashed password value. Authentication sessions are signed stateless cookies and are not stored in server memory.

Admin login opens only `/create.html`. Business Dashboard login opens `/dashboard.html`. Cross-role page access is redirected by the server and role is also validated inside the signed session.

## Policy-safe rules
Page customer ko usi business ke Google review link par bhejta hai. Koi review gating, incentive, keyword stuffing ya auto-post nahi. Customer apna review khud Google par likhkar submit karta hai.

## Extra features
- Sirf business name aur Google review link se QR banayein; baaki fields optional hain.
- Builder dashboard mein device-local QR/page opens aur Google link clicks, saved business edit/delete, aur QR/poster dobara kholne ke options hain. Analytics isi browser/device tak limited hain; customer ke devices se sync nahi hote aur personal review data store nahi hota.
- Builder dashboard har saved business ke liye alag "Business", "QR code" aur "Actions" column dikhata hai. QR preview aur QR download current business ke embedded review link se banate hain.
- Naya business form mein optional "Upload QR Code" field hai. Yeh uploaded PNG/JPG/WebP Dynamic QR ko bilkul unchanged store aur preview karta hai; iski encoded short-link URL locally decode hoti hai aur "Page Open" par us slug ko generated business page se server-side map karta hai. QR image dobara generate ya modify nahi hoti; customer uploaded QR scan karke `/q/<slug>` route se generated business page par redirect hota hai. Custom short-link QR ka destination same application domain par hona chahiye.
- Optional poster logo (PNG/JPG/WebP, 300 KB tak), QR color aur heading/instruction customization. Heading/instruction customer page aur printable poster dono par dikhte hain. Logo printable poster par turant dikhata hai; customer page par dikhane ke liye slug wala Export JSON publish karein.
- QR generator `public/vendor/` se locally load hota hai, isliye QR banane ke liye third-party CDN ki zaroorat nahi.
- QR page par business name centered hota hai, Google button saved review URL kholta hai aur social links local SVG brand icons ke saath dikhte hain. Page mobile viewport mein bina scrolling ke fit hota hai.
- "Review likhne mein madad chahiye?" button rating aur customer ke chune hue experience points se natural suggestions dikhata hai. Business name, selected service aur actual details relevant tareeke se use hote hain—keyword stuffing nahi. "Naye review options dekhein" pichhle suggestions ko yaad rakhkar fresh wording banata hai. Suggestion chunne par woh copy hota hai aur Google review link khulta hai; koi alag draft box ya auto-submit nahi hai.
- Background mein halka blue motion hai; reduced-motion preference ka samman hota hai.
- Koi login, payment, subscription ya paid API required nahi.

## Test: `npm test`

## SaaS upgrade status
- Signed, HTTP-only, expiring owner sessions with login rate limiting.
- Google Sheets remains the business and analytics integration.
- QR mappings and campaign records have dedicated Sheets tabs and server-side authorization.
- Existing static JSON mappings are retained only as backward-compatible local fallback data.
- External QR providers are not marked connected unless an official adapter confirms and verifies an update.
- QR campaign CSV report exports use browser-local analytics only; published Google reviews are never inferred.

## Performance baseline and optimizations
Measured locally with gzip/HTTP response headers:

| Item | Before | After |
|---|---:|---:|
| Login HTML raw size | 2,420 bytes | 2,420 bytes |
| Login HTML gzip transfer | Not Measured | 1,429 bytes |
| Public review HTML raw size | 12,642 bytes | 12,642 bytes |
| Public review gzip transfer | Not Measured | 4,683 bytes |
| Shared CSS gzip transfer | Not Measured | 5,669 bytes |
| LCP / INP / CLS / TTFB / FCP / TBT | Not Measured | Not Measured |

Implemented:
- Removed Google Fonts and external font preconnects from login, create and review pages.
- Added a lightweight inline login page stylesheet.
- Lazy-loaded public review fallback templates.
- Lazy-loaded QR rendering, jsQR decoding and SVG generation libraries.
- Added gzip response compression for static content.
- Added no-cache HTML and long-lived cache headers for static CSS/JS assets.
- Added Vercel static cache headers.
- Preserved QR quality and security validation.

Browser viewport, slow-network and Core Web Vitals automation was not available in the local verification environment, so these metrics are marked Not Measured rather than estimated.
