import { ReactNode } from "react";

type Props = {
    intro: ReactNode;
    form: ReactNode;
    list: ReactNode;
};

export default function PageLayout({ intro, form, list }: Props) {
    return (
        <div className="page animate-rise">
            {intro}
            <div className="mt-14 grid items-start gap-6 lg:mt-20 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:gap-10">
                <section className="panel animate-enter-delayed overflow-hidden p-6 sm:p-8 lg:sticky lg:top-28">{form}</section>
                <section className="min-w-0">{list}</section>
            </div>
        </div>
    );
}
