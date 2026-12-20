import type { AnchorHTMLAttributes, MouseEvent } from "react";
import { navigate } from "./next-navigation";

type Props = AnchorHTMLAttributes<HTMLAnchorElement> & { href: string; replace?: boolean; scroll?: boolean; prefetch?: boolean };
export default function Link({ href, replace, scroll, prefetch, onClick, ...rest }: Props) {
  void prefetch;
  return (
    <a
      href={href}
      {...rest}
      onClick={(e: MouseEvent<HTMLAnchorElement>) => {
        onClick?.(e);
        if (e.defaultPrevented) return;
        e.preventDefault();
        navigate(href, !!replace, scroll !== false);
      }}
    />
  );
}
