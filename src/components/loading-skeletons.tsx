import { Skeleton } from "@/components/ui/skeleton";

export function LineSkeleton({ width = "w-full" }: { width?: string }) {
    return <Skeleton className={`h-3 ${width}`} />;
}

export function CardListSkeleton({ count = 3 }: { count?: number }) {
    return (
        <div className="space-y-4">
            {Array.from({ length: count }).map((_, i) => (
                <div key={i} className="panel-soft p-6 sm:p-7">
                    <div className="flex items-start justify-between gap-4">
                        <div className="min-w-0 flex-1 space-y-3">
                            <Skeleton className="h-2.5 w-24 rounded-full" />
                            <Skeleton className="h-7 w-2/3" />
                        </div>
                        <Skeleton className="size-8 rounded-full" />
                    </div>
                    <div className="border-paper/10 mt-5 space-y-2 border-l-2 pl-5">
                        <Skeleton className="h-3 w-full" />
                        <Skeleton className="h-3 w-5/6" />
                    </div>
                    <div className="mt-5 flex justify-between gap-4">
                        <Skeleton className="h-2.5 w-20 rounded-full" />
                        <Skeleton className="h-2.5 w-24 rounded-full" />
                    </div>
                </div>
            ))}
        </div>
    );
}

export function EntryListSkeleton({ count = 3 }: { count?: number }) {
    return (
        <div className="space-y-5">
            {Array.from({ length: count }).map((_, i) => (
                <div key={i} className="bg-ink/75 border-paper/12 rounded-[24px] border p-6 sm:p-8">
                    <div className="flex items-start justify-between gap-4">
                        <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-3">
                                <Skeleton className="h-2.5 w-24 rounded-full" />
                                <Skeleton className="h-px flex-1" />
                            </div>
                            <Skeleton className="mt-4 h-8 w-2/3" />
                        </div>
                        <Skeleton className="size-8 rounded-full" />
                    </div>
                    <div className="border-paper/10 mt-5 space-y-2 border-l-2 pl-5">
                        <Skeleton className="h-3 w-full" />
                        <Skeleton className="h-3 w-full" />
                        <Skeleton className="h-3 w-4/5" />
                    </div>
                </div>
            ))}
        </div>
    );
}

export function HomeListSkeleton({ rows = 3 }: { rows?: number }) {
    return (
        <ul className="space-y-4">
            {Array.from({ length: rows }).map((_, i) => (
                <li key={i} className="border-paper/10 flex items-center gap-4 border-t pt-4 first:border-0 first:pt-0">
                    <Skeleton className="h-2.5 w-20 rounded-full" />
                    <Skeleton className="h-3 flex-1" />
                </li>
            ))}
        </ul>
    );
}
