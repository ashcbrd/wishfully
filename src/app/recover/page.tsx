import { PageIntro } from "@/components/page-intro";
import { Form } from "../forms";
import { requestRecovery } from "./actions";
export default function Recover() {
  return (
    <>
      <PageIntro
        eyebrow="LET’S FIND YOUR GIFTS"
        title="Recover private reservation links"
        icon="gift"
      />
      <p>
        Enter the email you previously saved on your reservation. This does not
        create an account.
      </p>
      <Form action={requestRecovery} label="Send recovery email">
        <label>
          Email
          <input type="email" name="email" required maxLength={254} />
        </label>
      </Form>
    </>
  );
}
