"use client";

import { createContext, useContext, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import type { NavigationProfile } from "@/domain/profile";
import { eventsEnabled } from "@/domain/launch";
import { logout } from "@/app/actions";
import { Form } from "@/app/forms";
import { Icon } from "./icons/icon";
import { useNavigationDisclosure } from "./use-navigation-disclosure";
import styles from "./account-menu.module.css";

const ProfileContext = createContext<NavigationProfile | null>(null);
export const ProfileProvider = ProfileContext.Provider;
export const useNavigationProfile = () => useContext(ProfileContext);

export function AccountMenu() {
  const profile = useNavigationProfile();
  const pathname = usePathname();
  return profile ? (
    <ProfileMenu
      key={pathname + profile.firstName + profile.image}
      profile={profile}
    />
  ) : null;
}

function ProfileMenu({ profile }: { profile: NavigationProfile }) {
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
        <span className={styles.name}>{profile.firstName}</span>
        <Icon name="chevron" />
      </button>
      {open && (
        <div id={id} className={styles.panel}>
          <div
            className={styles.links}
            onClick={(event) => {
              if ((event.target as Element).closest("a")) setOpen(false);
            }}
          >
            <Link href="/wishlists/mine">My wishlists</Link>
            {eventsEnabled && <Link href="/dashboard">My events</Link>}
            <Link href="/account">Account settings</Link>
          </div>
          <Form action={logout} label="Sign out" variant="secondary" />
        </div>
      )}
    </div>
  );
}
