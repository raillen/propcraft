import readline from 'node:readline';
import { createStudioAgent } from '../src/agent/commands';
import type { BridgeRequestEnvelope, BridgeResponseEnvelope } from '../src/agent/protocol';

// Thin headless stdio JSON bridge exposing ONLY the typed PropCraft CommandRegistry.
// No shell execution or filesystem access is permitted.
const agent = createStudioAgent();

const rl = readline.createInterface({
  input: process.stdin,
  crlfDelay: Infinity,
});

function serializeBridgeResult(value: unknown): string {
  return JSON.stringify(value, (_key, field) => {
    if (field instanceof Uint8Array) {
      return {
        encoding: 'base64',
        byteLength: field.byteLength,
        data: Buffer.from(field).toString('base64'),
      };
    }
    if (field instanceof Float32Array || field instanceof Uint32Array) {
      return Array.from(field);
    }
    return field;
  });
}

rl.on('line', (line) => {
  const trimmed = line.trim();
  if (!trimmed) return;

  let reqId = 'unknown';
  try {
    const parsed: unknown = JSON.parse(trimmed);
    if (typeof parsed !== 'object' || parsed === null) {
      throw new Error('Request must be a JSON object.');
    }
    const req = parsed as Partial<BridgeRequestEnvelope>;
    reqId = typeof req.id === 'string' ? req.id : 'req';
    const commandName = typeof req.command === 'string' ? req.command : '';

    if (commandName === 'commands.list') {
      const response: BridgeResponseEnvelope = {
        id: reqId,
        result: {
          ok: true,
          command: 'commands.list',
          data: agent.registry.list(),
          diagnostics: [],
        },
      };
      process.stdout.write(`${serializeBridgeResult(response)}\n`);
      return;
    }

    const result = agent.registry.dispatch(commandName, req.input);
    const response: BridgeResponseEnvelope = { id: reqId, result };
    process.stdout.write(`${serializeBridgeResult(response)}\n`);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Malformed request payload.';
    const response: BridgeResponseEnvelope = {
      id: reqId,
      result: {
        ok: false,
        command: 'bridge.parse',
        data: null,
        diagnostics: [{ code: 'BRIDGE_INVALID_JSON', severity: 'error', path: '$', message }],
      },
    };
    process.stdout.write(`${serializeBridgeResult(response)}\n`);
  }
});
