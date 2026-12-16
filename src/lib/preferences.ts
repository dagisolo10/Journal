import type { User, UserPreferences } from "@/types/models";

const BACKGROUND_COUNT = 9;

export const BACKGROUND_OPTIONS = Array.from({ length: BACKGROUND_COUNT }, (_, index) => {
    const value = String(index + 1);
    return { value, label: value };
});

export const BACKGROUND_INTERVAL_OPTIONS = [
    { value: "3000", label: "3s" },
    { value: "5000", label: "5s" },
    { value: "8000", label: "8s" },
    { value: "15000", label: "15s" },
    { value: "30000", label: "30s" },
];

export const DEFAULT_PREFERENCES: UserPreferences = {
    background: {
        imageId: "1",
        autoCycle: true,
        intervalMs: 8000,
    },
};

export function getPreferences(user?: Pick<User, "preferences"> | null): UserPreferences {
    const background = user?.preferences?.background;

    const requestedImage = background?.imageId;
    const imageId = requestedImage && BACKGROUND_OPTIONS.some((option) => option.value === requestedImage) ? requestedImage : DEFAULT_PREFERENCES.background.imageId;

    const requestedInterval = background?.intervalMs;
    const intervalMs = requestedInterval !== undefined && BACKGROUND_INTERVAL_OPTIONS.some((option) => Number(option.value) === requestedInterval) ? requestedInterval : DEFAULT_PREFERENCES.background.intervalMs;

    return {
        background: {
            imageId,
            intervalMs,
            autoCycle: background?.autoCycle ?? DEFAULT_PREFERENCES.background.autoCycle,
        },
    };
}
