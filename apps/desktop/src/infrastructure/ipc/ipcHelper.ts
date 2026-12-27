import { ipcMain, type IpcMainInvokeEvent } from 'electron';
import { IPC_CHANNELS, type IpcChannel } from '@cadenze/shared';
import { ZodError, type z } from 'zod';

/**
 * Normaliza errores en la frontera IPC evitando filtrar rutas internas o trazas crudas.
 */
export function normalizeIpcError(error: unknown): Error {
  if (
    error instanceof ZodError ||
    (error instanceof Error && error.name === 'ZodError' && 'issues' in error)
  ) {
    const zodErr = error as ZodError;
    const details = zodErr.issues
      .map((issue) => `${issue.path.join('.') || 'payload'}: ${issue.message}`)
      .join('; ');
    return new Error(`INVALID_IPC_PAYLOAD: ${details}`);
  }
  if (error instanceof Error) {
    return error;
  }
  return new Error(String(error));
}

export function resetAllIpcHandlers(): void {
  for (const channel of Object.values(IPC_CHANNELS)) {
    ipcMain.removeHandler(channel);
  }
}

export function registerIpcQuery<TResult>(
  channel: IpcChannel,
  handler: (event: IpcMainInvokeEvent) => Promise<TResult> | TResult,
): void {
  ipcMain.handle(channel, async (event) => {
    try {
      return await handler(event);
    } catch (error) {
      throw normalizeIpcError(error);
    }
  });
}

export function registerValidatedIpcHandler<TSchema extends z.ZodTypeAny, TResult>(
  channel: IpcChannel,
  schema: TSchema,
  handler: (payload: z.infer<TSchema>, event: IpcMainInvokeEvent) => Promise<TResult> | TResult,
  options?: { defaultPayload?: unknown },
): void {
  ipcMain.handle(channel, async (event, rawPayload: unknown) => {
    try {
      const input =
        rawPayload === undefined && options?.defaultPayload !== undefined
          ? options.defaultPayload
          : rawPayload;
      const parsed = schema.parse(input);
      return await handler(parsed, event);
    } catch (error) {
      throw normalizeIpcError(error);
    }
  });
}
