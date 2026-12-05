import { PageIntro } from "@/components/page-intro";
import { Form } from "@/app/forms";
import { changePassword } from "../actions";
export default function Reset() {
  return (
    <>
      <PageIntro
        eyebrow="ACCOUNT SECURITY"
        title="Reset password"
        icon="shield"
      />
      <Form action={changePassword} label="Update password">
        <label>
          New password
          <input
            type="password"
            name="password"
            minLength={12}
            autoComplete="new-password"
            required
          />
        </label>
      </Form>
    </>
  );
}
