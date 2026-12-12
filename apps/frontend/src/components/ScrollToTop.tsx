"use client";

import { useEffect, useState } from "react";
import { ArrowUp } from "lucide-react";
import { IconButton } from "@/components/IconButton";

export function ScrollToTop({
    label,
    threshold = 320,
}: {
    label: string;
    threshold?: number;
}) {
    const [visible, setVisible] = useState(false);

    useEffect(() => {
        function onScroll() {
            setVisible(window.scrollY > threshold);
        }
        onScroll();
        window.addEventListener("scroll", onScroll, { passive: true });
        return () => window.removeEventListener("scroll", onScroll);
    }, [threshold]);

    if (!visible) return null;

    return (
        <div className="af-scroll-top">
            <IconButton
                icon={ArrowUp}
                label={label}
                variant="secondary"
                size="icon"
                onPress={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            />
        </div>
    );
}
