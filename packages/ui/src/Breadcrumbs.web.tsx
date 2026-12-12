"use client";

import type { ReactNode } from "react";
import type { BreadcrumbsProps } from "./types";

export function Breadcrumbs({ items, ariaLabel = "Breadcrumb", separator = "/", className = "" }: BreadcrumbsProps) {
    if (items.length === 0) {
        return null;
    }

    return (
        <nav aria-label={ariaLabel} className={`ink-breadcrumbs ${className}`.trim()}>
            <ol className="ink-breadcrumbs-list">
                {items.map((item, index) => {
                    const current = index === items.length - 1;
                    let content: ReactNode;
                    if (current) {
                        content = (
                            <span className="ink-breadcrumbs-current" aria-current="page">
                                {item.label}
                            </span>
                        );
                    } else if (item.onPress) {
                        content = (
                            <button type="button" className="ink-breadcrumbs-link" onClick={item.onPress}>
                                {item.label}
                            </button>
                        );
                    } else if (item.href) {
                        content = (
                            <a className="ink-breadcrumbs-link" href={item.href}>
                                {item.label}
                            </a>
                        );
                    } else {
                        content = <span className="ink-breadcrumbs-text">{item.label}</span>;
                    }

                    return (
                        <li key={item.id} className="ink-breadcrumbs-item">
                            {index > 0 ? (
                                <span className="ink-breadcrumbs-sep" aria-hidden>
                                    {separator}
                                </span>
                            ) : null}
                            {content}
                        </li>
                    );
                })}
            </ol>
        </nav>
    );
}
