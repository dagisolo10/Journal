"use client";

import { useEffect, useState } from "react";

export default function useDebounced(value: string, delay = 500) {
    const [debounced, setDebounced] = useState("");

    useEffect(() => {
        const id = setTimeout(() => setDebounced(value), delay);

        return () => clearTimeout(id);
    }, [delay, value]);

    return debounced;
}
