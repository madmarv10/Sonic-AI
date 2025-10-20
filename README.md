## Sonic AI (Standalone)

A standalone build of the Sonic AI Audio-to-Text page extracted from Fewfinder. It lets you upload audio/video, performs transcription via the backend API, supports translation, and exports PDF.

### Develop

1. Install dependencies:
   - `npm install`
2. Start dev server:
   - `npm run dev`

### Build

Run `npm run build`. The static site will be in `dist/` and can be deployed as its own site.

### Configuration

- Backend endpoint: update `API_URL` in `src/AudioToTextPage.jsx` if needed.
- PDF export uses `jspdf` loaded dynamically.
