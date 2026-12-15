"use client";

import { seedJournalData } from "@/lib/dexie/seed";
import { PropsWithChildren, useEffect } from "react";

export default function SeedProvider({ children }: PropsWithChildren) {
    useEffect(() => void seedJournalData(), []);

    return children;
}
