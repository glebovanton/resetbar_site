import Link from "next/link";
export default function NotFound() {
  return <main className="not-found"><h1>404</h1><p>Страница не найдена</p><Link className="standard-button" href="/">На главную</Link></main>;
}
