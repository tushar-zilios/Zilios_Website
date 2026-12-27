# Zef website

The public website: ten static pages, plain TypeScript for the demos, no framework and no requests to other hosts.

```bash
npm install
npm run dev            # http://localhost:5177
npm test               # the arithmetic behind the demos
npm run build          # dist/, for a web server
npm run build:preview  # dist-preview/, opens from any folder
```

## The idea

The business is a building, drawn from above. Each module is a room, a link between two modules is a door, and the people of a made-up company (Northwind Studio) are seen from overhead at their desks. The home page opens on the whole plan, then follows those people through one working day.

- **Walls are thick and solid black** (`--w`). Things are never boxed in rounded cards; they stand in rooms.
- **Each module has a floor colour and a floor pattern** (`.in-accounts`, `.in-tracker`, `.in-workspace`, `.in-zi`). White is the hall, grey is outside, where the limits of the product are listed.
- **Gold is the route something took**, or what the visitor just changed. Nothing else is gold except the product's own buttons.
- Lettering is Anek Latin at its widest. Inside the product windows it is Inter, as in the app.
- The numbers add up. `src/books.ts` posts the demo invoice by double entry.

## Before it goes live

Everything to fill in is in `site/config.ts`:

| Setting | Now | What it does |
|---|---|---|
| `contactEmail` | empty | Shown after the walkthrough form |
| `walkthroughEndpoint` | empty | Where the form posts its JSON. While both are empty the form only prepares text to copy, and says so |
| `prices` | all `null` | Rupees per person per month. The pricing page counts seats until these are set |
| `url` | `https://zilios.in` | Used in canonical links and share cards |

## Where things are

| Path | What |
|---|---|
| `*.html` | One file per page. `<!--head-->`, `<!--header-->` and `<!--footer-->` come from `site/partials.ts`, and `<!--plan:name-->` from `site/plans.ts` |
| `site/config.ts` | Settings, page titles and descriptions. A new page needs an entry here |
| `site/plans.ts` | Furniture, people and the drawing at the top of each inner page |
| `src/chrome.ts` | Menu, and the small plan in the header that shows which room you are in |
| `brand/floorplan.py` | The plan in 3D. Run it with Blender to rebuild `public/map/` (the model and the header pictures) |
| `src/theme.ts` | Light and dark. The dark colours are in `src/styles/foundations.css`; the head script that sets the theme is in `site/partials.ts`, and its hash is in `vercel.json` and `nginx.conf` |
| `src/demos/` | One file per demo |
| `src/styles/` | `foundations` (tokens, type, header, footer), `furniture` (floors and drawings), `rooms` (sections, walls and doors), `plan` (top of the home page), `app` (pieces of the product), then one file per page |
| `public/og.png` | The picture shown when a link is shared: the home page at 1200 by 630 without its buttons |

`Dockerfile` and `nginx.conf` serve `dist/` on port 3000, with `/accounts` answering from `accounts.html`.

## The earlier look

`looks/shutter.tar.gz` is the full source of the first design, a day behind a rolling shop shutter. The text and the demos are nearly the same. To see it, unpack it into an empty folder and run `npm install` and `npm run dev` there.
