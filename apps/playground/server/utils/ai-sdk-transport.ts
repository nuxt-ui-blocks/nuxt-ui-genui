/**
 * DEMO-ONLY / OPTIONAL transport example — not part of the published framework.
 *
 * The two published libraries (`@nuxt-ui-genui/vue` and `@nuxt-ui-genui/nuxt`)
 * have ZERO dependency on the Vercel AI SDK: they speak plain OpenUI Lang text
 * and expose first-class `GenUIStreamAdapter`s (`auto`/`plainText`/`sse`/
 * `ndjson`) plus any user-supplied `parse(response)` adapter.
 *
 * This file simply shows how a host that ALREADY runs the AI SDK can keep it:
 * it is an alternate demo transport, isolated here so the framework itself
 * stays provider-agnostic. `ai` and `@ai-sdk/openai` are playground
 * devDependencies only. Nothing in packages/* imports them.
 */
import { createOpenAI } from '@ai-sdk/openai'
import { convertToModelMessages, simulateReadableStream, stepCountIs, streamText } from 'ai'
import { MockLanguageModelV3 } from 'ai/test'
import type { UIMessage } from 'ai'

/** Fully injected live options — this demo transport never reads `process.env`. */
export interface GenUILiveOptions {
  /** Generic OpenAI-compatible endpoint + key. Nothing hosted is verified by the framework. */
  apiKey: string
  baseURL?: string
  model: string
}

export interface StreamGenUIOptions {
  /** System prompt generated from the serialized library spec (never hand-written). */
  systemPrompt: string
  /** Raw UIMessage[] payload from the client. */
  messages: UIMessage[]
  /** Live path (opt-in). Absent → the deterministic mock program streams through. */
  live?: GenUILiveOptions
  /** The OpenUI Lang program the mock path streams token-by-token. */
  mockProgram?: string
  /** Live-path tool-step cap; the demo path always uses stepCountIs(1). */
  stopAfter?: number
}

/**
 * Stream errors must not leak upstream provider details (endpoint, model, key
 * hints) into the browser. The real error is logged server-side; the client
 * gets a generic message it can show.
 */
const streamOnError = (e: unknown) => {
  const error = e as { name?: unknown, message?: unknown, statusCode?: unknown, responseBody?: unknown, data?: unknown, isRetryable?: unknown }
  console.error('[genui] model stream failed', {
    name: typeof error.name === 'string' ? error.name : undefined,
    message: typeof error.message === 'string' ? error.message : undefined,
    statusCode: typeof error.statusCode === 'number' ? error.statusCode : undefined,
    responseBody: safeProviderText(error.responseBody),
    data: safeProviderText(error.data),
    isRetryable: typeof error.isRetryable === 'boolean' ? error.isRetryable : undefined
  })
  return 'The model request failed. Check the server logs for details.'
}

/** Provider diagnostics may be verbose; never forward credentials into logs. */
function safeProviderText(value: unknown): string | undefined {
  if (value === undefined || value === null) return undefined
  let text: string
  try {
    text = typeof value === 'string' ? value : JSON.stringify(value)
  } catch {
    return undefined
  }
  return text
    .replace(/(Bearer\s+)[^\s"']+/gi, '$1[redacted]')
    .replace(/("(?:apiKey|api_key|authorization|access_token|secret|token)"\s*:\s*")[^"]+/gi, '$1[redacted]')
    .slice(0, 4000)
}

/** Stream the AI SDK's UI-message-stream protocol (for `?format=ui-stream`). */
export async function streamGenUI(options: StreamGenUIOptions) {
  const { systemPrompt, messages, live, mockProgram, stopAfter = 5 } = options
  const converted = await convertToModelMessages(messages)

  if (live) {
    const openai = createOpenAI({ apiKey: live.apiKey, baseURL: live.baseURL })
    const result = streamText({
      model: openai.chat(live.model),
      system: systemPrompt,
      messages: converted,
      stopWhen: stepCountIs(stopAfter)
    })
    return result.toUIMessageStreamResponse({ onError: streamOnError })
  }

  const result = streamText({
    model: createMockModel(mockProgram ?? ''),
    system: systemPrompt,
    messages: converted,
    stopWhen: stepCountIs(1)
  })
  return result.toUIMessageStreamResponse({ onError: streamOnError })
}

/** Stream the same program as plain text — the framework's own default format. */
export async function streamGenUIText(options: StreamGenUIOptions) {
  const { systemPrompt, messages, live, mockProgram, stopAfter = 5 } = options
  const converted = await convertToModelMessages(messages)

  if (live) {
    const openai = createOpenAI({ apiKey: live.apiKey, baseURL: live.baseURL })
    const result = streamText({
      model: openai.chat(live.model),
      system: systemPrompt,
      messages: converted,
      stopWhen: stepCountIs(stopAfter),
      onError: ({ error }) => { streamOnError(error) }
    })
    return result.toTextStreamResponse()
  }

  const result = streamText({
    model: createMockModel(mockProgram ?? ''),
    system: systemPrompt,
    messages: converted,
    stopWhen: stepCountIs(1)
  })
  return result.toTextStreamResponse()
}

/** The deterministic model: streams `program` verbatim, line by line. */
function createMockModel(program: string) {
  return new MockLanguageModelV3({
    doStream: async () => ({
      stream: simulateReadableStream({
        chunks: [
          { type: 'stream-start', warnings: [] },
          { type: 'text-start', id: 'txt' },
          ...program.split('\n').map((l) => ({ type: 'text-delta' as const, id: 'txt', delta: l + '\n' })),
          { type: 'text-end', id: 'txt' },
          { type: 'finish', finishReason: { unified: 'stop', raw: undefined }, usage: {
              inputTokens: { total: 0, noCache: 0, cacheRead: undefined, cacheWrite: undefined },
              outputTokens: { total: 0, text: 0, reasoning: undefined } } }
        ]
      })
    })
  })
}
