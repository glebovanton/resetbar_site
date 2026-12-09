import type { Metadata } from "next";
import type { ReactNode } from "react";
import "@fortawesome/fontawesome-free/css/all.min.css";
import "@/styles/base.css";
import "@/styles/home.css";
import "@/styles/components.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://resetbar.by"),
  title: "Resetbar - Премиальный выездной коктейль бар, бармен шоу и пирамида из бокалов для вашего мероприятия",
  description: "Resetbar предлагает премиальный барный кейтеринг с классическими барными стойками из натуральных материалов, светлыми пиджаками барменов и стильными бокалами. Наслаждайтесь коктейлями из натуральных ингредиентов и высококачественного алкоголя на вашем мероприятии в Минске.",
  keywords: "премиальный коктейль бар Минск, бармен шоу, пирамида из бокалов, выездной бар, классический бар, барный кейтеринг, натуральные ингредиенты, премиальные бокалы",
  icons: { icon: "/favicon.ico" },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return <html lang="ru"><body>{children}</body></html>;
}
