"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function AccountLink({
  signedIn,
  label,
  className,
  children,
}: {
  signedIn: boolean;
  label: string;
  className?: string;
  children?: React.ReactNode;
}) {
  const pathname = usePathname();
  const href = signedIn ? "/account" : `/sign-in?next=${encodeURIComponent(pathname)}`;

  return (
    <Link href={href} className={className}>
      {label}
      {children}
    </Link>
  );
}
