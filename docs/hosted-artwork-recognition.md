# TODO for Meyhad — Evaluate hosted artwork recognition in the mobile app

**Status** Open, low priority. The current scanner uses visual search, exhibition catalogues and wall labels. There is no generative fallback enabled.

## Instructions for Meyhad’s agent

1. Work on the scan branch. Check the repository’s AGENTS.md and current Expo version first. Limit the experiment to iOS and Android. Keep web behavior unchanged and keep model weights out of the app.
2. Establish a baseline with the existing scanner. On the original 20 independent visitor photos, visual search found 10 works. Local Qwen3-VL 4B added zero verified identifications, made three unreliable suggestions and abstained seven times. Keep these photos out of the index and prompts. Use the original files as queries only if available and approved for sending to the selected provider.
3. Start with a small server-side evaluation of hosted Qwen3-VL Plus. Check [Alibaba Cloud’s current vision API documentation](https://www.alibabacloud.com/help/en/model-studio/qwen-vl-compatible-with-openai), region, retention terms and cost before running it. Use a server secret and an approved endpoint. Keep credentials out of source control, Expo public variables, the device and logs. Agree on a spending limit before enabling paid requests.
4. Preserve the scanner’s existing visual results. Only offer a separate AI action after an empty result in src/components/ScanArtwork.tsx. Explain which provider receives the reduced photo and optional exhibition details. Require explicit consent for that request. In src/scanner.ts and scanner/server.py use a dedicated cloud consent field. Older clients and ordinary searches must never trigger uploads. Strip metadata and send only the agreed content. Update PRIVACY.md before enabling the feature.
5. Keep suggested title and artist separate from verified matches. Allow an unknown answer and an artist-only answer. Never overwrite fields without a tap, save the query for training or add a suggestion to the reference database. On timeout, invalid output or provider error, leave label pairing and manual entry available.
6. Test successful matches, no consent, cancellation, missing keys, timeouts and invalid responses with a simulated provider first. Verify iOS and Android behavior, run lint, type checking and scanner tests, and inspect the exported app for model files or secrets. Require authentication, rate limits and cost controls before exposing a paid endpoint.
7. Report incremental verified identifications, incorrect suggestions, unknowns, latency and cost per scan. Check exact works against independent evidence and include a fresh group of contemporary works before recommending rollout. Keep the feature disabled unless it adds meaningful verified matches at acceptable cost and error rates.

## Optional SearchAPI test

- [ ] Meyhad — Evaluate [SearchAPI’s Google Lens endpoint](https://www.searchapi.io/docs/google-lens) as a fallback for unidentified mobile scans. This experiment is on hold. No SearchAPI requests have been made.

In a manual Google Lens test, all 10 photos Iris missed had matching images online. Eight had title suggestions and two had only the artist. The browser included AI Overviews, so measure what the API returns on its own before considering an additional model.

If you revisit this, run an isolated server-side test on the same 20 photos with permission to share them. Check pricing and retention first. Strip metadata, use short-lived signed image URLs, keep the API key server-side and remove the hosted copies after testing. Start with one lookup per photo and no artist or title hints.

Verify titles against independent sources. Report exact works, artist-only results, errors and unknowns separately, including how many of the 10 misses were recovered. Record latency and cost per lookup and per additional verified work. Treat these 20 as a smoke test. Before recommending changes, evaluate a separate set spanning eras, regions, media and venues. Include works absent from the index, similar works by the same artist and non-art photos. Report coverage and false matches by group.
