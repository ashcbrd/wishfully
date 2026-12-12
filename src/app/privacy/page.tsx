import { eventsEnabled } from "@/domain/launch";
import { PageIntro } from "@/components/page-intro";
import { EventPrivacy } from "@/components/event-privacy";
import { z } from "zod";
import { anonymousGiftLimit, accountGiftLimit } from "@/domain/free-wishlist";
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
        title="Wishfully privacy policy"
        icon="seal"
      />
      <p className="subtle">Last updated: 10 December 2026</p>
      <p>
        Wishfully helps you make a wishlist of gift ideas, store links and
        optional cash gifts, then share it by link or QR code. This policy
        explains what information we use, why we use it and your choices.
      </p>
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
        Without an account, a wishlist holds up to {anonymousGiftLimit} items. A
        free account supports {accountGiftLimit} items per list. Saving a list
        requires its private editing link. Its public link is not proof of
        ownership. Once saved, you can sign in to find and edit the list on
        another device. Guests never need an account. Signing in does not
        subscribe you to marketing emails.
      </p>
      <h2>Google sign-in and your profile</h2>
      <p>
        If you choose Google sign-in, Google shares your name, email address,
        profile photo URL and Google account identifier with Wishfully. We use
        these details to create or recognize your account, keep your saved
        wishlists connected to you and show your first name and photo in your
        account menu. We do not receive your Google password or request access
        to your Gmail messages, contacts, Drive files or calendar.
      </p>
      <p>
        Your sign-in profile is stored by Supabase, our authentication and
        database provider. It is not added to public wishlists automatically.
        Your profile photo may be retrieved from Google and resized by our
        hosting service. We do not sell Google account data, use it for
        advertising or use it to train artificial intelligence models.
        Wishfully’s use of information received from Google APIs follows the{" "}
        <a href="https://developers.google.com/terms/api-services-user-data-policy">
          Google API Services User Data Policy
        </a>
        , including its Limited Use requirements.
      </p>
      <h2>Invites and design rewards</h2>
      <p>
        When you accept a personal invite, an encrypted cookie remembers it in
        this browser for up to 30 days. After you sign up, we store which
        account invited you so your first published wishlist can count toward
        their design rewards. Public wishlist creation links can also provide
        referral credit. Friends see their progress, not a list of invited
        accounts. Referral records are removed when the linked account is
        deleted; earned design rewards remain until the reward owner’s account
        is deleted.
      </p>
      <h2>Cookies and information you add</h2>
      <p>
        A browser cookie remembers your most recently created wishlist for up to
        30 days. Clearing browser data removes that shortcut. We do not use
        device fingerprinting to identify anonymous creators. Signing in uses a
        short-lived encrypted cookie and a verification cookie for the sign-in
        attempt, plus a temporary cookie for the list you choose to save. After
        signing in, a session cookie keeps you signed in until you sign out or
        the session expires.
      </p>
      <p>
        We store the wishlist names, messages, gift details, links, photos and
        receiving details you choose to add. Drafts are private until you
        publish them. Some unfinished gift text is kept in your browser tab to
        help you return to a form; payment details and uploaded files are
        excluded from that form draft. Sharing tools process your chosen labels,
        colors and public wishlist QR to create an image. Generated Story
        downloads are not stored as a personal image gallery on our servers.
      </p>
      <p>
        A custom wishlist link is optional and available to signed-in owners.
        Short, memorable links can be easier for others to guess. They follow
        the same publishing and expiry rules as other wishlist links. We retain
        claimed link names after a wishlist is removed so old links cannot be
        assigned to someone else. The retired name no longer opens a wishlist.
      </p>
      <h2>Service providers and security</h2>
      <p>
        Railway hosts Wishfully, Supabase provides account authentication and
        database services, and Cloudflare R2 stores and delivers uploaded
        images. These providers process the information needed to operate those
        services. Google handles Google sign-in. Hosting and security records
        may include request times, network addresses, browser information and
        errors used to operate the site, diagnose problems and limit abuse.
        Providers may process data outside the Philippines.
      </p>
      <p>
        We use HTTPS, protected session cookies and access checks for account
        changes and unpublished content. Public sharing is your choice and makes
        the information you publish accessible to anyone with the link. We may
        disclose information when required by law or when needed to investigate
        abuse and protect users.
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
      <h2>Your choices and changes to this policy</h2>
      <p>
        You can edit or delete a wishlist, sign out, export your account data
        and request account deletion from Account settings. You can also remove
        Wishfully’s access in your Google Account’s third-party connections
        settings. Removing Google access does not itself delete your Wishfully
        account or published wishlists. Contact the privacy address above if you
        need help accessing, correcting or deleting your data.
      </p>
      <p>
        We will update this page and its date when our practices change. If we
        materially change how we use Google account data, we will notify
        affected users and obtain consent where required before that new use.
      </p>
    </>
  );
}
