"use client";

import { Button } from "@/components/ui/button";
import { isJournalBackup } from "@/lib/dexie/backup";
import { exportBackup } from "@/lib/dexie/export";
import { importBackup } from "@/lib/dexie/import";
import { cn } from "cn";
import { Download, Upload } from "lucide-react";
import { type ChangeEvent, useEffect, useRef, useState } from "react";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "./ui/alert-dialog";

type BackupStatus = {
    message: string;
    kind: "success" | "error";
};

export default function BackupPanel() {
    const importInputRef = useRef<HTMLInputElement>(null);
    const [pendingImport, setPendingImport] = useState<File | null>(null);
    const [importing, setImporting] = useState(false);
    const [backupStatus, setBackupStatus] = useState<BackupStatus | null>(null);

    useEffect(() => {
        if (!backupStatus) return;
        const timeout = window.setTimeout(() => setBackupStatus(null), 5000);
        return () => window.clearTimeout(timeout);
    }, [backupStatus]);

    const reportBackupError = (error: unknown) => {
        setBackupStatus({
            kind: "error",
            message: error instanceof Error ? error.message : "Backup action failed.",
        });
    };

    const handleExport = async () => {
        setBackupStatus(null);

        try {
            await exportBackup();
            setBackupStatus({ kind: "success", message: "Backup downloaded." });
        } catch (error) {
            reportBackupError(error);
        }
    };

    const handleImportChange = (e: ChangeEvent<HTMLInputElement>) => {
        const file = e.currentTarget.files?.[0];
        e.currentTarget.value = "";

        if (!file) return;

        setBackupStatus(null);
        setPendingImport(file);
    };

    const confirmImport = async () => {
        const file = pendingImport;
        if (!file) return;

        setPendingImport(null);
        setBackupStatus(null);
        setImporting(true);

        try {
            const content = await file.text();
            let parsed: unknown;

            try {
                parsed = JSON.parse(content);
            } catch {
                throw new Error("That file is not valid JSON.");
            }

            if (!isJournalBackup(parsed)) {
                throw new Error("That file is not a supported Journal backup.");
            }

            await importBackup(parsed);
            setBackupStatus({ kind: "success", message: "Backup imported." });
        } catch (error) {
            reportBackupError(error);
        } finally {
            setImporting(false);
        }
    };

    return (
        <div className="space-y-5">
            <div className="flex items-start gap-3">
                <span className="border-paper/15 bg-paper/10 flex size-9 shrink-0 items-center justify-center rounded-full border">
                    <Download className="size-4" />
                </span>
                <div>
                    <h2 className="font-britney-bold text-xl">Backup</h2>
                    <p className="text-paper-muted mt-1 text-xs leading-relaxed">Keep a JSON copy of everything, or merge one back into this journal.</p>
                </div>
            </div>

            <div className="flex flex-wrap gap-2">
                <Button variant="secondary" onClick={() => void handleExport()} className="rounded-full px-5">
                    <Download className="size-4" />
                    Export backup
                </Button>
                <input ref={importInputRef} hidden type="file" accept=".json,application/json" aria-label="Import backup file" onChange={handleImportChange} />
                <Button variant="outline" disabled={importing} onClick={() => importInputRef.current?.click()} className="rounded-full px-5">
                    <Upload className="size-4" />
                    {importing ? "Importing..." : "Import backup"}
                </Button>
            </div>

            {backupStatus && (
                <p role="status" aria-live="polite" className={cn("text-xs leading-relaxed", backupStatus.kind === "success" ? "text-accent-forest" : "text-accent-clay")}>
                    {backupStatus.message}
                </p>
            )}

            <AlertDialog
                open={pendingImport !== null}
                onOpenChange={(open) => {
                    if (!open) setPendingImport(null);
                }}
            >
                <AlertDialogContent size="sm" className="bg-ink!">
                    <AlertDialogHeader>
                        <AlertDialogTitle className="font-britney-bold text-2xl">Import this backup?</AlertDialogTitle>
                        <AlertDialogDescription className="text-paper-muted">
                            This merges the backup into your current journal. Newer changes win, and anything only on this device stays. It won&apos;t delete current data.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel className="text-paper-muted rounded-full">Cancel</AlertDialogCancel>
                        <AlertDialogAction className="bg-paper text-ink hover:bg-paper/90 rounded-full px-5 font-semibold" onClick={() => void confirmImport()}>
                            Import backup
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    );
}
