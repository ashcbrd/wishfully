import { eventsEnabled } from "@/domain/launch";
import { PageIntro } from "@/components/page-intro";
import { EventPrivacy } from "@/components/event-privacy";
import { z } from "zod";
export const metadata = {
  title: "Privacy and retention | Wishfully",
  description:
    "How Wishfully handles public wishlists, private editing links, payment details, expiry and deletion.",
};
export default function Privacy() {
  if (eventsEnabled) return <EventPrivacy />;
  const operator = process.env.SITE_OPERATOR_NAME?.trim();
  const contact = z.email().safeParse(process.env.PRIVACY_CONTACT_EMAIL);
  return (
    <>
      <PageIntro
        eyebrow="YOUR INFORMATION"
        title="Privacy and retention"
        icon="seal"
      />
      {operator && contact.success ? (
        <p>
          Wishfully is operated by {operator}. For privacy questions or a data
          request, contact <a href={"mailto:" + contact.data}>{contact.data}</a>
          .
        </p>
      ) : (
        <p>
          Wishfully is currently in development. Operator and contact details
          will be published here before public launch.
        </p>
      )}
      <h2>Your wishlist and private editing link</h2>
      <p>
        You can create and view a wishlist without an account or email address.
        Anyone with the public link can see and forward its contents. The
        separate private editing link gives its holder permission to edit or
        delete the list. Keep that link private. Lost links cannot be recovered
        by email or by signing in.
      </p>
      <p>
        A browser cookie remembers your most recently created wishlist for up to
        30 days. Clearing browser data removes that shortcut. We do not use
        device fingerprinting to identify anonymous creators.
      </p>
      <h2>Cash gifts and payment QR codes</h2>
      <p>
        Payment method names, recipient names, account or mobile numbers and
        receiving QR images you add are visible to anyone with the public
        wishlist link. They can save or forward those details. Only add
        receiving information you have permission to share. Never include a
        password, PIN, OTP, login QR or card security code.
      </p>
      <p>
        Payments happen in the sender’s wallet or banking app. Wishfully does
        not collect or hold money, verify recipient details, confirm transfers
        or track contributions. Check the recipient and amount in your payment
        app before sending. Store links lead to retailers with their own privacy
        policies.
      </p>
      <h2>Expiry and deletion</h2>
      <p>
        Wishlists expire 30 elapsed days after creation. Editing does not extend
        that deadline. Expired or deleted lists and their images become
        unavailable immediately through Wishfully, and scheduled cleanup removes
        the stored content. Files guests have already downloaded cannot be
        recalled.
      </p>
      <p>
        Replaced photos and payment QR images are removed by cleanup. Minimal
        deletion records prevent deleted links from being reused or revived
        after a backup restore. Backups follow the configured provider’s
        retention schedule, and deletion records must be replayed before
        restored data is served.
      </p>
      <h2>Abuse prevention and account privacy</h2>
      <p>
        Shared pages include a report link. Rate limits and operational records
        help prevent abusive uploads. Resolved abuse reports are removed after
        90 days and audit records after one year. Existing account holders can
        manage their account, export data and request deletion in Account
        settings.
      </p>
    </>
  );
}
