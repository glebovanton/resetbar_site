type TableRow = Record<string, string | number>;
export function BarTable({ title, description, headers, rows }: { title: string; description: string; headers: readonly string[]; rows: readonly TableRow[] }) {
  return <div className="price-table"><h2>{title}</h2><p>{description}</p>
    <div className="table-container" role="region" aria-label={title} tabIndex={0}><table><thead><tr>{headers.map(header => <th key={header} scope="col">{header}</th>)}</tr></thead>
      <tbody>{rows.map((row, i) => <tr key={i}>{Object.entries(row).map(([key, value]) => <td key={key}>{value}</td>)}</tr>)}</tbody>
    </table></div>
  </div>;
}
