"use client";

import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

type InternalProps = ComponentProps<typeof Link> & {
    className?: string;
    children?: ReactNode;
};

type ExternalProps = {
    href: string;
    className?: string;
    children?: ReactNode;
    target?: string;
    rel?: string;
};

function isExternal(href: string) {
    return href.startsWith("http://") || href.startsWith("https://") || href.startsWith("//");
}

export function PlainLink(props: InternalProps | ExternalProps) {
    const className = ["ink-plain-link", props.className].filter(Boolean).join(" ");
    if (typeof props.href === "string" && isExternal(props.href)) {
        const { href, children, target, rel } = props as ExternalProps;
        return (
            <a href={href} className={className} target={target} rel={rel}>
                {children}
            </a>
        );
    }
    const { className: _ignored, ...rest } = props as InternalProps;
    return <Link {...rest} className={className} />;
}
