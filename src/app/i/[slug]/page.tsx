import { Shared } from "@/components/shared-invitation";
export default function InvitationOnly(props: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ invite?: string; budget?: string }>;
}) {
  return <Shared {...props} invitationOnly />;
}
