# Pixel Perfect Match

Implement exactly the screenshot and nothing else

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/80e7b0fa-0949-4f5f-96a2-6af94ec5a0b9).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```

## Privacy Roulette

`/` is now Privacy Roulette, a multiplayer guessing game with a cybersecurity awareness lesson.
The ACE landing page moved to `/ace` (`/retailers` is unchanged). The administrator dashboard is at `/admin`.

### Configuration

| Variable | Purpose |
| --- | --- |
| `ADMIN_PASSWORD` | Administrator sign-in (8+ characters). Sign-in is disabled without it. |
| `ROULETTE_DATA_DIR` | Folder for the SQLite database and uploaded media. Default `~/.privacy-roulette`. Keep it private and persistent. |

The name and tagline are in `src/roulette/shared.ts`; colors and components are in `src/roulette/roulette.css`.

### Deployment

The server needs **Node 22.13 or newer, one running instance, and a persistent disk** (it uses `node:sqlite` and local files).
Serverless or edge hosting, including the default Lovable/Cloudflare target, can build the site but cannot run the game.

```sh
bun install --frozen-lockfile
NITRO_PRESET=node-server bun run build
ADMIN_PASSWORD='choose-a-long-one' ROULETTE_DATA_DIR=/var/lib/roulette node .output/server/index.mjs
```

Serve it over HTTPS (needed for the camera, sharing and installation).

### Install on phones

Open the site and choose **Add to Home Screen** (Safari) or **Install app** (Chrome).
No APK is produced. To make an Android package, wrap the deployed HTTPS site with a tool such as
[Bubblewrap](https://github.com/GoogleChromeLabs/bubblewrap), which needs a signing key and a
`/.well-known/assetlinks.json` file.

### Tests

`bun run test`
