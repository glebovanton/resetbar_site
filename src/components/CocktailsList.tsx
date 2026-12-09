type Cocktail = { title: string; description?: string; color: string };
export function CocktailsList({ title, description, items }: { title: string; description?: string; items: readonly Cocktail[] }) {
  const columns = Array.from({length: Math.ceil(items.length / 2)}, (_, i) => items.slice(i * 2, i * 2 + 2));
  return <div className="cocktails-list"><div className="colored-line" /><h2 className="section-title">{title}</h2><div className="colored-line" />
    {description && <p className="section-description">{description}</p>}
    <div className="cocktails-row">{columns.map((column, i) => <div key={i} className="cocktails-column">{column.map(item => <article className="feature" key={item.title}><div className="color-round" style={{background: item.color}} /><div className="feature-details"><h3 className="title">{item.title}</h3>{item.description && <p>{item.description}</p>}</div></article>)}</div>)}</div>
  </div>;
}
