import type { Metadata } from "next";
export const metadata: Metadata = { title: "Resetbar", robots: { index: false, follow: false } };
// The legacy /admin route is an empty placeholder, not a real admin panel.
export default function Admin() { return <div className="admin-page" />; }
