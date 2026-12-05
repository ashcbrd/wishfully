import { PageIntro } from "@/components/page-intro";
export default function Privacy() {
  return (
    <>
      <PageIntro
        eyebrow="YOUR INFORMATION"
        title="Privacy and retention"
        icon="shield"
      />
      <p>
        This is a development build. Before public launch, the operator must
        publish their identity, contact details, applicable terms and
        payment/refund policy.
      </p>
      <h2>Your data</h2>
      <p>
        Hosts sign in to manage events. Guests use shared invitations and
        private management links. A private link is a credential: anyone holding
        it can change that reservation or RSVP. A browser cookie can remember
        gift reservations for up to 60 days. Drafts stay in your browser until
        saved or cleared.
      </p>
      <p>
        Hosts and authorized co-hosts see RSVP names, attendance, party members
        and answers. They cannot read gift buyers, recovery emails or management
        links through host tools. Anyone with the guest invitation can view gift
        availability, including a host who opens that link.
      </p>
      <p>
        Optional recovery emails and private links are encrypted for delivery.
        Hosts cannot read them. Retailer links open external services with their
        own privacy policies. Purchases are reported by guests, not verified
        retailer orders.
      </p>
      <h2>Account-free wishlists</h2>
      <p>
        Free standalone wishlists need no account or email. Anyone with the
        public link can view the gifts and store links, and forward the link.
        Guest visits do not create reservations or purchase records. The
        separate private editing link allows its holder to change or delete the
        list. Keep it private; lost links cannot be recovered by email.
      </p>
      <p>
        A secure browser cookie remembers your last created free wishlist for up
        to 30 days. Wishlist contents and processed photos expire 30 days after
        creation and are removed by scheduled cleanup. Editing does not extend
        this period. Deletion disables the public page immediately, with photo
        removal completed by cleanup. Minimal deletion records prevent link
        reuse and help prevent deleted content from returning after a restore.
      </p>
      <h2>Hosting and cleanup</h2>
      <p>
        Free events expire 30 elapsed days after their first publication.
        Editing and republishing do not restart the clock. Premium event passes
        last 12 calendar months from confirmed payment. Event data is removed
        after a further 30-day grace period. Unpublished drafts that were never
        published are removed after 90 days. Deletion requests hide events
        immediately and schedule permanent deletion after 30 days.
      </p>
      <p>
        Processed email payloads are cleared after sending; queue metadata is
        removed after 7 days for sent messages and 30 days otherwise. Resolved
        abuse reports are removed after 90 days; operational audit records after
        one year. Deleted slugs are retained without event contents to prevent
        link reuse. Minimal payment records are retained pending the operator’s
        documented financial retention policy; no card credentials are stored.
      </p>
      <p>
        Backups follow the configured hosting provider’s retention schedule.
        Restores must replay deletion records before serving traffic. Download
        host data from Account; reservation links can be rotated from their
        management page. This app does not sell guest identities or expose them
        in affiliate URLs.
      </p>
    </>
  );
}
