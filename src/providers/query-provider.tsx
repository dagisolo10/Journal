"use client";

import { QueryClient, QueryClientProvider as TQueryClientProvider } from "@tanstack/react-query";
import { PropsWithChildren, useState } from "react";

export default function TanStackQueryClientProvider({ children }: PropsWithChildren) {
    const [client] = useState(() => new QueryClient());

    return <TQueryClientProvider client={client}>{children}</TQueryClientProvider>;
}
