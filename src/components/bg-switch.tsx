"use client";

import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "cn";
import { PropsWithChildren, useState } from "react";
import { Button } from "./ui/button";

type Image = "sunset" | "snow" | "birds";

export default function BackgroundSwitcher({ children }: PropsWithChildren) {
    const [show, setShow] = useState(false);
    const [image, setImage] = useState<Image>("sunset");

    const options: { value: Image; label: string }[] = [
        { value: "sunset", label: "Sunset" },
        { value: "birds", label: "Birds" },
        { value: "snow", label: "Snow" },
    ];

    return (
        <div className="relative h-screen bg-cover bg-center bg-no-repeat" style={{ backgroundImage: `linear-gradient(rgba(0, 0, 0, 0.5), rgba(0, 0, 0, 0.5)), url('/inspirations/${image}.jpg')` }}>
            <div className={cn(show ? "absolute top-1/2 left-4" : "hidden")}>
                <Select value={image} items={options} onValueChange={(value) => setImage(value as Image)}>
                    <SelectTrigger className="w-full">
                        <SelectValue placeholder="Select a goal..." />
                    </SelectTrigger>

                    <SelectContent alignItemWithTrigger={false}>
                        <SelectGroup>
                            {options.map((opt) => (
                                <SelectItem key={opt.value} value={opt.value}>
                                    <p>{opt.label}</p>
                                </SelectItem>
                            ))}
                        </SelectGroup>
                    </SelectContent>
                </Select>
            </div>

            <Button variant={"outline"} className={"absolute top-4 left-4"} onClick={() => setShow((c) => !c)}>
                {show ? "Hide" : "Show"}
            </Button>

            {children}
        </div>
    );
}
