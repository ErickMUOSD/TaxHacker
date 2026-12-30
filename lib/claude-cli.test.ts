import { chmod, mkdtemp, readFile, rm, writeFile } from "fs/promises"
import os from "os"
import path from "path"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { runClaudeCli } from "./claude-cli"

let dir: string

/** Installs a fake `claude` that records its call, then runs `body`. */
async function fakeCli(body: string) {
  const file = path.join(dir, "claude.cjs")
  await writeFile(
    file,
    `#!${process.execPath}
const input = require("fs").readFileSync(0, "utf8")
require("fs").writeFileSync(${JSON.stringify(path.join(dir, "call.json"))}, JSON.stringify({ args: process.argv.slice(2), input, env: process.env }))
const emit = (event) => console.log(JSON.stringify(event))
${body}
`
  )
  await chmod(file, 0o755)
  vi.stubEnv("CLAUDE_CLI_PATH", file)
}

const request = {
  model: "claude-opus-5-6",
  prompt: "Extract",
  schema: { type: "object" },
  attachments: [{ contentType: "image/webp", base64: "AAAA" }],
}

describe("runClaudeCli", () => {
  beforeEach(async () => {
    dir = await mkdtemp(path.join(os.tmpdir(), "claude-cli-"))
  })
  afterEach(async () => {
    vi.unstubAllEnvs()
    await rm(dir, { recursive: true, force: true })
  })

  it("sends the images with no tools and without the app's secrets", async () => {
    vi.stubEnv("DATABASE_URL", "postgresql://secret")
    vi.stubEnv("ANTHROPIC_API_KEY", "test-key")
    await fakeCli(`emit({ type: "system" }); emit({ type: "result", is_error: false, structured_output: { total: 75 } })`)

    expect(await runClaudeCli(request)).toEqual({ total: 75 })

    const call = JSON.parse(await readFile(path.join(dir, "call.json"), "utf8"))
    expect(call.args[call.args.indexOf("--tools") + 1]).toBe("")
    expect(call.args).toContain("--strict-mcp-config")
    expect(call.env.DATABASE_URL).toBeUndefined()
    expect(call.env.ANTHROPIC_API_KEY).toBe("test-key")
    expect(JSON.parse(call.input).message.content[0].source).toEqual({
      type: "base64",
      media_type: "image/webp",
      data: "AAAA",
    })
  })

  it("reports API errors with their HTTP status", async () => {
    await fakeCli(
      `emit({ type: "result", subtype: "success", is_error: true, api_error_status: 429, result: "Rate limited" }); process.exitCode = 1`
    )
    await expect(runClaudeCli(request)).rejects.toMatchObject({ message: "Claude CLI: Rate limited", status: 429 })
  })

  it("fails when there is no structured output or no result", async () => {
    await fakeCli(`emit({ type: "result", is_error: false, result: "hi" })`)
    await expect(runClaudeCli(request)).rejects.toThrow("no structured output")
    await fakeCli(`console.error("boom"); process.exitCode = 1`)
    await expect(runClaudeCli(request)).rejects.toThrow("code 1: boom")
  })

  it("kills a run that takes too long", async () => {
    await fakeCli(`setTimeout(() => {}, 60000)`)
    await expect(runClaudeCli({ ...request, timeoutMs: 300 })).rejects.toThrow("timed out")
  })

  it("explains a missing CLI", async () => {
    vi.stubEnv("CLAUDE_CLI_PATH", path.join(dir, "missing"))
    await expect(runClaudeCli(request)).rejects.toThrow("not found on the server")
  })

  it("rejects option-like model names and unsupported files before running", async () => {
    await expect(runClaudeCli({ ...request, model: "--settings" })).rejects.toThrow("Invalid Claude model")
    await expect(
      runClaudeCli({ ...request, attachments: [{ contentType: "application/msword", base64: "" }] })
    ).rejects.toThrow("only analyze images")
  })
})
