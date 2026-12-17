import { toast } from "@/components/ui/toast";

type FeedbackCopy = {
    success: string;
    failure: string;
    detail?: string;
    failureDetail?: string;
};

export async function withToast(action: () => Promise<unknown>, copy: FeedbackCopy): Promise<boolean> {
    try {
        await action();
        toast.add({ title: copy.success, description: copy.detail, type: "success" });
        return true;
    } catch {
        toast.add({ title: copy.failure, description: copy.failureDetail ?? "Please try again.", type: "error", priority: "high" });
        return false;
    }
}

export function showToast(title: string, description: string, type: "success" | "error" | "info" | "warning" = "info") {
    toast.add({ title, description, type, ...(type === "error" ? { priority: "high" as const } : {}) });
}
