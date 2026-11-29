import "server-only";

export async function afterCommit(label: string, run: () => Promise<unknown>) {
  try {
    await run();
  } catch (error) {
    console.error(`${label} failed after the record was saved`, error);
  }
}
