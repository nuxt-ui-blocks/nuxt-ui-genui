# OpenUI Cloud smoke check (manual)

An optional, user-run manual check. It is not part of CI and requires a real user-created key.

1. **Create a key** with `npx @openuidev/cli@latest generate-api-key` or the [key console](https://console.thesys.dev/keys).
2. **Set `apps/playground/.env`** (gitignored; the key is never committed):

   ```bash
   GENAI_PROVIDER=openui-cloud
   THESYS_API_KEY=<your key>
   GENAI_MODEL=google/gemini-3.6-flash-free
   ```

   `GENAI_MODEL` is required for the cloud provider and uses bare `{provider}/{model}` ids — exactly as the [OpenUI Cloud gateway model catalog](https://www.openui.com/cloud/gateway/models) lists them. Do not add a model-version suffix or a `c1/` prefix: `c1/google/gemini-3.6-flash-free` is rejected with `Invalid request`.

   Free models end in `-free` (currently `google/gemini-4-neon-free`, `google/gemini-4-hydrogen-free`, `google/gemini-4-carbon-free`, `google/gemini-3.6-flash-free`, `google/gemini-3.5-flash-free`, `google/gemini-3.1-pro-free`, and `google/gemini-3.1-flash-lite-free`). Paid models such as `openai/gpt-5` need Gateway credits or BYOK and otherwise answer `insufficient_balance` (`429`).
3. **Run `pnpm dev`** and confirm the badge in the Operations Center reads `openui cloud · <model>`.
4. **Send one prompt** and verify a streamed OpenUI program renders.

Notes:

- A missing `THESYS_API_KEY` or `GENAI_MODEL` answers with a 503 configuration error rather than streaming.
- No key value belongs in issues, transcripts, or tests.
- The playground chat route is a demo, not a production template — no auth, authorization, rate limiting, or production middleware.
