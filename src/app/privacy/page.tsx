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
        delete an anonymous list. Keep that link private. After saving the list
        to an account, editing requires signing in to that account. An anonymous
        list cannot be recovered if both its editing link and browser shortcut
        are lost.
      </p>
      <h2>Optional free accounts</h2>
      <p>
        Without an account, a wishlist holds up to 10 items. A free account
        supports 20 items per list. Google sign-in provides your basic profile
        and email address so we can identify your account and link saved
        wishlists. Saving a list requires its private editing link. Its public
        link is not proof of ownership. Once saved, you can sign in to find and
        edit the list on another device. Guests never need an account. Signing
        in does not subscribe you to marketing emails.
      </p>
      <p>
        A browser cookie remembers your most recently created wishlist for up to
        30 days. Clearing browser data removes that shortcut. We do not use
        device fingerprinting to identify anonymous creators. Signing in uses a
        short-lived encrypted cookie and a verification cookie for the sign-in
        attempt, plus a temporary cookie for the list you choose to save. After
        signing in, a session cookie keeps you signed in until you sign out or
        the session expires.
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
      <h2>Automatic product details</h2>
      <p>
        When automatic product details are enabled, Wishfully requests the store
        link and its product photo from the retailer’s public website. Your
        store login and Wishfully editing link are not sent to the retailer.
        Public previews may be cached for up to 10 minutes. An imported photo is
        stored with your wishlist only when you save the gift. You can turn off
        automatic details and enter everything yourself.
      </p>
      <h2>Expiry and deletion</h2>
      <p>
        Wishlists expire 30 elapsed days after creation. Editing does not extend
        that deadline, and neither does saving a list to an account. Expired or
        deleted lists and their images become unavailable immediately through
        Wishfully, and scheduled cleanup removes the stored content. Files
        guests have already downloaded cannot be recalled.
      </p>
      <p>
        Requesting account deletion hides its saved wishlists and images
        immediately. You can cancel within 30 days; a list returns only if it
        has not already expired or been deleted. After the account deletion
        period, the account and its remaining lists are deleted. Unsaved
        anonymous lists are separate and must be deleted using their private
        editing links.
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
