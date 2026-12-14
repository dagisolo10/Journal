import { default as Britney, default as PlusJakarta } from "next/font/local";

const britneyBold = Britney({ weight: "700", variable: "--font-britney-bold", src: "../../public/fonts/Britney/Britney-Variable.ttf" });
const britneyBlack = Britney({ weight: "900", variable: "--font-britney-black", src: "../../public/fonts/Britney/Britney-Variable.ttf" });
const britneyLight = Britney({ weight: "300", variable: "--font-britney-light", src: "../../public/fonts/Britney/Britney-Variable.ttf" });
const britneyMedium = Britney({ weight: "500", variable: "--font-britney-medium", src: "../../public/fonts/Britney/Britney-Variable.ttf" });
const britneyRegular = Britney({ weight: "400", variable: "--font-britney-regular", src: "../../public/fonts/Britney/Britney-Variable.ttf" });
const britneySemibold = Britney({ weight: "600", variable: "--font-britney-semibold", src: "../../public/fonts/Britney/Britney-Variable.ttf" });
const britneyExtraBold = Britney({ weight: "800", variable: "--font-britney-extrabold", src: "../../public/fonts/Britney/Britney-Variable.ttf" });

const plusJakartaBold = PlusJakarta({ weight: "700", variable: "--font-plus-bold", src: "../../public/fonts/PlusJakartaSans/PlusJakartaSans-Bold.ttf" });
const plusJakartaLight = PlusJakarta({ weight: "300", variable: "--font-plus-light", src: "../../public/fonts/PlusJakartaSans/PlusJakartaSans-Light.ttf" });
const plusJakartaMedium = PlusJakarta({ weight: "500", variable: "--font-plus-medium", src: "../../public/fonts/PlusJakartaSans/PlusJakartaSans-Medium.ttf" });
const plusJakartaRegular = PlusJakarta({ weight: "400", variable: "--font-plus-regular", src: "../../public/fonts/PlusJakartaSans/PlusJakartaSans-Regular.ttf" });
const plusJakartaSemibold = PlusJakarta({ weight: "600", variable: "--font-plus-semibold", src: "../../public/fonts/PlusJakartaSans/PlusJakartaSans-SemiBold.ttf" });
const plusJakartaExtraBold = PlusJakarta({ weight: "800", variable: "--font-plus-extrabold", src: "../../public/fonts/PlusJakartaSans/PlusJakartaSans-ExtraBold.ttf" });

export const britney = [
    //
    britneyBold.variable,
    britneyBlack.variable,
    britneyLight.variable,
    britneyMedium.variable,
    britneyRegular.variable,
    britneySemibold.variable,
    britneyExtraBold.variable,
];
export const plusJakarta = [
    //
    plusJakartaBold.variable,
    plusJakartaLight.variable,
    plusJakartaMedium.variable,
    plusJakartaRegular.variable,
    plusJakartaSemibold.variable,
    plusJakartaExtraBold.variable,
];
