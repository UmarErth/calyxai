import moduleUrl from "../wasm/conversations.wasm?url";

type SearchExports = {
  memory: WebAssembly.Memory;
  allocate: (length: number) => number;
  release: (pointer: number, length: number) => void;
  title_matches: (title: number, titleLength: number, query: number, queryLength: number) => number;
};

export type TitleMatcher = (title: string, query: string) => boolean;

export async function loadConversationSearch(): Promise<TitleMatcher> {
  const response = await fetch(moduleUrl);
  if (!response.ok) throw new Error("Conversation search unavailable");
  const { instance } = await WebAssembly.instantiate(await response.arrayBuffer());
  const wasm = instance.exports as unknown as SearchExports;
  const encoder = new TextEncoder();
  return (title, query) => {
    const titleBytes = encoder.encode(title);
    const queryBytes = encoder.encode(query);
    const titlePointer = wasm.allocate(titleBytes.length);
    const queryPointer = wasm.allocate(queryBytes.length);
    try {
      const memory = new Uint8Array(wasm.memory.buffer);
      memory.set(titleBytes, titlePointer);
      memory.set(queryBytes, queryPointer);
      return Boolean(wasm.title_matches(titlePointer, titleBytes.length, queryPointer, queryBytes.length));
    } finally {
      wasm.release(titlePointer, titleBytes.length);
      wasm.release(queryPointer, queryBytes.length);
    }
  };
}

export const fallbackTitleMatcher: TitleMatcher = (title, query) =>
  title.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase());
