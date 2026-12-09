import { alcoholSorbetCocktail, classicSorbetCocktail, classicSorbetCocktails, barCostTableHeaders, barCostTableData, presentationOffers, presentationSlider, sorbetCostTableHeaders, sorbetCostTableData } from "@/data/content";
import { CallUsButton } from "./CallUsButton";
import { BarSlider } from "./BarSlider";
import { BarTable } from "./BarTable";
import { CocktailsList } from "./CocktailsList";
import type { ReactNode } from "react";

function Section({ children, dark = false, className = "" }: { children: ReactNode; dark?: boolean; className?: string }) {
  return <section className={`section ${dark ? "deep-dark-bg" : ""} ${className}`}><div className="container">{children}</div></section>;
}
export function PresentationSection() {
  return <div className="presentation-section">
    <div className="intro-image"><h1 className="main-title" aria-label="Reset bar">R<span>e</span>S<span>e</span>T</h1><h2 className="secondary-title">CLASSIC <br />BAR</h2><CallUsButton /></div>
    {presentationOffers.map((offer, i) => <Section key={offer.image} className="app-brief" dark={i % 2 === 1}><div className="row"><div className="col-sm-6 left-align">{offer.name && <><h2 className="white-text">{offer.name}</h2><div className="colored-line-left" /></>}<div dangerouslySetInnerHTML={{__html:offer.description}} /></div><div className="col-sm-6"><div className="section-image" style={{backgroundImage:`url(${offer.image})`}} role="img" aria-label={offer.name ?? "Зона дегустации"} /></div></div></Section>)}
    <Section className="screenshots"><BarSlider items={presentationSlider} /></Section>
    <Section dark><BarTable title="СТОИМОСТЬ РАБОТЫ БАРА" description="Организация барной зоны – 300. Включает: аренда барной стойки, транспортные расходы грузового авто по Минску, монтаж/демонтаж. Стоимость коктейлей включает: продукция для приготовления, работа барменов, аренда бокалов, лед." headers={barCostTableHeaders} rows={barCostTableData} /></Section>
    <Section><CocktailsList title="КЛАССИЧЕСКИЕ КОКТЕЙЛИ НА ОСНОВЕ СОРБЕТА" items={classicSorbetCocktails} /></Section>
    <Section dark><CocktailsList title="КЛАССИЧЕСКИЙ СОРБЕТ" items={classicSorbetCocktail} /></Section>
    <Section><CocktailsList title="АЛКОГОЛЬНЫЙ СОРБЕТ" description="Интерактивное приготовление алкогольного сорбета при гостях" items={alcoholSorbetCocktail} /></Section>
    <Section dark><BarTable title="СТОИМОСТЬ СОРБЕТ БАРА" description="** В стоимость входит вся необходимая продукция, организация барной зоны, 2 бармена, транспортные расходы по Минску." headers={sorbetCostTableHeaders} rows={sorbetCostTableData} /></Section>
  </div>;
}
