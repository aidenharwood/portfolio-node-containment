const through = async (bytes: Uint8Array, transform: DecompressionStream): Promise<Uint8Array> =>
  new Uint8Array(await new Response(new Blob([bytes as Uint8Array<ArrayBuffer>]).stream().pipeThrough(transform)).arrayBuffer());

export const unwrapped = (file: Uint8Array): Promise<Uint8Array> => through(file, new DecompressionStream('deflate-raw'));
