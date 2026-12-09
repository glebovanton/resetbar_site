import type { Metadata } from "next";
import { PresentationSection } from "@/components/PresentationSection";
import { CustomFooter } from "@/components/CustomFooter";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
  openGraph: { type: "website", url: "/", siteName: "Reset Classic Bar", locale: "ru_BY",
    title: "Resetbar — премиальный выездной коктейль бар",
    description: "Премиальный барный кейтеринг в Минске.", images: ["/images/label-image.webp"] },
};

export default function Home() {
  return <><main><PresentationSection /></main><CustomFooter /></>;
}
