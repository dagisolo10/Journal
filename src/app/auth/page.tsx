import Link from "next/link";

const ERROR_COPY: Record<string, string> = {
    missing_code: "The sign-in response was missing an authorization code.",
    authentication_failed: "We could not verify that sign-in attempt.",
    user_not_found: "We could not load your account after signing in.",
    profile_failed: "Your account signed in, but the journal profile could not be prepared.",
};

export const instant = false;

export default async function AuthPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
    const { error } = await searchParams;
    const detail = (error && ERROR_COPY[error]) || "We could not complete that sign-in attempt.";

    return (
        <main className="page flex min-h-[70vh] items-center justify-center">
            <section className="panel w-full max-w-lg space-y-5 p-8 text-center sm:p-10">
                <p className="editorial-kicker">Account</p>
                <h1 className="font-britney-bold text-4xl">Sign-in didn&apos;t finish.</h1>
                <p className="text-paper-muted text-sm leading-relaxed">{detail}</p>
                <Link href="/" className="bg-paper text-ink hover:bg-paper/90 inline-flex min-h-11 items-center justify-center rounded-full px-6 py-3 text-sm font-semibold transition-colors">
                    Return to sign in
                </Link>
            </section>
        </main>
    );
}
