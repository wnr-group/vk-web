import type { FormState } from "@/lib/forms";

export function FormStatus({ state }: { state: FormState<unknown> }) {
  if (state.status === "error") {
    return (
      <p role="alert" className="text-sm text-danger">
        {state.message}
      </p>
    );
  }
  if (state.status === "success" && state.message) {
    return (
      <p role="status" className="text-sm text-success">
        ✓ {state.message}
      </p>
    );
  }
  return null;
}
