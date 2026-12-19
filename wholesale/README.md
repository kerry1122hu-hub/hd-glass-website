# High Doh Group | Wholesale preview

The legacy site at the repository root is independent. Work in this directory on the preview branch. Node 24 LTS or newer with node:sqlite is required.

## Public preview

Run `npm ci`, `npm run build` and `node scripts/preview.mjs` from a clean checkout. Move any prior preview-out directory aside first. Deploy only the resulting preview-out folder at the root of a standalone static site with extensionless HTML routes. Do not publish the repository directory or apply the legacy root redirect.

Edit data/products.example.csv to maintain the public catalogue. Keep aud_ex_gst blank. Images and video are in public. Never commit live pricing, member lists, SMTP credentials or enquiry data.

The static preview blocks indexing, simulates forms locally, and disables authentication. Check category filters, product quantities, the quote list after reload, video playback and the sample confirmation before sharing. Netlify watches codex/wholesale-preview using the root netlify.toml. After a push, verify that /revision.txt matches the Git commit and that /catalogue loads without login. The main branch remains independent.

## Server deployment

For a separate live deployment, set up persistent storage and private environment variables using .env.example. Supply the private data/products.csv on the server, use HTTPS, remove DEMO_ONLY and configure outbound email. Verify account approval, pricing access, enquiry delivery and SEO before enabling PUBLISH=yes. Never expose the database, CSV or application directory as static files.

The factory film is stored as ordered binary parts. The build and dev commands run scripts/video.mjs to reconstruct the MP4 and check its SHA-256 before serving.
