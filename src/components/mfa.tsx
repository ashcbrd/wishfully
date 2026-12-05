"use client";
import { useActionState } from "react";
import { enrollMfa, verifyMfa, type Enrollment } from "@/app/account/actions";
import { Form } from "@/app/forms";
export function EnrollMfa() {
  const [state, action, pending] = useActionState<Enrollment, FormData>(
    enrollMfa,
    {},
  );
  return (
    <>
      <form action={action} noValidate>
        <button disabled={pending}>Set up authenticator</button>
        {state.error && <p role="alert">{state.error}</p>}
        {state.success && <p role="status">{state.success}</p>}
        {state.qr && (
          <img
            src={state.qr}
            alt="Private authenticator setup QR"
            width={200}
          />
        )}
      </form>
      {state.factor && (
        <Form action={verifyMfa.bind(null, state.factor)} label="Verify setup">
          <label>
            Six-digit code
            <input
              name="code"
              inputMode="numeric"
              pattern="[0-9]{6}"
              maxLength={6}
              required
              autoComplete="one-time-code"
            />
          </label>
        </Form>
      )}
    </>
  );
}
