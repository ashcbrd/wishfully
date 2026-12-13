"use client";

import { createContext, useContext, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import type { NavigationProfile } from "@/domain/profile";
import { eventsEnabled } from "@/domain/launch";
import { logout } from "@/app/actions";
import { Form } from "@/app/forms";
import { useNavigationDisclosure } from "./use-navigation-disclosure";
import styles from "./account-menu.module.css";

const ProfileContext = createContext<NavigationProfile | null>(null);
export const ProfileProvider = ProfileContext.Provider;
export const useNavigationProfile = () => useContext(ProfileContext);

type NavigationLink = { href: string; label: string };

export function AccountMenu({
  links = [],
}: {
  links?: readonly NavigationLink[];
}) {
  const profile = useNavigationProfile();
  const pathname = usePathname();
  return profile ? (
    <ProfileMenu
      key={pathname + profile.firstName + profile.image}
      profile={profile}
      links={links}
    />
  ) : null;
}

function ProfileMenu({
  profile,
  links,
}: {
  profile: NavigationProfile;
  links: readonly NavigationLink[];
}) {
  const navigation = Array.from(
    new Map(
      [
        { href: "/wishlists/new", label: "Create wishlist" },
        { href: "/wishlists/mine", label: "My wishlists" },
        ...links,
        ...(eventsEnabled ? [{ href: "/dashboard", label: "My events" }] : []),
        { href: "/account/invite", label: "Invite friends" },
        { href: "/account", label: "Account settings" },
      ].map((link) => [link.href, link]),
    ).values(),
  );
  const { open, setOpen, root, button, id, onKeyDown, onBlur } =
    useNavigationDisclosure();
  const [imageFailed, setImageFailed] = useState(false);
  return (
    <div
      ref={root}
      className={styles.root}
      onKeyDown={onKeyDown}
      onBlur={onBlur}
    >
      <button
        ref={button}
        type="button"
        className={styles.trigger}
        aria-label={`${profile.firstName}, account menu`}
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen(!open)}
      >
        <span className={styles.avatar} aria-hidden="true">
          {profile.image && !imageFailed ? (
            <Image
              src={profile.image}
              alt=""
              width={36}
              height={36}
              onError={() => setImageFailed(true)}
            />
          ) : (
            Array.from(profile.firstName)[0]?.toUpperCase()
          )}
        </span>
      </button>
      {open && (
        <div id={id} className={styles.panel}>
          <div
            className={styles.links}
            onClick={(event) => {
              if ((event.target as Element).closest("a")) setOpen(false);
            }}
          >
            {navigation.map((link) => (
              <Link key={link.href} href={link.href}>
                {link.label}
              </Link>
            ))}
          </div>
          <Form action={logout} label="Sign out" variant="secondary" />
        </div>
      )}
    </div>
  );
}
